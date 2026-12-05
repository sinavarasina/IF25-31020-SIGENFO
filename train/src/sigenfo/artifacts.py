"""Write and read run artifacts and versioned linear models."""

import json
from hashlib import sha256
from math import isfinite
from pathlib import Path
from typing import TextIO

from .features import FEATURE_NAMES, FEATURE_VERSION, Features


def fingerprint(path: Path) -> str:
    return sha256(path.read_bytes()).hexdigest()


def write_json(path: Path, data: object) -> None:
    path.write_text(
        json.dumps(data, indent=2, allow_nan=False) + "\n", encoding="utf-8"
    )


def log_row(stream: TextIO, data: object) -> None:
    stream.write(json.dumps(data, allow_nan=False) + "\n")


def save_model(path: Path, weights: Features, episode: int, env_hash: str) -> None:
    write_json(
        path,
        {
            "feature_version": FEATURE_VERSION,
            "feature_names": FEATURE_NAMES,
            "episode": episode,
            "weights": weights,
            "environment_sha256": env_hash,
            "board_perspective": "own=1, opponent=-1, empty=0",
            "tie_break": "uniform_random_among_best_legal_actions",
        },
    )


def load_model(path: Path, env_hash: str) -> Features:
    data = json.loads(path.read_text(encoding="utf-8"))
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
