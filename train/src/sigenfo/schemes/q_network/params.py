"""Hyperparameter definitions, validation, and CLI binding for shallow Q-network."""

from argparse import ArgumentParser
from collections.abc import Mapping
from dataclasses import asdict, dataclass, fields
from math import isfinite
from typing import Any

ALLOWED_HIDDEN_LAYERS = (1, 2, 3)
_INT_PARAMS = frozenset({"hidden_layers", "hidden_dim"})


@dataclass(frozen=True)
class QNetworkParams:
    hidden_layers: int = 1
    hidden_dim: int = 64
    lr: float = 3e-3
    lr_min_ratio: float = 0.1
    gamma: float = 0.97
    td_lambda: float = 0.8
    weight_decay: float = 1e-4
    epsilon_start: float = 0.3
    epsilon_end: float = 0.02
    temperature: float = 0.2
    grad_clip: float = 1.0
    shaping_scale: float = 0.05
    opening_noise: float = 0.25


DEFAULT_PARAMS = QNetworkParams()
PARAM_NAMES = tuple(field.name for field in fields(QNetworkParams))
DEFAULT_GRID: dict[str, tuple[Any, ...]] = {
    "hidden_layers": (1, 2),
    "lr": (1e-3, 3e-3),
    "td_lambda": (0.7, 0.85),
    "temperature": (0.15, 0.25),
}


def _parse_int(name: str, value: Any) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(f"{name} must be an integer")
    return value


def validate_params(params: QNetworkParams) -> QNetworkParams:
    floats = (
        params.lr,
        params.lr_min_ratio,
        params.gamma,
        params.td_lambda,
        params.weight_decay,
        params.epsilon_start,
        params.epsilon_end,
        params.temperature,
        params.grad_clip,
        params.shaping_scale,
        params.opening_noise,
    )
    if not all(isfinite(value) for value in floats):
        raise ValueError("q-network float parameters must be finite")
    if params.hidden_layers not in ALLOWED_HIDDEN_LAYERS:
        raise ValueError("hidden_layers must be 1, 2, or 3")
    if params.hidden_dim < 1:
        raise ValueError("hidden_dim must be positive")
    valid = (
        params.lr > 0
        and 0 < params.lr_min_ratio <= 1
        and 0 <= params.gamma <= 1
        and 0 <= params.td_lambda <= 1
        and params.weight_decay >= 0
        and 0 <= params.epsilon_end <= params.epsilon_start <= 1
        and params.temperature >= 0
        and params.grad_clip > 0
        and params.shaping_scale >= 0
        and 0 <= params.opening_noise <= 1
    )
    if not valid:
        raise ValueError("Invalid q-network hyperparameter range")
    return params


def parse_params(overrides: Mapping[str, Any]) -> QNetworkParams:
    unknown = sorted(set(overrides) - set(PARAM_NAMES))
    if unknown:
        raise ValueError(f"Unknown q-network parameter(s): {', '.join(unknown)}")
    merged = asdict(DEFAULT_PARAMS)
    for name, value in overrides.items():
        if name in _INT_PARAMS:
            merged[name] = _parse_int(name, value)
        else:
            if isinstance(value, bool):
                raise ValueError(f"{name} must be a float")
            merged[name] = float(value)
    return validate_params(QNetworkParams(**merged))


def add_cli_args(parser: ArgumentParser) -> None:
    parser.add_argument(
        "--hidden-layers",
        type=int,
        choices=ALLOWED_HIDDEN_LAYERS,
        default=DEFAULT_PARAMS.hidden_layers,
    )
    parser.add_argument("--hidden-dim", type=int, default=DEFAULT_PARAMS.hidden_dim)
    for name in PARAM_NAMES:
        if name in _INT_PARAMS:
            continue
        parser.add_argument(
            f"--{name.replace('_', '-')}",
            type=float,
            default=getattr(DEFAULT_PARAMS, name),
        )
