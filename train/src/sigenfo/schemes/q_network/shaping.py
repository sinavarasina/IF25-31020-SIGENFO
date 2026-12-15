"""Tactical step reward shaping for vanilla Q-network training."""

from ...game.board import (
    COLS,
    WINDOWS_AT,
    Board,
    Observation,
    landing_cell,
    relative_board,
)

BLOCK_REWARD = 0.25
MISSED_BLOCK_PENALTY = -0.30
DOUBLE_THREAT_REWARD = 0.25
SINGLE_THREAT_REWARD = 0.10
CENTER_BONUS = 0.02
NEAR_CENTER_BONUS = 0.01


def count_immediate_wins(board: Board, token: int) -> int:
    threats = 0
    for col in range(COLS):
        if board[col] != 0:
            continue
        cell = landing_cell(board, col)
        if any(
            all(i == cell or board[i] == token for i in window)
            for window in WINDOWS_AT[cell]
        ):
            threats += 1
    return threats


def compute_shaped_reward(
    env_reward: float,
    previous_obs: Observation,
    action: int,
    next_obs: Observation | None,
) -> float:
    if next_obs is None:
        return float(env_reward)

    shaped = float(env_reward)
    prev_board = relative_board(previous_obs)
    opp_before = count_immediate_wins(prev_board, token=-1)
    if opp_before > 0:
        cell = landing_cell(prev_board, action)
        after_move = prev_board[:cell] + (1,) + prev_board[cell + 1 :]
        opp_after = count_immediate_wins(after_move, token=-1)
        shaped += BLOCK_REWARD if opp_after < opp_before else MISSED_BLOCK_PENALTY

    curr_board = relative_board(next_obs)
    my_threats = count_immediate_wins(curr_board, token=1)
    if my_threats >= 2:
        shaped += DOUBLE_THREAT_REWARD
    elif my_threats == 1:
        shaped += SINGLE_THREAT_REWARD

    if action == 3:
        shaped += CENTER_BONUS
    elif action in (2, 4):
        shaped += NEAR_CENTER_BONUS

    return shaped
