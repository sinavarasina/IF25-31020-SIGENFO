"""Scheme-agnostic hyperparameter study runner."""

from collections.abc import Iterable, Mapping
from dataclasses import asdict, dataclass
from datetime import UTC, datetime
from pathlib import Path
from random import Random
from shutil import copy2
from time import perf_counter
from typing import Any

from pettingzoo import AECEnv

from ..common.io import write_json
from ..evaluation.benchmark import write_evaluation_report
from ..schemes.contract import RunConfig, TrainingScheme, validate_run_config
from .train import run_training
from .trial_worker import TrialResult, run_trials_parallel

type ParamOverrides = Mapping[str, Any]


@dataclass(frozen=True)
class StudyResult:
    strategy: str
    scheme: str
    best_trial_id: int
    best_model_path: Path
    best_params: dict[str, Any]
    best_validation_score: int
    trials: tuple[TrialResult, ...]
    summary_path: Path


def _run_sequential[State, Snapshot, Params](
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


def run_study[State, Snapshot, Params](
    env: AECEnv,
    scheme: TrainingScheme[State, Snapshot, Params],
    run_config: RunConfig,
    candidates: Iterable[ParamOverrides],
    out: Path,
    env_hash: str,
    *,
    strategy: str = "custom",
    evaluate_best: bool = True,
    workers: int = 1,
    env_path: Path | None = None,
) -> StudyResult:
    validate_run_config(run_config)
    if workers < 1:
        raise ValueError("--workers must be positive")
    parsed = tuple(scheme.parse_params(overrides) for overrides in candidates)
    if not parsed:
        raise ValueError("Tuning study requires at least one candidate")
    out.mkdir(parents=True, exist_ok=False)
    started_at = datetime.now(UTC).isoformat()
    t0 = perf_counter()
    if workers > 1 and env_path is not None:
        results = run_trials_parallel(
            scheme, run_config, parsed, out, env_path, env_hash, strategy, workers
        )
    else:
        results = _run_sequential(
            env, scheme, run_config, parsed, out, env_hash, strategy
        )
    best = max(results, key=lambda item: item.best_validation_score)
    best_model_path = out / "model.json"
    copy2(out / best.trial_dir / "model.json", best_model_path)
    if evaluate_best:
        untrained_state = scheme.init_state(
            scheme.default_params, Random(f"init:{run_config.seed}")
        )
        write_evaluation_report(
            env,
            trained=scheme.load_policy(best_model_path, env_hash),
            untrained=scheme.make_policy(scheme.snapshot(untrained_state)),
            games_per_side=run_config.test_games,
            seed=2 * run_config.seed + 1,
            output=out / "evaluation.json",
            scheme=scheme.name,
        )
    finished_at = datetime.now(UTC).isoformat()
    summary_path = out / "study.json"
    write_json(
        summary_path,
        {
            "strategy": strategy,
            "scheme": scheme.name,
            "started_at": started_at,
            "finished_at": finished_at,
            "duration_seconds": round(perf_counter() - t0, 2),
            "workers": workers,
            "run": asdict(run_config),
            "environment_sha256": env_hash,
            "best_trial_id": best.trial_id,
            "best_model": best_model_path.name,
            "best_params": best.params,
            "best_validation_score": best.best_validation_score,
            "trials": [asdict(item) for item in results],
        },
    )
    return StudyResult(
        strategy=strategy,
        scheme=scheme.name,
        best_trial_id=best.trial_id,
        best_model_path=best_model_path,
        best_params=best.params,
        best_validation_score=best.best_validation_score,
        trials=tuple(results),
        summary_path=summary_path,
    )
