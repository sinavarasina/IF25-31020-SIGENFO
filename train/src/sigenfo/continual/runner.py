"""End-to-end daily continual learning cycle runner."""

import json
from pathlib import Path
from typing import Any, cast

from pettingzoo import AECEnv

from ..game.policies import heuristic_policy
from ..schemes.q_network.storage import load_policy as load_qn_policy
from .audit_ops import postgres_from_env, snapshot_leaderboard
from .finetune import FineTuneConfig
from .ingest import VALID_MODELS, extract_trap_prefix, verify_raw_matches
from .manifest import format_step_summary, update_manifest
from .matches import refresh_solved_streaks
from .pg_store import PostgresStore, PostgresStoreError
from .promote import ensure_prod_model, run_model_updates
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
    ab_games: int = 30,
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
    ran_finetune = merged_bank.pending_traps >= min_traps

    if ran_finetune:
        results, any_promoted = run_model_updates(
            env,
            env_hash,
            artifacts_dir,
            fallback_models_dir,
            merged_bank,
            run_cfg,
            tag=tag,
            dry_run=dry_run,
            bench_games=bench_games,
            h2h_games=h2h_games,
            ab_games=ab_games,
        )

    if not dry_run:
        if ran_finetune:
            merged_bank.pending_traps = 0
            qn_path = artifacts_dir / "q-network.json"
            if any_promoted and qn_path.is_file() and merged_bank.train:
                merged_bank.train = refresh_solved_streaks(
                    env,
                    load_qn_policy(qn_path, env_hash),
                    merged_bank.train,
                    heuristic_policy,
                    seed=42,
                )
        if new_traps > 0 or ran_finetune:
            save_trap_bank(bank_path, merged_bank)
        if any_promoted:
            update_manifest(artifacts_dir, tag, results, len(verified), new_traps)
        if store is not None:
            for model_id in sorted(VALID_MODELS):
                ensure_prod_model(artifacts_dir, fallback_models_dir, model_id)
            snapshot_leaderboard(store, artifacts_dir / "leaderboard.json")

    summary = format_step_summary(tag, dry_run, len(verified), new_traps, results)
    if summary_out is not None:
        summary_out.parent.mkdir(parents=True, exist_ok=True)
        summary_out.write_text(summary, encoding="utf-8")
    return {
        "promoted": any_promoted,
        "ingested": len(verified),
        "new_traps": new_traps,
        "pending_traps": merged_bank.pending_traps,
        "results": results,
        "consumed_match_ids": [
            str(r.get("match_id", ""))
            for r in raw_rows
            if r.get("match_id") and not dry_run
        ],
    }
