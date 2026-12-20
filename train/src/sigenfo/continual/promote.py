"""Per-model candidate evaluation and artifact promotion helper."""

import shutil
from pathlib import Path
from typing import Any

from pettingzoo import AECEnv

from ..schemes.linear_q.storage import save_model as save_lin_model
from ..schemes.q_network.storage import save_model as save_qn_model
from .candidate import evaluate_model_update
from .finetune import FineTuneConfig
from .ingest import VALID_MODELS
from .manifest import decision_to_dict, rotate_hall_of_fame
from .trap_bank import TrapBank


def ensure_prod_model(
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


def run_model_updates(
    env: AECEnv,
    env_hash: str,
    artifacts_dir: Path,
    fallback_models_dir: Path,
    bank: TrapBank,
    run_cfg: FineTuneConfig,
    *,
    tag: str,
    dry_run: bool,
    bench_games: int,
    h2h_games: int,
    ab_games: int,
) -> tuple[dict[str, dict[str, Any]], bool]:
    results: dict[str, dict[str, Any]] = {}
    any_promoted = False
    hof_dir = artifacts_dir / "hall_of_fame"
    for model_id in sorted(VALID_MODELS):
        prod = ensure_prod_model(artifacts_dir, fallback_models_dir, model_id)
        if prod is None:
            continue
        decision, cand_w, next_ep = evaluate_model_update(
            env,
            model_id,
            prod,
            bank,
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
    return results, any_promoted
