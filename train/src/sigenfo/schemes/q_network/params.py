"""Hyperparameters, validation, and schedule for vanilla Q-network."""

from argparse import ArgumentParser, BooleanOptionalAction
from collections.abc import Mapping
from dataclasses import asdict, dataclass, fields
from math import isfinite
from typing import Any

ALLOWED_HIDDEN_LAYERS = (2, 3)


@dataclass(frozen=True)
class QNetworkParams:
    hidden_layers: int = 2
    hidden_dim: int = 128
    lr: float = 3e-4
    gamma: float = 0.96
    epsilon_start: float = 1.0
    epsilon_end: float = 0.05
    grad_clip: float = 1.0
    use_shaping: bool = True


DEFAULT_PARAMS = QNetworkParams()
PARAM_NAMES = tuple(field.name for field in fields(QNetworkParams))
DEFAULT_GRID: dict[str, tuple[Any, ...]] = {
    "hidden_layers": (2, 3),
    "lr": (1e-4, 3e-4),
    "gamma": (0.95, 0.96),
}


def _parse_int(name: str, value: Any) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(f"{name} must be an integer")
    return value


def _parse_bool(name: str, value: Any) -> bool:
    if not isinstance(value, bool):
        raise ValueError(f"{name} must be a boolean")
    return value


def validate_params(params: QNetworkParams) -> QNetworkParams:
    floats = (
        params.lr,
        params.gamma,
        params.epsilon_start,
        params.epsilon_end,
        params.grad_clip,
    )
    if not all(isfinite(value) for value in floats):
        raise ValueError("q-network float parameters must be finite")
    if params.hidden_layers not in ALLOWED_HIDDEN_LAYERS:
        raise ValueError("hidden_layers must be 2 or 3")
    if params.hidden_dim < 1:
        raise ValueError("hidden_dim must be positive")
    if not (
        params.lr > 0
        and 0 <= params.gamma <= 1
        and 0 <= params.epsilon_end <= params.epsilon_start <= 1
        and params.grad_clip > 0
    ):
        raise ValueError(
            "use lr > 0, grad_clip > 0, 0 <= gamma <= 1, "
            "and 0 <= epsilon-end <= epsilon-start <= 1"
        )
    return params


def parse_params(overrides: Mapping[str, Any]) -> QNetworkParams:
    unknown = sorted(set(overrides) - set(PARAM_NAMES))
    if unknown:
        raise ValueError(f"Unknown q-network parameter(s): {', '.join(unknown)}")
    merged = asdict(DEFAULT_PARAMS)
    for name, value in overrides.items():
        if name in ("hidden_layers", "hidden_dim"):
            merged[name] = _parse_int(name, value)
        elif name == "use_shaping":
            merged[name] = _parse_bool(name, value)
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
    for name in ("lr", "gamma", "epsilon_start", "epsilon_end", "grad_clip"):
        parser.add_argument(
            f"--{name.replace('_', '-')}",
            type=float,
            default=getattr(DEFAULT_PARAMS, name),
        )
    parser.add_argument(
        "--use-shaping",
        action=BooleanOptionalAction,
        default=DEFAULT_PARAMS.use_shaping,
    )


def epsilon_at(params: QNetworkParams, episode: int, total_episodes: int) -> float:
    if params.epsilon_start == params.epsilon_end:
        return params.epsilon_end
    target_steps = max(1, int(total_episodes * 0.85))
    step = min(max(0, episode - 1), target_steps)
    if params.epsilon_end == 0.0:
        return params.epsilon_start * (1.0 - step / target_steps)
    ratio = params.epsilon_end / params.epsilon_start
    return max(
        params.epsilon_end, params.epsilon_start * (ratio ** (step / target_steps))
    )
