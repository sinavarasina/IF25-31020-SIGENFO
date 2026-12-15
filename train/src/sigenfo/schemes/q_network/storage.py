"""Serialize and load versioned vanilla Q-network models."""

from pathlib import Path
from typing import Any

import numpy as np

from ...common.io import read_json, write_json
from ...game.policies import PolicyFactory
from .learner import q_network_policy
from .network import (
    INPUT_DIM,
    INPUT_SHAPE,
    OUTPUT_DIM,
    LayerWeights,
    NetworkWeights,
    weights_are_finite,
)
from .params import ALLOWED_HIDDEN_LAYERS

SCHEME_NAME = "q-network"
HIDDEN_ACTIVATION = "relu"
OUTPUT_ACTIVATION = "tanh"


def save_model(
    path: Path,
    weights: NetworkWeights,
    episode: int,
    env_hash: str,
) -> None:
    layers = [
        {
            "name": f"linear_{index}",
            "in_features": int(layer.weight.shape[1]),
            "out_features": int(layer.weight.shape[0]),
            "weight": layer.weight.tolist(),
            "bias": layer.bias.tolist(),
        }
        for index, layer in enumerate(weights)
    ]
    write_json(
        path,
        {
            "scheme": SCHEME_NAME,
            "episode": episode,
            "environment_sha256": env_hash,
            "input_shape": list(INPUT_SHAPE),
            "hidden_layers": len(weights) - 1,
            "hidden_dim": int(weights[0].weight.shape[0]),
            "hidden_activation": HIDDEN_ACTIVATION,
            "output_activation": OUTPUT_ACTIVATION,
            "board_perspective": "channel0=own, channel1=opponent",
            "tie_break": "uniform_random_among_best_legal_actions",
            "layers": layers,
        },
    )


def _parse_layer(raw: Any, expected_in: int) -> tuple[LayerWeights, int]:
    if not isinstance(raw, dict):
        raise ValueError("Invalid Q-network layer entry")
    weight = np.asarray(raw.get("weight"), dtype=np.float64)
    bias = np.asarray(raw.get("bias"), dtype=np.float64)
    if weight.ndim != 2 or bias.ndim != 1:
        raise ValueError("Invalid Q-network layer tensor dimensions")
    out_dim, in_dim = weight.shape
    if in_dim != expected_in or bias.shape[0] != out_dim or out_dim < 1:
        raise ValueError("Incompatible Q-network layer shape")
    return LayerWeights(weight=weight, bias=bias), out_dim


def load_weights(path: Path, env_hash: str) -> NetworkWeights:
    data = read_json(path)
    if data.get("scheme") != SCHEME_NAME:
        raise ValueError(f"Expected '{SCHEME_NAME}' model artifact")
    if data.get("environment_sha256") != env_hash:
        raise ValueError("Model was saved with a different environment file")
    if tuple(data.get("input_shape", ())) != INPUT_SHAPE:
        raise ValueError("Model uses an incompatible input_shape")
    if (
        data.get("hidden_activation") != HIDDEN_ACTIVATION
        or data.get("output_activation") != OUTPUT_ACTIVATION
    ):
        raise ValueError("Model uses unsupported activations")
    raw_layers = data.get("layers")
    if (
        not isinstance(raw_layers, list)
        or len(raw_layers) - 1 not in ALLOWED_HIDDEN_LAYERS
    ):
        raise ValueError("Model must contain 2 or 3 hidden layers")
    parsed: list[LayerWeights] = []
    expected_in = INPUT_DIM
    for entry in raw_layers:
        layer, expected_in = _parse_layer(entry, expected_in)
        parsed.append(layer)
    if expected_in != OUTPUT_DIM:
        raise ValueError("Final Q-network layer must output 7 column values")
    weights = tuple(parsed)
    if not weights_are_finite(weights):
        raise ValueError("Invalid Q-network weights")
    return weights


def load_policy(path: Path, env_hash: str) -> PolicyFactory:
    weights = load_weights(path, env_hash)
    return lambda rng: q_network_policy(weights, rng)
