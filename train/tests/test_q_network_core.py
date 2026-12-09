from random import Random

import numpy as np
import pytest

from sigenfo.game.board import COLS, ROWS, Observation
from sigenfo.schemes.q_network.network import (
    backward,
    encode_observation,
    flip_observation,
    forward,
    init_weights,
)
from sigenfo.schemes.q_network.optimizer import smooth_l1_loss_and_grad
from sigenfo.schemes.q_network.params import QNetworkParams, epsilon_at, parse_params
from sigenfo.schemes.q_network.shaping import (
    BLOCK_REWARD,
    CENTER_BONUS,
    MISSED_BLOCK_PENALTY,
    SINGLE_THREAT_REWARD,
    compute_shaped_reward,
)


def _empty_obs() -> Observation:
    return {
        "observation": np.zeros((ROWS, COLS, 2), dtype=np.int8),
        "action_mask": np.ones(COLS, dtype=np.int8),
    }


def test_parse_params_and_schedule() -> None:
    params = parse_params({"hidden_layers": 3, "lr": 1e-4, "use_shaping": False})
    assert params == QNetworkParams(hidden_layers=3, lr=1e-4, use_shaping=False)
    assert epsilon_at(params, 1, 100) == pytest.approx(1.0)
    assert epsilon_at(params, 90, 100) == pytest.approx(params.epsilon_end)
    with pytest.raises(ValueError, match="hidden_layers"):
        parse_params({"hidden_layers": 1})
    with pytest.raises(ValueError, match="Unknown q-network parameter"):
        parse_params({"batch_size": 32})
    with pytest.raises(ValueError, match="boolean"):
        parse_params({"use_shaping": 1})


def test_forward_bounds_flip_and_numerical_gradient() -> None:
    weights = init_weights(hidden_layers=2, hidden_dim=8, rng=Random(11))
    obs = _empty_obs()
    obs["observation"][5, 0, 0] = 1
    obs["observation"][5, 2, 1] = 1
    flipped = flip_observation(obs)
    assert flipped["observation"][5, 6, 0] == 1
    assert flipped["observation"][5, 4, 1] == 1

    features = encode_observation(obs)
    cache = forward(weights, features)
    assert cache.q_values.shape == (COLS,)
    assert np.all(np.abs(cache.q_values) <= 1.0)

    action, target = 3, 0.75
    _, d_loss = smooth_l1_loss_and_grad(float(cache.q_values[action]), target)
    grads = backward(weights, cache, action, d_loss)
    eps = 1e-6
    for layer_idx, (layer, grad) in enumerate(zip(weights, grads, strict=True)):
        for coord in ((0, 0), (layer.weight.shape[0] - 1, layer.weight.shape[1] - 1)):
            orig = float(layer.weight[coord])
            layer.weight[coord] = orig + eps
            loss_plus, _ = smooth_l1_loss_and_grad(
                float(forward(weights, features).q_values[action]), target
            )
            layer.weight[coord] = orig - eps
            loss_minus, _ = smooth_l1_loss_and_grad(
                float(forward(weights, features).q_values[action]), target
            )
            layer.weight[coord] = orig
            numerical = (loss_plus - loss_minus) / (2.0 * eps)
            assert grad.weight[coord] == pytest.approx(numerical, rel=1e-4, abs=1e-6), (
                f"gradient mismatch at layer {layer_idx} coord {coord}"
            )


def test_reward_shaping_block_miss_and_terminal() -> None:
    prev = _empty_obs()
    prev["observation"][5, 0:3, 1] = 1
    curr = _empty_obs()
    curr["observation"][5, 0:3, 1] = 1
    curr["observation"][5, 3, 0] = 1
    assert compute_shaped_reward(0.0, prev, 3, curr) == pytest.approx(
        BLOCK_REWARD + CENTER_BONUS
    )
    assert compute_shaped_reward(0.0, prev, 5, prev) == pytest.approx(
        MISSED_BLOCK_PENALTY
    )
    threat = _empty_obs()
    threat["observation"][5, 0:3, 0] = 1
    assert compute_shaped_reward(0.0, _empty_obs(), 2, threat) == pytest.approx(
        SINGLE_THREAT_REWARD + 0.01
    )
    assert compute_shaped_reward(1.0, prev, 3, None) == 1.0
