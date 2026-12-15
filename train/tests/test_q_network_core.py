from random import Random

import numpy as np
import pytest

from sigenfo.game.board import COLS, ROWS, Observation, relative_board
from sigenfo.schemes.q_network.features import TACTICAL_FEATURE_DIM, action_features
from sigenfo.schemes.q_network.learner import Transition, compute_lambda_targets
from sigenfo.schemes.q_network.network import backward_batch, forward_batch, init_model
from sigenfo.schemes.q_network.optimizer import smooth_l1_batch
from sigenfo.schemes.q_network.params import QNetworkParams, parse_params
from sigenfo.schemes.q_network.schedules import cosine_lr_at, epsilon_at, temperature_at
from sigenfo.schemes.q_network.shaping import board_potential, pbrs_reward


def _empty_obs() -> Observation:
    return {
        "observation": np.zeros((ROWS, COLS, 2), dtype=np.int8),
        "action_mask": np.ones(COLS, dtype=np.int8),
    }


def test_parse_params_and_schedules() -> None:
    params = parse_params({"hidden_layers": 1, "td_lambda": 0.75, "temperature": 0.2})
    assert params == QNetworkParams(hidden_layers=1, td_lambda=0.75, temperature=0.2)
    assert epsilon_at(params, 1, 100) == pytest.approx(params.epsilon_start)
    assert epsilon_at(params, 90, 100) == pytest.approx(params.epsilon_end)
    assert cosine_lr_at(params, 1, 100) == pytest.approx(params.lr)
    assert cosine_lr_at(params, 100, 100) == pytest.approx(
        params.lr * params.lr_min_ratio
    )
    assert temperature_at(params, 1, 100) == pytest.approx(0.2)
    assert temperature_at(params, 100, 100) < 0.2
    with pytest.raises(ValueError, match="hidden_layers"):
        parse_params({"hidden_layers": 4})
    with pytest.raises(ValueError, match="Unknown q-network parameter"):
        parse_params({"replay_size": 1000})


def test_tactical_features_symmetry_and_detection() -> None:
    obs = _empty_obs()
    obs["observation"][5, 0:3, 1] = 1
    board = relative_board(obs)
    block_feats = action_features(board, 3)
    assert len(block_feats) == TACTICAL_FEATURE_DIM
    assert block_feats[1] == 1.0  # blocked_opp_win
    assert block_feats[3] == 0.0  # opp_has_reply_win

    miss_feats = action_features(board, 6)
    assert miss_feats[1] == 0.0
    assert miss_feats[3] == 1.0

    mirrored_obs: Observation = {
        "observation": np.ascontiguousarray(obs["observation"][:, ::-1, :]),
        "action_mask": obs["action_mask"].copy(),
    }
    assert action_features(relative_board(mirrored_obs), 3) == pytest.approx(
        block_feats
    )
    assert action_features(relative_board(mirrored_obs), 0) == pytest.approx(miss_feats)


def test_batch_numerical_gradient_linear_output() -> None:
    model = init_model(hidden_layers=2, hidden_dim=8, rng=Random(11))
    rng = np.random.default_rng(17)
    batch = rng.normal(size=(4, TACTICAL_FEATURE_DIM)).astype(np.float64)
    targets = np.asarray([[1.0], [-0.5], [0.25], [-1.0]], dtype=np.float64)

    cache = forward_batch(model.layers, batch, model.output_activation)
    _, d_loss = smooth_l1_batch(cache.outputs, targets)
    grads = backward_batch(model.layers, cache, d_loss, model.output_activation)
    eps = 1e-6
    for layer, grad in zip(model.layers, grads, strict=True):
        for coord in ((0, 0), (layer.weight.shape[0] - 1, layer.weight.shape[1] - 1)):
            orig = float(layer.weight[coord])
            layer.weight[coord] = orig + eps
            loss_p, _ = smooth_l1_batch(
                forward_batch(model.layers, batch, model.output_activation).outputs,
                targets,
            )
            layer.weight[coord] = orig - eps
            loss_m, _ = smooth_l1_batch(
                forward_batch(model.layers, batch, model.output_activation).outputs,
                targets,
            )
            layer.weight[coord] = orig
            numerical = (loss_p - loss_m) / (2.0 * eps)
            assert grad.weight[coord] == pytest.approx(numerical, rel=1e-4, abs=1e-6)


def test_lambda_targets_and_pbrs() -> None:
    zero = np.zeros(TACTICAL_FEATURE_DIM, dtype=np.float64)
    trace = [
        Transition(zero, reward=0.0, next_value=0.4, done=False),
        Transition(zero, reward=1.0, next_value=0.0, done=True),
    ]
    td0 = compute_lambda_targets(trace, gamma=0.9, td_lambda=0.0)
    mc = compute_lambda_targets(trace, gamma=0.9, td_lambda=1.0)
    mid = compute_lambda_targets(trace, gamma=0.9, td_lambda=0.5)
    assert td0.tolist() == pytest.approx([0.36, 1.0])
    assert mc.tolist() == pytest.approx([0.9, 1.0])
    assert mid.tolist() == pytest.approx([0.63, 1.0])

    s0, s1 = _empty_obs(), _empty_obs()
    s1["observation"][5, 0:3, 0] = 1
    assert pbrs_reward(0.0, s0, s1, gamma=0.95, scale=0.0) == 0.0
    r0 = pbrs_reward(0.0, s0, s1, gamma=0.95, scale=0.1)
    r1 = pbrs_reward(1.0, s1, None, gamma=0.95, scale=0.1)
    assert r0 + 0.95 * r1 == pytest.approx(0.95 - 0.1 * board_potential(s0))
