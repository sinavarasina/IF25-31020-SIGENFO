"""Classical shallow alpha-beta opponent for harder quality-gate evaluation."""

from math import inf
from random import Random

from ..game.board import (
    COLS,
    WINDOWS_AT,
    Board,
    Observation,
    landing_cell,
    legal_actions,
    relative_board,
)
from ..game.features import features
from ..game.policies import HEURISTIC_WEIGHTS, Policy, PolicyFactory, score

WIN_SCORE = 10_000.0


def _drop(board: Board, col: int) -> tuple[Board, bool]:
    cell = landing_cell(board, col)
    after = board[:cell] + (1,) + board[cell + 1 :]
    won = any(all(after[i] == 1 for i in window) for window in WINDOWS_AT[cell])
    return after, won


def _flip(board: Board) -> Board:
    return tuple(-cell for cell in board)


def _negamax(board: Board, depth: int, alpha: float, beta: float) -> float:
    cols = [c for c in range(COLS) if board[c] == 0]
    if not cols:
        return 0.0
    for col in cols:
        _, won = _drop(board, col)
        if won:
            return WIN_SCORE + depth
    if depth <= 1:
        return max(score(HEURISTIC_WEIGHTS, features(board, col)) for col in cols)
    best = -inf
    for col in cols:
        after, _ = _drop(board, col)
        val = -_negamax(_flip(after), depth - 1, -beta, -alpha)
        if val > best:
            best = val
        if val > alpha:
            alpha = val
        if alpha >= beta:
            break
    return best


def alpha_beta_policy(depth: int = 2) -> PolicyFactory:
    if depth < 1:
        raise ValueError("Alpha-beta depth must be >= 1")

    def factory(rng: Random) -> Policy:
        def act(obs: Observation) -> int:
            board = relative_board(obs)
            cols = legal_actions(obs)
            best_score = -inf
            best_cols: list[int] = []
            for col in cols:
                after, won = _drop(board, col)
                if won:
                    return col
                val = (
                    score(HEURISTIC_WEIGHTS, features(board, col))
                    if depth == 1
                    else -_negamax(_flip(after), depth - 1, -inf, inf)
                )
                if val > best_score + 1e-9:
                    best_score = val
                    best_cols = [col]
                elif abs(val - best_score) <= 1e-9:
                    best_cols.append(col)
            return rng.choice(best_cols)

        return act

    return factory
