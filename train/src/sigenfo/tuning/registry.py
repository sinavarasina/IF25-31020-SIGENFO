"""Registry of available hyperparameter tuning strategies."""

from .contract import TuningStrategy
from .grid import GRID_STRATEGY

STRATEGIES: dict[str, TuningStrategy] = {
    GRID_STRATEGY.name: GRID_STRATEGY,
}


def list_strategies() -> tuple[TuningStrategy, ...]:
    return tuple(STRATEGIES.values())


def get_strategy(name: str) -> TuningStrategy:
    if name not in STRATEGIES:
        available = ", ".join(STRATEGIES)
        raise ValueError(f"Unknown tuning strategy '{name}'. Available: {available}")
    return STRATEGIES[name]
