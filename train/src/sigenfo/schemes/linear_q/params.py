"""Hyperparameters, validation, and schedule for linear Q-learning."""

from argparse import ArgumentParser
from collections.abc import Mapping
from dataclasses import asdict, dataclass, fields
from typing import Any

from ...game.features import FEATURE_NAMES

ZERO_WEIGHTS = (0.0,) * len(FEATURE_NAMES)


@dataclass(frozen=True)
class LinearQParams:
    alpha: float = 0.05
    gamma: float = 0.99
    epsilon_start: float = 1.0
    epsilon_end: float = 0.05


DEFAULT_PARAMS = LinearQParams()
PARAM_NAMES = tuple(field.name for field in fields(LinearQParams))
DEFAULT_GRID: dict[str, tuple[float, ...]] = {
    "alpha": (0.01, 0.05, 0.1),
    "gamma": (0.95, 0.99),
    "epsilon_end": (0.05, 0.1),
}


def validate_params(params: LinearQParams) -> LinearQParams:
    if not (
        0 < params.alpha <= 1
        and 0 <= params.gamma <= 1
        and 0 <= params.epsilon_end <= params.epsilon_start <= 1
    ):
        raise ValueError(
            "use 0 < alpha <= 1, 0 <= gamma <= 1, "
            "and 0 <= epsilon-end <= epsilon-start <= 1"
        )
    return params


def parse_params(overrides: Mapping[str, Any]) -> LinearQParams:
    unknown = sorted(set(overrides) - set(PARAM_NAMES))
    if unknown:
        raise ValueError(f"Unknown linear-q parameter(s): {', '.join(unknown)}")
    merged = asdict(DEFAULT_PARAMS)
    for name, value in overrides.items():
        merged[name] = float(value)
    return validate_params(LinearQParams(**merged))


def add_cli_args(parser: ArgumentParser) -> None:
    for name in PARAM_NAMES:
        parser.add_argument(
            f"--{name.replace('_', '-')}",
            type=float,
            default=getattr(DEFAULT_PARAMS, name),
        )


def epsilon_at(params: LinearQParams, episode: int, total_episodes: int) -> float:
    progress = (episode - 1) / max(1, total_episodes - 1)
    return params.epsilon_start + progress * (params.epsilon_end - params.epsilon_start)
