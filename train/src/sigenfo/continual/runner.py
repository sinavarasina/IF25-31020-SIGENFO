"""End-to-end daily continual learning cycle runner."""

import json
import shutil
from pathlib import Path
from typing import Any, cast

from pettingzoo import AECEnv

from ..common.io import read_json
from ..schemes.linear_q.storage import save_model as save_lin_model
from ..schemes.q_network.storage import save_model as save_qn_model
from .audit_ops import finalize_db_cycle, postgres_from_env
from .candidate import evaluate_model_update
from .finetune import FineTuneConfig
from .ingest import VALID_MODELS, extract_trap_prefix, verify_raw_matches
from .manifest import (
    decision_to_dict,
    format_step_summary,
    rotate_hall_of_fame,
    update_manifest,
)
from .pg_store import PostgresStore, PostgresStoreError
from .trap_bank import load_trap_bank, merge_traps, save_trap_bank


def _load_raw_rows(
    local_matches_path: Path | None, store: PostgresStore | None
) -> list[dict[str, Any]]:
    if local_matches_path is not None:
        raw = json.loads(local_matches_path.read_text(encoding="utf-8"))
        return cast(list[dict[str, Any]], raw if isinstance(raw, list) else [])
    if store is None:
        return []
    try:
        return store.fetch_unconsumed_matches()
    except PostgresStoreError:
        return []


def _ensure_prod_model(
    artifacts_dir: Path, fallback_dir: Path, model_id: str
) -> Path | None:
    prod = artifacts_dir / f"{model_id}.json"
    if prod.is_file():
        return prod
    seed_src = fallback_dir / f"{model_id}.json"
    if not seed_src.is_file():
        return None
    shutil.copy2(seed_src, prod)
    return prod


def run_continual_cycle(
    env: AECEnv,
    env_hash: str,
    artifacts_dir: Path,
    fallback_models_dir: Path,
    *,
    tag: str,
    min_traps: int = 5,
    dry_run: bool = False,
    local_matches_path: Path | None = None,
    summary_out: Path | None = None,
    cfg: FineTuneConfig | None = None,
    bench_games: int = 50,
    h2h_games: int = 40,
    ab_games: int = 10,
) -> dict[str, Any]:
    run_cfg = cfg or FineTuneConfig()
    artifacts_dir.mkdir(parents=True, exist_ok=True)
    store = None if local_matches_path is not None else postgres_from_env()
    raw_rows = _load_raw_rows(local_matches_path, store)
    verified = verify_raw_matches(env, raw_rows)
    bank_path = artifacts_dir / "trap_bank.json"
    prefixes = [p for m in verified if (p := extract_trap_prefix(m)) is not None]
    merged_bank, new_traps = merge_traps(load_trap_bank(bank_path), prefixes)
    results: dict[str, dict[str, Any]] = {}
    any_promoted = False

    if new_traps >= min_traps:
        hof_dir = artifacts_dir / "hall_of_fame"
        for model_id in sorted(VALID_MODELS):
            prod = _ensure_prod_model(artifacts_dir, fallback_models_dir, model_id)
            if prod is None:
                continue
            decision, cand_w, next_ep = evaluate_model_update(
                env,
                model_id,
                prod,
                merged_bank,
                hof_dir,
                env_hash,
                run_cfg,
                bench_games=bench_games,
                h2h_games=h2h_games,
                ab_games=ab_games,
            )
            results[model_id] = decision_to_dict(decision, next_ep)
            if decision.promoted and not dry_run:
                any_promoted = True
                rotate_hall_of_fame(hof_dir, model_id, prod, tag)
                if model_id == "q-network":
                    save_qn_model(prod, cand_w, next_ep, env_hash)
                else:
                    save_lin_model(prod, cand_w, next_ep, env_hash)
                if store is not None:
                    store.upsert_active_model(model_id, next_ep, read_json(prod))

    if not dry_run:
        if new_traps > 0:
            save_trap_bank(bank_path, merged_bank)
        if any_promoted:
            update_manifest(artifacts_dir, tag, results, len(verified), new_traps)
        if store is not None:
            for model_id in sorted(VALID_MODELS):
                _ensure_prod_model(artifacts_dir, fallback_models_dir, model_id)
            finalize_db_cycle(store, artifacts_dir)

    summary = format_step_summary(tag, dry_run, len(verified), new_traps, results)
    if summary_out is not None:
        summary_out.parent.mkdir(parents=True, exist_ok=True)
        summary_out.write_text(summary, encoding="utf-8")
    return {
        "promoted": any_promoted,
        "ingested": len(verified),
        "new_traps": new_traps,
        "results": results,
        # Consumed by a separate CI step that marks matches as consumed only
        # AFTER the artifacts are pushed, so a failed push cannot lose them.
        "consumed_match_ids": [
            str(r.get("match_id", ""))
            for r in raw_rows
            if r.get("match_id") and not dry_run
        ],
    }
