"""Smooth L1 loss, gradient clipping, and Adam optimizer for shallow MLPs."""

from dataclasses import dataclass
from math import sqrt

import numpy as np

from .network import LayerWeights, NetworkWeights

ADAM_BETA1 = 0.9
ADAM_BETA2 = 0.999
ADAM_EPS = 1e-8


@dataclass
class AdamState:
    first_moment: NetworkWeights
    second_moment: NetworkWeights
    step: int = 0


def _zero_layers(weights: NetworkWeights) -> NetworkWeights:
    return tuple(
        LayerWeights(
            weight=np.zeros_like(layer.weight),
            bias=np.zeros_like(layer.bias),
        )
        for layer in weights
    )


def init_adam(weights: NetworkWeights) -> AdamState:
    return AdamState(
        first_moment=_zero_layers(weights),
        second_moment=_zero_layers(weights),
        step=0,
    )


def smooth_l1_loss_and_grad(prediction: float, target: float) -> tuple[float, float]:
    diff = prediction - target
    abs_diff = abs(diff)
    if abs_diff < 1.0:
        return 0.5 * diff * diff, diff
    return abs_diff - 0.5, 1.0 if diff > 0.0 else -1.0


def average_grads(first: NetworkWeights, second: NetworkWeights) -> NetworkWeights:
    return tuple(
        LayerWeights(
            weight=0.5 * (a.weight + b.weight),
            bias=0.5 * (a.bias + b.bias),
        )
        for a, b in zip(first, second, strict=True)
    )


def clip_grad_norm(grads: NetworkWeights, max_norm: float) -> NetworkWeights:
    squared_sum = sum(
        float(np.sum(layer.weight * layer.weight) + np.sum(layer.bias * layer.bias))
        for layer in grads
    )
    total_norm = sqrt(squared_sum)
    if total_norm <= max_norm:
        return grads
    scale = max_norm / (total_norm + 1e-6)
    return tuple(
        LayerWeights(weight=layer.weight * scale, bias=layer.bias * scale)
        for layer in grads
    )


def adam_step(
    weights: NetworkWeights,
    adam: AdamState,
    grads: NetworkWeights,
    lr: float,
) -> None:
    adam.step += 1
    bc1 = 1.0 - ADAM_BETA1**adam.step
    bc2 = 1.0 - ADAM_BETA2**adam.step
    for layer, m_layer, v_layer, g_layer in zip(
        weights, adam.first_moment, adam.second_moment, grads, strict=True
    ):
        for attr in ("weight", "bias"):
            param = getattr(layer, attr)
            m = getattr(m_layer, attr)
            v = getattr(v_layer, attr)
            grad = getattr(g_layer, attr)
            m[:] = ADAM_BETA1 * m + (1.0 - ADAM_BETA1) * grad
            v[:] = ADAM_BETA2 * v + (1.0 - ADAM_BETA2) * (grad * grad)
            param -= lr * (m / bc1) / (np.sqrt(v / bc2) + ADAM_EPS)
