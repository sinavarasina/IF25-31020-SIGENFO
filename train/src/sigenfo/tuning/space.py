"""Shared hyperparameter search-space parsing for tuning strategies."""

import json
from argparse import ArgumentParser, Namespace
from pathlib import Path
from typing import Any

from ..common.io import read_json
from ..schemes.contract import TrainingScheme

type SearchSpace = dict[str, tuple[Any, ...]]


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


def load_grid_file(path: Path) -> SearchSpace:
    data = read_json(path)
    space: SearchSpace = {}
    for raw_key, raw_values in data.items():
        if not isinstance(raw_values, list) or not raw_values:
            raise ValueError(f"Grid entry '{raw_key}' must be a non-empty JSON list")
        space[raw_key.strip().replace("-", "_")] = tuple(raw_values)
    return space


def add_space_args(parser: ArgumentParser) -> None:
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


def resolve_space(
    scheme: TrainingScheme[Any, Any, Any], args: Namespace
) -> SearchSpace:
    space: SearchSpace = {}
    if args.grid_file is not None:
        space.update(load_grid_file(args.grid_file))
    for spec in args.grid:
        key, values = parse_grid_item(spec)
        space[key] = values
    if not space:
        space = {key: tuple(values) for key, values in scheme.default_grid.items()}
    return space
