"""Data contract for pluggable hyperparameter tuning strategies."""

from argparse import ArgumentParser, Namespace
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from ..schemes.contract import TrainingScheme


@dataclass(frozen=True)
class TuningStrategy:
    name: str
    description: str
    add_cli_args: Callable[[ArgumentParser], None]
    build_candidates: Callable[
        [TrainingScheme[Any, Any, Any], Namespace], tuple[dict[str, Any], ...]
    ]
