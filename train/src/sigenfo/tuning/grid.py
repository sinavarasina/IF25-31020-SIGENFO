"""Exhaustive grid search tuning strategy."""

import json
from argparse import ArgumentParser, Namespace
from collections.abc import Mapping, Sequence
from itertools import product
from pathlib import Path
from typing import Any

from ..common.io import read_json
from ..schemes.contract import TrainingScheme
from .contract import TuningStrategy


def _parse_scalar(raw: str) -> Any:
    token = raw.strip()
    if not token:
        raise ValueError("Grid value cannot be empty")
    try:
        value = json.loads(token)
    except json.JSONDecodeError:
        return token
    if isinstance(value, (list, dict)):
        raise ValueError(f"Grid value must be scalar, got: {token}")
    return value


def parse_grid_item(spec: str) -> tuple[str, tuple[Any, ...]]:
    if "=" not in spec:
        raise ValueError(f"Expected KEY=V1,V2 format for --grid, got: {spec}")
    raw_key, raw_values = spec.split("=", 1)
    key = raw_key.strip().replace("-", "_")
    if not key:
        raise ValueError(f"Missing parameter name in --grid: {spec}")
    values = tuple(_parse_scalar(part) for part in raw_values.split(","))
    return key, values


def load_grid_file(path: Path) -> dict[str, tuple[Any, ...]]:
    data = read_json(path)
    grid: dict[str, tuple[Any, ...]] = {}
    for raw_key, raw_values in data.items():
        if not isinstance(raw_values, list) or not raw_values:
            raise ValueError(f"Grid entry '{raw_key}' must be a non-empty JSON list")
        grid[raw_key.strip().replace("-", "_")] = tuple(raw_values)
    return grid


def expand_grid(grid: Mapping[str, Sequence[Any]]) -> tuple[dict[str, Any], ...]:
    if not grid:
        raise ValueError("Grid search space cannot be empty")
    keys = tuple(grid.keys())
    value_lists = tuple(grid[key] for key in keys)
    if any(len(values) == 0 for values in value_lists):
        raise ValueError("Every parameter in the grid must have at least one value")
    return tuple(dict(zip(keys, combo, strict=True)) for combo in product(*value_lists))


def add_cli_args(parser: ArgumentParser) -> None:
    parser.add_argument(
        "--grid",
        action="append",
        default=[],
        metavar="KEY=V1,V2",
        help="Parameter values to sweep (repeatable, e.g. --grid alpha=0.01,0.05)",
    )
    parser.add_argument(
        "--grid-file",
        type=Path,
        default=None,
        help="Path to JSON file mapping parameter names to lists of values",
    )


def build_candidates(
    scheme: TrainingScheme[Any, Any, Any], args: Namespace
) -> tuple[dict[str, Any], ...]:
    grid: dict[str, tuple[Any, ...]] = {}
    if args.grid_file is not None:
        grid.update(load_grid_file(args.grid_file))
    for spec in args.grid:
        key, values = parse_grid_item(spec)
        grid[key] = values
    if not grid:
        grid = {key: tuple(values) for key, values in scheme.default_grid.items()}
    return expand_grid(grid)


GRID_STRATEGY = TuningStrategy(
    name="grid",
    description="Exhaustive grid search over hyperparameter combinations",
    add_cli_args=add_cli_args,
    build_candidates=build_candidates,
)
