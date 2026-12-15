"""Exhaustive grid search tuning strategy."""

from argparse import Namespace
from collections.abc import Mapping, Sequence
from itertools import product
from typing import Any

from ..schemes.contract import TrainingScheme
from .contract import TuningStrategy
from .space import add_space_args, load_grid_file, parse_grid_item, resolve_space

__all__ = [
    "GRID_STRATEGY",
    "expand_grid",
    "load_grid_file",
    "parse_grid_item",
]


def expand_grid(grid: Mapping[str, Sequence[Any]]) -> tuple[dict[str, Any], ...]:
    if not grid:
        raise ValueError("Grid search space cannot be empty")
    keys = tuple(grid.keys())
    value_lists = tuple(grid[key] for key in keys)
    if any(len(values) == 0 for values in value_lists):
        raise ValueError("Every parameter in the grid must have at least one value")
    return tuple(dict(zip(keys, combo, strict=True)) for combo in product(*value_lists))


def build_candidates(
    scheme: TrainingScheme[Any, Any, Any], args: Namespace
) -> tuple[dict[str, Any], ...]:
    return expand_grid(resolve_space(scheme, args))


GRID_STRATEGY = TuningStrategy(
    name="grid",
    description="Exhaustive grid search over hyperparameter combinations",
    add_cli_args=add_space_args,
    build_candidates=build_candidates,
)
