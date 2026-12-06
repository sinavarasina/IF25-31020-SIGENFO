"""Serialize and load versioned linear Q-learning models."""

from math import isfinite
from pathlib import Path

from ...common.io import read_json, write_json
from ...game.features import FEATURE_NAMES, FEATURE_VERSION, Features
from ...game.policies import PolicyFactory, linear_policy

SCHEME_NAME = "linear-q"


def save_model(path: Path, weights: Features, episode: int, env_hash: str) -> None:
    write_json(
        path,
        {
            "scheme": SCHEME_NAME,
            "feature_version": FEATURE_VERSION,
            "feature_names": FEATURE_NAMES,
            "episode": episode,
            "weights": weights,
            "environment_sha256": env_hash,
            "board_perspective": "own=1, opponent=-1, empty=0",
            "tie_break": "uniform_random_among_best_legal_actions",
        },
    )


def load_weights(path: Path, env_hash: str) -> Features:
    data = read_json(path)
    if (
        data["feature_version"] != FEATURE_VERSION
        or tuple(data["feature_names"]) != FEATURE_NAMES
    ):
        raise ValueError("Model uses an incompatible feature version or order")
    if data["environment_sha256"] != env_hash:
        raise ValueError("Model was saved with a different environment file")
    weights = tuple(float(value) for value in data["weights"])
    if len(weights) != len(FEATURE_NAMES) or not all(isfinite(w) for w in weights):
        raise ValueError("Invalid model weights")
    return weights


def load_policy(path: Path, env_hash: str) -> PolicyFactory:
    weights = load_weights(path, env_hash)
    return lambda rng: linear_policy(weights, rng)
