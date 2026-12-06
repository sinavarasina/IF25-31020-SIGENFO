"""Pure board representation and geometry for Connect Four."""

from typing import TypedDict

from numpy import dtype, int8, ndarray

type Board = tuple[int, ...]


class Observation(TypedDict):
    observation: ndarray[tuple[int, ...], dtype[int8]]
    action_mask: ndarray[tuple[int, ...], dtype[int8]]


ROWS, COLS = 6, 7
WINDOWS = tuple(
    tuple((row + k * dr) * COLS + col + k * dc for k in range(4))
    for row in range(ROWS)
    for col in range(COLS)
    for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1))
    if 0 <= row + 3 * dr < ROWS and 0 <= col + 3 * dc < COLS
)
WINDOWS_AT = tuple(
    tuple(window for window in WINDOWS if i in window) for i in range(ROWS * COLS)
)


def relative_board(observation: Observation) -> Board:
    planes = observation["observation"]
    return tuple(int(cell) for cell in (planes[..., 0] - planes[..., 1]).flat)


def legal_actions(observation: Observation) -> tuple[int, ...]:
    return tuple(i for i, allowed in enumerate(observation["action_mask"]) if allowed)


def landing_cell(board: Board, column: int) -> int:
    return next(i for i in range(column + 35, column - 1, -COLS) if board[i] == 0)
