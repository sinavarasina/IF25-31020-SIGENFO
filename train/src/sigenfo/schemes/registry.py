"""Registry of available training schemes and scheme-aware model loading."""

from pathlib import Path
from random import Random
from typing import Any

from ..common.io import read_json
from ..game.policies import PolicyFactory
from .contract import TrainingScheme
from .linear_q import LINEAR_Q_SCHEME
from .q_network import Q_NETWORK_SCHEME

DEFAULT_SCHEME = LINEAR_Q_SCHEME.name

SCHEMES: dict[str, TrainingScheme[Any, Any, Any]] = {
    LINEAR_Q_SCHEME.name: LINEAR_Q_SCHEME,
    Q_NETWORK_SCHEME.name: Q_NETWORK_SCHEME,
}


def list_schemes() -> tuple[TrainingScheme[Any, Any, Any], ...]:
    return tuple(SCHEMES.values())


def get_scheme(name: str) -> TrainingScheme[Any, Any, Any]:
    if name not in SCHEMES:
        available = ", ".join(SCHEMES)
        raise ValueError(f"Unknown training scheme '{name}'. Available: {available}")
    return SCHEMES[name]


def untrained_policy(
    scheme: TrainingScheme[Any, Any, Any], seed: int = 0
) -> PolicyFactory:
    state = scheme.init_state(scheme.default_params, Random(f"init:{seed}"))
    return scheme.make_policy(scheme.snapshot(state))


def load_model_policy(
    path: Path, env_hash: str
) -> tuple[TrainingScheme[Any, Any, Any], PolicyFactory]:
    data = read_json(path)
    scheme_name = str(data.get("scheme", DEFAULT_SCHEME))
    scheme = get_scheme(scheme_name)
    return scheme, scheme.load_policy(path, env_hash)
