"""Data contracts shared by training schemes and execution runners."""

from argparse import ArgumentParser
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from pathlib import Path
from random import Random
from typing import Any

from pettingzoo import AECEnv

from ..game.policies import PolicyFactory


@dataclass(frozen=True)
class RunConfig:
    episodes: int = 5000
    checkpoint_every: int = 500
    validation_games: int = 20
    test_games: int = 50
    seed: int = 42


def validate_run_config(config: RunConfig) -> RunConfig:
    if (
        min(
            config.episodes,
            config.checkpoint_every,
            config.validation_games,
            config.test_games,
        )
        < 1
    ):
        raise ValueError("episode, checkpoint and game counts must be positive")
    if config.seed < 0:
        raise ValueError("seed must be nonnegative")
    return config


@dataclass(frozen=True)
class EpisodeContext:
    episode: int
    total_episodes: int
    side: str
    agent_rng: Random
    opponent_rng: Random


@dataclass(frozen=True)
class EpisodeResult:
    reward: float
    moves: int
    metrics: dict[str, float | int]


@dataclass(frozen=True)
class TrainResult:
    scheme: str
    output_dir: Path
    model_path: Path
    best_episode: int
    best_validation_score: int
    max_validation_score: int
    params: dict[str, Any]


@dataclass(frozen=True)
class TrainingScheme[State, Snapshot, Params]:
    name: str
    description: str
    default_params: Params
    default_grid: Mapping[str, tuple[Any, ...]]
    add_cli_args: Callable[[ArgumentParser], None]
    parse_params: Callable[[Mapping[str, Any]], Params]
    serialize_params: Callable[[Params], dict[str, Any]]
    init_state: Callable[[Params, Random], State]
    train_episode: Callable[[AECEnv, State, Params, EpisodeContext], EpisodeResult]
    snapshot: Callable[[State], Snapshot]
    make_policy: Callable[[Snapshot], PolicyFactory]
    save_model: Callable[[Path, Snapshot, int, str], None]
    load_policy: Callable[[Path, str], PolicyFactory]
