"""Sequential trial executor for hyperparameter studies."""

from pathlib import Path
from time import perf_counter

from pettingzoo import AECEnv

from ..schemes.contract import RunConfig, TrainingScheme
from .train import run_training
from .trial_worker import TrialResult


def run_trials_sequential[State, Snapshot, Params](
    env: AECEnv,
    scheme: TrainingScheme[State, Snapshot, Params],
    run_config: RunConfig,
    parsed: tuple[Params, ...],
    out: Path,
    env_hash: str,
    strategy: str,
) -> list[TrialResult]:
    results: list[TrialResult] = []
    total = len(parsed)
    for trial_id, params in enumerate(parsed, start=1):
        print(
            f"[{strategy}/{scheme.name}] Trial {trial_id}/{total} | "
            f"params={scheme.serialize_params(params)}",
            flush=True,
        )
        trial_dir = out / f"trial-{trial_id:03d}"
        t0 = perf_counter()
        outcome = run_training(
            env, scheme, run_config, params, trial_dir, env_hash, run_test=False
        )
        results.append(
            TrialResult(
                trial_id=trial_id,
                params=outcome.params,
                best_episode=outcome.best_episode,
                best_validation_score=outcome.best_validation_score,
                max_validation_score=outcome.max_validation_score,
                duration_seconds=round(perf_counter() - t0, 2),
                trial_dir=trial_dir.name,
            )
        )
    return results
