"""Vectorized pure NumPy shallow MLP primitives for vanilla Q-network."""

from dataclasses import dataclass
from math import sqrt
from random import Random

import numpy as np

from ...game.board import Observation
from .features import TACTICAL_FEATURE_DIM, FloatArray, legal_action_matrix


@dataclass
class LayerWeights:
    weight: FloatArray
    bias: FloatArray


type NetworkWeights = tuple[LayerWeights, ...]


@dataclass(frozen=True)
class BatchCache:
    inputs: tuple[FloatArray, ...]
    pre_activations: tuple[FloatArray, ...]
    outputs: FloatArray


def init_weights(hidden_layers: int, hidden_dim: int, rng: Random) -> NetworkWeights:
    generator = np.random.default_rng(rng.getrandbits(64))
    dims = (TACTICAL_FEATURE_DIM, *((hidden_dim,) * hidden_layers), 1)
    last_idx = len(dims) - 2
    return tuple(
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


def clone_weights(layers: NetworkWeights) -> NetworkWeights:
    return tuple(
        LayerWeights(weight=layer.weight.copy(), bias=layer.bias.copy())
        for layer in layers
    )


def weights_are_finite(layers: NetworkWeights) -> bool:
    return all(
        bool(np.all(np.isfinite(layer.weight)) and np.all(np.isfinite(layer.bias)))
        for layer in layers
    )


def forward_batch(layers: NetworkWeights, features: FloatArray) -> BatchCache:
    activation = features
    inputs: list[FloatArray] = []
    pre_activations: list[FloatArray] = []
    last_index = len(layers) - 1
    for index, layer in enumerate(layers):
        inputs.append(activation)
        z = activation @ layer.weight.T + layer.bias
        pre_activations.append(z)
        activation = z if index == last_index else np.maximum(0.0, z)
    return BatchCache(tuple(inputs), tuple(pre_activations), activation)


def backward_batch(
    layers: NetworkWeights, cache: BatchCache, d_loss_dout: FloatArray
) -> NetworkWeights:
    dz = d_loss_dout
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
    layers: NetworkWeights, observation: Observation
) -> tuple[tuple[int, ...], FloatArray]:
    actions, matrix = legal_action_matrix(observation)
    scores = forward_batch(layers, matrix).outputs.reshape(-1)
    return actions, scores
