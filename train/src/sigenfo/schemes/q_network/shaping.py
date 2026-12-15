"""Policy-invariant Potential-Based Reward Shaping (PBRS) for Connect Four."""

from ...game.board import Observation, relative_board
from .board_scan import playable_cells, scan_windows

IMMEDIATE_WEIGHT = 0.45
OPEN_THREE_WEIGHT = 0.12
OPEN_TWO_WEIGHT = 0.02


def board_potential(observation: Observation) -> float:
    board = relative_board(observation)
    playable = playable_cells(board)
    total_pieces = sum(1 for value in board if value != 0)
    own_fav_parity = 1 if total_pieces % 2 == 0 else 0
    stats = scan_windows(board, playable, own_fav_parity)
    own_imm = sum(1 for cell in playable if cell in stats.own_threats)
    opp_imm = sum(1 for cell in playable if cell in stats.opp_threats)
    raw = (
        IMMEDIATE_WEIGHT * (own_imm - opp_imm)
        + OPEN_THREE_WEIGHT * (stats.own_three - stats.opp_three)
        + OPEN_TWO_WEIGHT * (stats.own_two - stats.opp_two)
    )
    return max(-1.0, min(1.0, raw))


def pbrs_reward(
    env_reward: float,
    previous_obs: Observation,
    next_obs: Observation | None,
    gamma: float,
    scale: float,
) -> float:
    if scale == 0.0:
        return float(env_reward)
    phi_prev = board_potential(previous_obs)
    phi_next = 0.0 if next_obs is None else board_potential(next_obs)
    return float(env_reward) + scale * (gamma * phi_next - phi_prev)
