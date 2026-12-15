"""Pure NumPy shallow MLP primitives for Connect Four Q-value estimation."""

from dataclasses import dataclass
from math import sqrt
from random import Random

import numpy as np
from numpy import dtype, float64, ndarray

from ...game.board import COLS, ROWS, Observation

type FloatArray = ndarray[tuple[int, ...], dtype[float64]]

INPUT_SHAPE = (2, ROWS, COLS)
INPUT_DIM = 2 * ROWS * COLS
OUTPUT_DIM = COLS


@dataclass
class LayerWeights:
    weight: FloatArray
    bias: FloatArray


type NetworkWeights = tuple[LayerWeights, ...]


@dataclass(frozen=True)
class ForwardCache:
    inputs: tuple[FloatArray, ...]
    pre_activations: tuple[FloatArray, ...]
    q_values: FloatArray


def encode_observation(observation: Observation) -> FloatArray:
    planes = np.transpose(observation["observation"], (2, 0, 1))
    return np.ascontiguousarray(planes, dtype=np.float64).reshape(INPUT_DIM)


def flip_observation(observation: Observation) -> Observation:
    return {
        "observation": np.ascontiguousarray(observation["observation"][:, ::-1, :]),
        "action_mask": np.ascontiguousarray(observation["action_mask"][::-1]),
    }


def init_weights(hidden_layers: int, hidden_dim: int, rng: Random) -> NetworkWeights:
    generator = np.random.default_rng(rng.getrandbits(64))
    dims = (INPUT_DIM, *((hidden_dim,) * hidden_layers), OUTPUT_DIM)
    layers: list[LayerWeights] = []
    for in_dim, out_dim in zip(dims[:-1], dims[1:], strict=True):
        bound = 1.0 / sqrt(in_dim)
        weight = generator.uniform(-bound, bound, size=(out_dim, in_dim)).astype(
            np.float64
        )
        bias = generator.uniform(-bound, bound, size=(out_dim,)).astype(np.float64)
        layers.append(LayerWeights(weight=weight, bias=bias))
    return tuple(layers)


def clone_weights(weights: NetworkWeights) -> NetworkWeights:
    return tuple(
        LayerWeights(weight=layer.weight.copy(), bias=layer.bias.copy())
        for layer in weights
    )


def weights_are_finite(weights: NetworkWeights) -> bool:
    return all(
        bool(np.all(np.isfinite(layer.weight)) and np.all(np.isfinite(layer.bias)))
        for layer in weights
    )


def forward(weights: NetworkWeights, features: FloatArray) -> ForwardCache:
    activation = features
    inputs: list[FloatArray] = []
    pre_activations: list[FloatArray] = []
    last_index = len(weights) - 1
    for index, layer in enumerate(weights):
        inputs.append(activation)
        z = layer.weight @ activation + layer.bias
        pre_activations.append(z)
        activation = np.tanh(z) if index == last_index else np.maximum(0.0, z)
    return ForwardCache(
        inputs=tuple(inputs),
        pre_activations=tuple(pre_activations),
        q_values=activation,
    )


def forward_q_values(weights: NetworkWeights, observation: Observation) -> FloatArray:
    return forward(weights, encode_observation(observation)).q_values


def backward(
    weights: NetworkWeights,
    cache: ForwardCache,
    action: int,
    d_loss_dq: float,
) -> NetworkWeights:
    dz = np.zeros(OUTPUT_DIM, dtype=np.float64)
    q_action = float(cache.q_values[action])
    dz[action] = d_loss_dq * (1.0 - q_action * q_action)
    grads: list[LayerWeights] = []
    for index in range(len(weights) - 1, -1, -1):
        layer = weights[index]
        d_weight = np.outer(dz, cache.inputs[index])
        d_bias = dz.copy()
        grads.append(LayerWeights(weight=d_weight, bias=d_bias))
        if index > 0:
            da_prev = layer.weight.T @ dz
            dz = np.where(cache.pre_activations[index - 1] > 0.0, da_prev, 0.0)
    grads.reverse()
    return tuple(grads)
