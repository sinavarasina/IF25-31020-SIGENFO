"""Study summary serialization for hyperparameter tuning runs."""

from dataclasses import asdict
from pathlib import Path

from ..common.io import write_json
from ..schemes.contract import RunConfig
from .trial_worker import TrialResult


def write_study_summary(
    out: Path,
    *,
    strategy: str,
    scheme_name: str,
    started_at: str,
    finished_at: str,
    duration_seconds: float,
    workers: int,
    run_config: RunConfig,
    env_hash: str,
    best: TrialResult,
    best_model_name: str,
    results: list[TrialResult],
) -> Path:
    summary_path = out / "study.json"
    write_json(
        summary_path,
        {
            "strategy": strategy,
            "scheme": scheme_name,
            "started_at": started_at,
            "finished_at": finished_at,
            "duration_seconds": duration_seconds,
            "workers": workers,
            "run": asdict(run_config),
            "environment_sha256": env_hash,
            "best_trial_id": best.trial_id,
            "best_model": best_model_name,
            "best_params": best.params,
            "best_validation_score": best.best_validation_score,
            "trials": [asdict(item) for item in results],
        },
    )
    return summary_path
