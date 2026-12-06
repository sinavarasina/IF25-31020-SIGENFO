"""Top-level picklable trial worker and pool runner for parallel tuning."""

from concurrent.futures import ProcessPoolExecutor, as_completed
from dataclasses import dataclass
from pathlib import Path
from time import perf_counter
from typing import Any

from ..game.environment import load_environment
from ..schemes.contract import RunConfig, TrainingScheme
from ..schemes.registry import get_scheme
from .train import run_training


@dataclass(frozen=True)
class TrialJob:
    trial_id: int
    scheme_name: str
    run_config: RunConfig
    overrides: dict[str, Any]
    trial_dir: Path
    env_path: Path
    env_hash: str


@dataclass(frozen=True)
class TrialResult:
    trial_id: int
    params: dict[str, Any]
    best_episode: int
    best_validation_score: int
    max_validation_score: int
    duration_seconds: float
    trial_dir: str


def execute_trial_job(job: TrialJob) -> TrialResult:
    scheme = get_scheme(job.scheme_name)
    params = scheme.parse_params(job.overrides)
    started = perf_counter()
    env = load_environment(job.env_path)()
    try:
        outcome = run_training(
            env,
            scheme,
            job.run_config,
            params,
            job.trial_dir,
            job.env_hash,
            run_test=False,
        )
    finally:
        env.close()
    return TrialResult(
        trial_id=job.trial_id,
        params=outcome.params,
        best_episode=outcome.best_episode,
        best_validation_score=outcome.best_validation_score,
        max_validation_score=outcome.max_validation_score,
        duration_seconds=round(perf_counter() - started, 2),
        trial_dir=job.trial_dir.name,
    )


def run_trials_parallel[State, Snapshot, Params](
    scheme: TrainingScheme[State, Snapshot, Params],
    run_config: RunConfig,
    parsed: tuple[Params, ...],
    out: Path,
    env_path: Path,
    env_hash: str,
    strategy: str,
    workers: int,
) -> list[TrialResult]:
    jobs = [
        TrialJob(
            trial_id=trial_id,
            scheme_name=scheme.name,
            run_config=run_config,
            overrides=scheme.serialize_params(params),
            trial_dir=out / f"trial-{trial_id:03d}",
            env_path=env_path,
            env_hash=env_hash,
        )
        for trial_id, params in enumerate(parsed, start=1)
    ]
    results: list[TrialResult] = []
    total = len(jobs)
    with ProcessPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(execute_trial_job, job) for job in jobs]
        for done_count, future in enumerate(as_completed(futures), start=1):
            trial = future.result()
            results.append(trial)
            print(
                f"[{strategy}/{scheme.name}] Done {done_count}/{total} "
                f"(trial {trial.trial_id}) | score={trial.best_validation_score}/"
                f"{trial.max_validation_score} | {trial.duration_seconds}s",
                flush=True,
            )
    results.sort(key=lambda item: item.trial_id)
    return results
