"""Scheme-agnostic hyperparameter study runner."""

from collections.abc import Iterable, Mapping
from dataclasses import asdict, dataclass
from pathlib import Path
from random import Random
from typing import Any

from pettingzoo import AECEnv

from ..common.io import write_json
from ..evaluation.benchmark import write_evaluation_report
from ..schemes.contract import RunConfig, TrainingScheme, validate_run_config
from .train import run_training

type ParamOverrides = Mapping[str, Any]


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
    strategy: str
    scheme: str
    best_trial_id: int
    best_model_path: Path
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
    *,
    strategy: str = "custom",
    evaluate_best: bool = True,
) -> StudyResult:
    validate_run_config(run_config)
    parsed = tuple(scheme.parse_params(overrides) for overrides in candidates)
    if not parsed:
        raise ValueError("Tuning study requires at least one candidate")
    out.mkdir(parents=True, exist_ok=False)
    results: list[TrialResult] = []
    best: TrialResult | None = None
    total = len(parsed)
    for trial_id, params in enumerate(parsed, start=1):
        print(
            f"[{strategy}/{scheme.name}] Trial {trial_id}/{total} | "
            f"params={scheme.serialize_params(params)}",
            flush=True,
        )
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
    assert best is not None
    best_model_path = out / best.trial_dir / "model.json"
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
    summary_path = out / "study.json"
    write_json(
        summary_path,
        {
            "strategy": strategy,
            "scheme": scheme.name,
            "run": asdict(run_config),
            "environment_sha256": env_hash,
            "best_trial_id": best.trial_id,
            "best_model": f"{best.trial_dir}/model.json",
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
