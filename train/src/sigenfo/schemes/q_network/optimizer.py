"""Vectorized Smooth L1 loss, gradient clipping, and AdamW for shallow MLPs."""

from dataclasses import dataclass
from math import sqrt

import numpy as np

from .features import FloatArray
from .network import LayerWeights, NetworkWeights

ADAM_BETA1 = 0.9
ADAM_BETA2 = 0.999
ADAM_EPS = 1e-8


@dataclass
class AdamState:
    first_moment: NetworkWeights
    second_moment: NetworkWeights
    step: int = 0


def _zero_layers(layers: NetworkWeights) -> NetworkWeights:
    return tuple(
        LayerWeights(
            weight=np.zeros_like(layer.weight),
            bias=np.zeros_like(layer.bias),
        )
        for layer in layers
    )


def init_adam(layers: NetworkWeights) -> AdamState:
    return AdamState(
        first_moment=_zero_layers(layers),
        second_moment=_zero_layers(layers),
        step=0,
    )


def smooth_l1_batch(
    predictions: FloatArray, targets: FloatArray
) -> tuple[float, FloatArray]:
    diff = predictions - targets
    abs_diff = np.abs(diff)
    losses = np.where(abs_diff < 1.0, 0.5 * diff * diff, abs_diff - 0.5)
    grad = np.where(abs_diff < 1.0, diff, np.sign(diff)) / float(predictions.shape[0])
    return float(np.mean(losses)), grad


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


def adamw_step(
    layers: NetworkWeights,
    adam: AdamState,
    grads: NetworkWeights,
    lr: float,
    weight_decay: float,
) -> None:
    adam.step += 1
    bc1 = 1.0 - ADAM_BETA1**adam.step
    bc2 = 1.0 - ADAM_BETA2**adam.step
    decay = 1.0 - lr * weight_decay
    for layer, m_layer, v_layer, g_layer in zip(
        layers, adam.first_moment, adam.second_moment, grads, strict=True
    ):
        if weight_decay > 0.0:
            layer.weight *= decay
        for attr in ("weight", "bias"):
            param = getattr(layer, attr)
            m = getattr(m_layer, attr)
            v = getattr(v_layer, attr)
            grad = getattr(g_layer, attr)
            m[:] = ADAM_BETA1 * m + (1.0 - ADAM_BETA1) * grad
            v[:] = ADAM_BETA2 * v + (1.0 - ADAM_BETA2) * (grad * grad)
            param -= lr * (m / bc1) / (np.sqrt(v / bc2) + ADAM_EPS)
