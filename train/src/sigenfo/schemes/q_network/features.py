"""Strictly 1-ply afterstate tactical and positional features for Q-network."""

import numpy as np
from numpy import dtype, float64, ndarray

from ...game.board import (
    COLS,
    ROWS,
    WINDOWS,
    WINDOWS_AT,
    Board,
    Observation,
    landing_cell,
    legal_actions,
    relative_board,
)
from .board_scan import playable_cells, scan_windows

type FloatArray = ndarray[tuple[int, ...], dtype[float64]]

FEATURE_MODE_TACTICAL = "tactical-v1"
FEATURE_MODE_RAW = "raw-board"
TACTICAL_FEATURE_NAMES = (
    "win",
    "blocked_opp_win",
    "opp_reply_wins",
    "opp_has_reply_win",
    "gave_above_win",
    "own_immediate_wins",
    "own_double_threat",
    "own_playable_open_two",
    "opp_playable_open_two",
    "own_open_three",
    "own_open_two",
    "opp_open_three",
    "opp_open_two",
    "blocked_opp_two",
    "own_parity_threats",
    "opp_parity_threats",
    "stacked_own_threat",
    "center_control",
    "row_height",
    "piece_progress",
    "is_first_player",
)
TACTICAL_FEATURE_DIM = len(TACTICAL_FEATURE_NAMES)
_WINDOW_COUNT = float(len(WINDOWS))


def action_features(board: Board, action: int) -> tuple[float, ...]:
    cell = landing_cell(board, action)
    row = cell // COLS
    total_pieces = sum(1 for value in board if value != 0)
    is_first = total_pieces % 2 == 0
    own_fav_parity = 1 if is_first else 0
    blocked_opp_win = any(
        all(i == cell or board[i] == -1 for i in window) for window in WINDOWS_AT[cell]
    )
    blocked_opp_two = sum(
        1
        for window in WINDOWS_AT[cell]
        if sum(board[i] == -1 for i in window) == 2
        and all(board[i] != 1 for i in window)
    )
    after = board[:cell] + (1,) + board[cell + 1 :]
    win = any(all(after[i] == 1 for i in window) for window in WINDOWS_AT[cell])
    playable = playable_cells(after)
    stats = scan_windows(after, playable, own_fav_parity)
    opp_reply = 0 if win else sum(1 for p in playable if p in stats.opp_threats)
    own_imm = sum(1 for p in playable if p in stats.own_threats)
    gave_above = (not win) and row > 0 and (cell - COLS) in stats.opp_threats
    stacked = any((idx - COLS) in stats.own_threats for idx in stats.own_threats)
    return (
        float(win),
        float(blocked_opp_win),
        opp_reply / COLS,
        float(opp_reply > 0),
        float(gave_above),
        own_imm / COLS,
        float(own_imm >= 2 and opp_reply == 0),
        min(1.0, stats.own_playable_two / 12.0),
        0.0 if win else min(1.0, stats.opp_playable_two / 12.0),
        stats.own_three / _WINDOW_COUNT,
        stats.own_two / _WINDOW_COUNT,
        0.0 if win else stats.opp_three / _WINDOW_COUNT,
        0.0 if win else stats.opp_two / _WINDOW_COUNT,
        min(1.0, blocked_opp_two / 6.0),
        min(1.0, stats.own_parity_threats / 12.0),
        0.0 if win else min(1.0, stats.opp_parity_threats / 12.0),
        float(stacked),
        1.0 - abs(action - 3) / 3.0,
        (ROWS - 1 - row) / (ROWS - 1),
        (total_pieces + 1) / (ROWS * COLS),
        float(is_first),
    )


def legal_action_matrix(observation: Observation) -> tuple[tuple[int, ...], FloatArray]:
    board = relative_board(observation)
    actions = legal_actions(observation)
    rows = [action_features(board, action) for action in actions]
    return actions, np.asarray(rows, dtype=np.float64)
