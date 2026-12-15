"""Serialize and load versioned shallow Q-network models (tactical-v1 & raw-board)."""

from pathlib import Path
from typing import Any

import numpy as np

from ...common.io import read_json, write_json
from ...game.board import COLS
from ...game.policies import PolicyFactory
from .features import (
    FEATURE_MODE_RAW,
    FEATURE_MODE_TACTICAL,
    TACTICAL_FEATURE_DIM,
    TACTICAL_FEATURE_NAMES,
)
from .network import (
    OUTPUT_LINEAR,
    OUTPUT_TANH,
    RAW_INPUT_DIM,
    RAW_INPUT_SHAPE,
    LayerWeights,
    ModelWeights,
    weights_are_finite,
)
from .params import ALLOWED_HIDDEN_LAYERS
from .policy import q_network_policy

SCHEME_NAME = "q-network"
HIDDEN_ACTIVATION = "relu"


def save_model(
    path: Path,
    model: ModelWeights,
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
        for index, layer in enumerate(model.layers)
    ]
    payload: dict[str, Any] = {
        "scheme": SCHEME_NAME,
        "feature_mode": model.feature_mode,
        "episode": episode,
        "environment_sha256": env_hash,
        "hidden_layers": len(model.layers) - 1,
        "hidden_dim": int(model.layers[0].weight.shape[0]),
        "hidden_activation": HIDDEN_ACTIVATION,
        "output_activation": model.output_activation,
        "tie_break": "uniform_random_among_best_legal_actions",
        "layers": layers,
    }
    if model.feature_mode == FEATURE_MODE_TACTICAL:
        payload["feature_names"] = list(TACTICAL_FEATURE_NAMES)
        payload["board_perspective"] = "own=1, opponent=-1, empty=0"
    else:
        payload["input_shape"] = list(RAW_INPUT_SHAPE)
        payload["board_perspective"] = "channel0=own, channel1=opponent"
    write_json(path, payload)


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


def _resolve_layout(data: dict[str, Any]) -> tuple[str, str, int, int]:
    mode = str(data.get("feature_mode", FEATURE_MODE_RAW))
    out_act = str(data.get("output_activation", ""))
    if data.get("hidden_activation") != HIDDEN_ACTIVATION:
        raise ValueError("Model uses unsupported activations")
    if mode == FEATURE_MODE_TACTICAL:
        if out_act not in (OUTPUT_LINEAR, OUTPUT_TANH):
            raise ValueError("Model uses unsupported activations")
        if tuple(data.get("feature_names", ())) != TACTICAL_FEATURE_NAMES:
            raise ValueError("Model uses incompatible tactical feature_names")
        return mode, out_act, TACTICAL_FEATURE_DIM, 1
    if mode == FEATURE_MODE_RAW:
        if out_act != OUTPUT_TANH:
            raise ValueError("Model uses unsupported activations")
        if tuple(data.get("input_shape", ())) != RAW_INPUT_SHAPE:
            raise ValueError("Model uses an incompatible input_shape")
        return mode, out_act, RAW_INPUT_DIM, COLS
    raise ValueError(f"Unsupported Q-network feature_mode: {mode}")


def load_weights(path: Path, env_hash: str) -> ModelWeights:
    data = read_json(path)
    if data.get("scheme") != SCHEME_NAME:
        raise ValueError(f"Expected '{SCHEME_NAME}' model artifact")
    if data.get("environment_sha256") != env_hash:
        raise ValueError("Model was saved with a different environment file")
    mode, out_act, expected_in, expected_out = _resolve_layout(data)
    raw_layers = data.get("layers")
    if (
        not isinstance(raw_layers, list)
        or len(raw_layers) - 1 not in ALLOWED_HIDDEN_LAYERS
    ):
        raise ValueError("Model must contain 1, 2, or 3 hidden layers")
    parsed: list[LayerWeights] = []
    for entry in raw_layers:
        layer, expected_in = _parse_layer(entry, expected_in)
        parsed.append(layer)
    if expected_in != expected_out:
        raise ValueError(f"Final Q-network layer must output {expected_out} value(s)")
    layers = tuple(parsed)
    if not weights_are_finite(layers):
        raise ValueError("Invalid Q-network weights")
    return ModelWeights(layers=layers, feature_mode=mode, output_activation=out_act)


def load_policy(path: Path, env_hash: str) -> PolicyFactory:
    model = load_weights(path, env_hash)
    return lambda rng: q_network_policy(model, rng)
