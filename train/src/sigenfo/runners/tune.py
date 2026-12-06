"""Scheme-agnostic hyperparameter study runner for future tuning scenarios."""

from collections.abc import Callable, Iterable, Mapping
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

from pettingzoo import AECEnv

from ..common.io import write_json
from ..schemes.contract import RunConfig, TrainingScheme
from .train import run_training

type ParamOverrides = Mapping[str, Any]
type TrialSampler = Callable[[], Iterable[ParamOverrides]]


@dataclass(frozen=True)
class TrialResult:
    trial_id: int
    params: dict[str, Any]
    best_episode: int
    best_validation_score: int
    max_validation_score: int
    trial_dir: str


@dataclass(frozen=True)
class StudyResult:
    scheme: str
    best_trial_id: int
    best_params: dict[str, Any]
    best_validation_score: int
    trials: tuple[TrialResult, ...]
    summary_path: Path


def run_study[State, Snapshot, Params](
    env: AECEnv,
    scheme: TrainingScheme[State, Snapshot, Params],
    run_config: RunConfig,
    candidates: Iterable[ParamOverrides],
    out: Path,
    env_hash: str,
) -> StudyResult:
    out.mkdir(parents=True, exist_ok=False)
    results: list[TrialResult] = []
    best: TrialResult | None = None
    for trial_id, overrides in enumerate(candidates, start=1):
        params = scheme.parse_params(overrides)
        trial_dir = out / f"trial-{trial_id:03d}"
        outcome = run_training(
            env, scheme, run_config, params, trial_dir, env_hash, run_test=False
        )
        trial = TrialResult(
            trial_id=trial_id,
            params=outcome.params,
            best_episode=outcome.best_episode,
            best_validation_score=outcome.best_validation_score,
            max_validation_score=outcome.max_validation_score,
            trial_dir=trial_dir.name,
        )
        results.append(trial)
        if best is None or trial.best_validation_score > best.best_validation_score:
            best = trial
    if best is None:
        raise ValueError("Tuning study requires at least one candidate")
    summary_path = out / "study.json"
    write_json(
        summary_path,
        {
            "scheme": scheme.name,
            "run": asdict(run_config),
            "environment_sha256": env_hash,
            "best_trial_id": best.trial_id,
            "best_params": best.params,
            "best_validation_score": best.best_validation_score,
            "trials": [asdict(item) for item in results],
        },
    )
    return StudyResult(
        scheme=scheme.name,
        best_trial_id=best.trial_id,
        best_params=best.params,
        best_validation_score=best.best_validation_score,
        trials=tuple(results),
        summary_path=summary_path,
    )
