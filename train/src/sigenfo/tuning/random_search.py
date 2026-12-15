"""Deterministic random search tuning strategy over discrete search spaces."""

from argparse import ArgumentParser, Namespace
from collections.abc import Mapping, Sequence
from math import prod
from random import Random
from typing import Any

from ..schemes.contract import TrainingScheme
from .contract import TuningStrategy
from .space import add_space_args, resolve_space


def sample_random(
    space: Mapping[str, Sequence[Any]], trials: int, seed: int
) -> tuple[dict[str, Any], ...]:
    if trials < 1:
        raise ValueError("--trials must be positive")
    if seed < 0:
        raise ValueError("--sample-seed must be nonnegative")
    if not space:
        raise ValueError("Random search space cannot be empty")
    keys = tuple(space.keys())
    value_lists = tuple(tuple(space[key]) for key in keys)
    if any(len(values) == 0 for values in value_lists):
        raise ValueError("Every parameter in the space must have at least one value")
    total = prod(len(values) for values in value_lists)
    target = min(trials, total)
    rng = Random(seed)
    seen: set[tuple[int, ...]] = set()
    chosen: list[dict[str, Any]] = []
    while len(chosen) < target:
        indices = tuple(rng.randrange(len(values)) for values in value_lists)
        if indices in seen:
            continue
        seen.add(indices)
        chosen.append(
            {
                key: values[idx]
                for key, values, idx in zip(keys, value_lists, indices, strict=True)
            }
        )
    return tuple(chosen)


def add_cli_args(parser: ArgumentParser) -> None:
    add_space_args(parser)
    parser.add_argument(
        "--trials",
        type=int,
        default=12,
        help="Maximum number of unique random combinations to evaluate",
    )
    parser.add_argument(
        "--sample-seed",
        type=int,
        default=42,
        help="Seed for reproducible random hyperparameter sampling",
    )


def build_candidates(
    scheme: TrainingScheme[Any, Any, Any], args: Namespace
) -> tuple[dict[str, Any], ...]:
    space = resolve_space(scheme, args)
    return sample_random(space, trials=args.trials, seed=args.sample_seed)


RANDOM_STRATEGY = TuningStrategy(
    name="random",
    description="Deterministic random search without replacement over a search space",
    add_cli_args=add_cli_args,
    build_candidates=build_candidates,
)
