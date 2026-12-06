"""Run configuration and checkpoint validation helpers for training."""

from dataclasses import asdict
from pathlib import Path
from typing import Any, TextIO

from pettingzoo import AECEnv

from ..common.io import log_row, write_json
from ..evaluation.benchmark import evaluate_policy, max_half_points, score_half_points
from ..game.policies import HEURISTIC_WEIGHTS
from ..schemes.contract import RunConfig, TrainingScheme


def write_run_config(
    out: Path,
    scheme_name: str,
    run_config: RunConfig,
    serialized_params: dict[str, Any],
    env_hash: str,
    validation_seed: int,
    test_seed: int,
) -> None:
    write_json(
        out / "config.json",
        {
            "scheme": scheme_name,
            "run": asdict(run_config),
            "params": serialized_params,
            "environment_sha256": env_hash,
            "validation_seed": validation_seed,
            "test_seed": test_seed,
            "heuristic_weights": HEURISTIC_WEIGHTS,
        },
    )


def validate_checkpoint[State, Snapshot, Params](
    env: AECEnv,
    scheme: TrainingScheme[State, Snapshot, Params],
    state: State,
    episode: int,
    run_config: RunConfig,
    out: Path,
    env_hash: str,
    validation_seed: int,
    validation_stream: TextIO,
) -> tuple[Snapshot, int]:
    current = scheme.snapshot(state)
    scheme.save_model(out / f"checkpoint-{episode}.json", current, episode, env_hash)
    rows = evaluate_policy(
        env, scheme.make_policy(current), run_config.validation_games, validation_seed
    )
    score = score_half_points(rows)
    max_score = max_half_points(run_config.validation_games)
    log_row(
        validation_stream, {"episode": episode, "half_points": score, "matches": rows}
    )
    print(
        f"[{scheme.name}] Episode {episode}/{run_config.episodes} | "
        f"validation half-points: {score}/{max_score}",
        flush=True,
    )
    return current, score
