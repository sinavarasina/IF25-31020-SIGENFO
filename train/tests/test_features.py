import pytest

from sigenfo.game.features import FEATURE_NAMES, features
from sigenfo.schemes.linear_q.learner import LinearQState, update_weights


def test_hypothetical_action_can_win_or_block_reachable_threat() -> None:
    board = (0,) * 35 + (1, 1, 1, 0, -1, -1, -1)
    assert features(board, 3)[:2] == (1, 0)
    assert features(board, 0)[1] == pytest.approx(1 / 7)
    assert features(tuple(-x for x in board), 3)[:2] == (1, 0)


def test_terminal_update_uses_reward_only() -> None:
    weights = (2.0,) + (0.0,) * (len(FEATURE_NAMES) - 1)
    state = LinearQState(weights, (1.0,) + weights[1:])
    update_weights(state, -1, None, 0.5, 1)
    assert state.weights == (0.5,) + weights[1:]
    assert state.previous is None
