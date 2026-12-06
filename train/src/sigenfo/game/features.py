"""Versioned board features from the current mover's perspective."""

from .board import COLS, WINDOWS, WINDOWS_AT, Board, landing_cell

type Features = tuple[float, ...]
FEATURE_VERSION = 1
FEATURE_NAMES = ("win", "reply_wins", "open_two", "open_three", "center")


def features(board: Board, action: int) -> Features:
    cell = landing_cell(board, action)
    after = board[:cell] + (1,) + board[cell + 1 :]
    win = any(all(after[i] == 1 for i in window) for window in WINDOWS_AT[cell])
    threats = 0
    if not win:
        for col in range(COLS):
            if after[col] != 0:
                continue
            reply = landing_cell(after, col)
            threats += any(
                all(i == reply or after[i] == -1 for i in window)
                for window in WINDOWS_AT[reply]
            )
    pairs = triples = 0
    for a, b, c, d in WINDOWS:
        cells = (after[a], after[b], after[c], after[d])
        if -1 not in cells:
            count = sum(cells)
            pairs += count == 2
            triples += count == 3
    return (
        float(win),
        threats / COLS,
        pairs / len(WINDOWS),
        triples / len(WINDOWS),
        1 - abs(action - 3) / 3,
    )
