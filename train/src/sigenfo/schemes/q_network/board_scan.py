"""Single-pass Connect Four 4-cell window scanner for Q-network features and PBRS."""

from dataclasses import dataclass

from ...game.board import COLS, WINDOWS, Board, landing_cell


@dataclass(frozen=True)
class WindowStats:
    own_threats: frozenset[int]
    opp_threats: frozenset[int]
    own_three: int
    own_two: int
    opp_three: int
    opp_two: int
    own_playable_two: int
    opp_playable_two: int
    own_parity_threats: int
    opp_parity_threats: int


def playable_cells(board: Board) -> frozenset[int]:
    return frozenset(landing_cell(board, col) for col in range(COLS) if board[col] == 0)


def scan_windows(
    board: Board, playable: frozenset[int], own_fav_parity: int
) -> WindowStats:
    own_threats: set[int] = set()
    opp_threats: set[int] = set()
    own_3 = own_2 = opp_3 = opp_2 = 0
    own_p2 = opp_p2 = own_par = opp_par = 0
    for window in WINDOWS:
        own = opp = 0
        e0 = e1 = -1
        for idx in window:
            cell = board[idx]
            if cell == 1:
                own += 1
            elif cell == -1:
                opp += 1
            elif e0 == -1:
                e0 = idx
            else:
                e1 = idx
        if opp == 0:
            if own == 3:
                own_3 += 1
                own_threats.add(e0)
                if (e0 // COLS) % 2 == own_fav_parity:
                    own_par += 1
            elif own == 2:
                own_2 += 1
                if e0 in playable and e1 in playable:
                    own_p2 += 1
        elif own == 0:
            if opp == 3:
                opp_3 += 1
                opp_threats.add(e0)
                if (e0 // COLS) % 2 != own_fav_parity:
                    opp_par += 1
            elif opp == 2:
                opp_2 += 1
                if e0 in playable and e1 in playable:
                    opp_p2 += 1
    return WindowStats(
        own_threats=frozenset(own_threats),
        opp_threats=frozenset(opp_threats),
        own_three=own_3,
        own_two=own_2,
        opp_three=opp_3,
        opp_two=opp_2,
        own_playable_two=own_p2,
        opp_playable_two=opp_p2,
        own_parity_threats=own_par,
        opp_parity_threats=opp_par,
    )
