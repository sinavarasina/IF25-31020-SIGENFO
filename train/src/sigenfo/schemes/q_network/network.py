"""Vectorized pure NumPy shallow MLP primitives for vanilla Q-network."""

from dataclasses import dataclass
from math import sqrt
from random import Random

import numpy as np

from ...game.board import ROWS, Observation, legal_actions
from .features import (
    FEATURE_MODE_RAW,
    FEATURE_MODE_TACTICAL,
    TACTICAL_FEATURE_DIM,
    FloatArray,
    legal_action_matrix,
)

RAW_INPUT_SHAPE = (2, ROWS, 7)
RAW_INPUT_DIM = 2 * ROWS * 7
OUTPUT_LINEAR = "linear"
OUTPUT_TANH = "tanh"


@dataclass
class LayerWeights:
    weight: FloatArray
    bias: FloatArray


type NetworkWeights = tuple[LayerWeights, ...]


@dataclass(frozen=True)
class ModelWeights:
    layers: NetworkWeights
    feature_mode: str = FEATURE_MODE_TACTICAL
    output_activation: str = OUTPUT_LINEAR


@dataclass(frozen=True)
class BatchCache:
    inputs: tuple[FloatArray, ...]
    pre_activations: tuple[FloatArray, ...]
    outputs: FloatArray


def encode_raw_observation(observation: Observation) -> FloatArray:
    planes = np.transpose(observation["observation"], (2, 0, 1))
    return np.ascontiguousarray(planes, dtype=np.float64).reshape(1, RAW_INPUT_DIM)


def init_model(hidden_layers: int, hidden_dim: int, rng: Random) -> ModelWeights:
    generator = np.random.default_rng(rng.getrandbits(64))
    dims = (TACTICAL_FEATURE_DIM, *((hidden_dim,) * hidden_layers), 1)
    last_idx = len(dims) - 2
    layers = tuple(
        LayerWeights(
            weight=generator.uniform(
                -(0.1 if index == last_idx else sqrt(6.0)) / sqrt(in_dim),
                (0.1 if index == last_idx else sqrt(6.0)) / sqrt(in_dim),
                size=(out_dim, in_dim),
            ).astype(np.float64),
            bias=np.zeros((out_dim,), dtype=np.float64),
        )
        for index, (in_dim, out_dim) in enumerate(zip(dims[:-1], dims[1:], strict=True))
    )
    return ModelWeights(layers=layers)


def clone_model(model: ModelWeights) -> ModelWeights:
    cloned = tuple(
        LayerWeights(weight=layer.weight.copy(), bias=layer.bias.copy())
        for layer in model.layers
    )
    return ModelWeights(cloned, model.feature_mode, model.output_activation)


def weights_are_finite(layers: NetworkWeights) -> bool:
    return all(
        bool(np.all(np.isfinite(layer.weight)) and np.all(np.isfinite(layer.bias)))
        for layer in layers
    )


def forward_batch(
    layers: NetworkWeights,
    features: FloatArray,
    output_activation: str = OUTPUT_LINEAR,
) -> BatchCache:
    activation = features
    inputs: list[FloatArray] = []
    pre_activations: list[FloatArray] = []
    last_index = len(layers) - 1
    for index, layer in enumerate(layers):
        inputs.append(activation)
        z = activation @ layer.weight.T + layer.bias
        pre_activations.append(z)
        if index == last_index:
            activation = np.tanh(z) if output_activation == OUTPUT_TANH else z
        else:
            activation = np.maximum(0.0, z)
    return BatchCache(tuple(inputs), tuple(pre_activations), activation)


def backward_batch(
    layers: NetworkWeights,
    cache: BatchCache,
    d_loss_dout: FloatArray,
    output_activation: str = OUTPUT_LINEAR,
) -> NetworkWeights:
    dz = d_loss_dout
    if output_activation == OUTPUT_TANH:
        dz = dz * (1.0 - cache.outputs * cache.outputs)
    grads: list[LayerWeights] = []
    for index in range(len(layers) - 1, -1, -1):
        layer = layers[index]
        grads.append(LayerWeights(dz.T @ cache.inputs[index], np.sum(dz, axis=0)))
        if index > 0:
            da_prev = dz @ layer.weight
            dz = np.where(cache.pre_activations[index - 1] > 0.0, da_prev, 0.0)
    grads.reverse()
    return tuple(grads)


def score_legal_actions(
    model: ModelWeights, observation: Observation
) -> tuple[tuple[int, ...], FloatArray]:
    if model.feature_mode == FEATURE_MODE_RAW:
        actions = legal_actions(observation)
        q_all = forward_batch(
            model.layers, encode_raw_observation(observation), model.output_activation
        ).outputs[0]
        return actions, np.asarray([float(q_all[c]) for c in actions], dtype=np.float64)
    actions, matrix = legal_action_matrix(observation)
    scores = forward_batch(model.layers, matrix, model.output_activation).outputs
    return actions, scores.reshape(-1)
