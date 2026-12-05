`"""Play a single human-versus-model game in the terminal."""

import os
import sys
from random import Random

from pettingzoo import AECEnv

from .board import COLS, ROWS, Observation, legal_actions, relative_board
from .episode import play
from .features import Features
from .policy import linear_policy


def show_board(obs: Observation) -> None:
    symbols = {1: "X", -1: "O", 0: "."}
    board = relative_board(obs)
    print()
    print(" ".join(map(str, range(COLS))))
    for row in range(ROWS):
        print(" ".join(symbols[cell] for cell in board[row * COLS : (row + 1) * COLS]))
    print()


def clear_screen() -> None:
    if sys.stdout.isatty() and os.environ.get("TERM") != "dumb":
        print("\x1b[2J\x1b[H", end="")


def human_move(obs: Observation) -> int:
    legal = tuple(map(str, legal_actions(obs)))
    while True:
        value = input(f"Pilih kolom ({', '.join(legal)}) atau q untuk keluar: ")
        value = value.strip().lower()
        if value == "q":
            raise EOFError
        if value in legal:
            return int(value)
        print("Kolom tidak tersedia. Pilih salah satu kolom yang tercantum.")


def play_terminal(env: AECEnv, weights: Features, side: str, seed: int | None) -> None:
    human = "player_0" if side == "first" else "player_1"
    model = linear_policy(weights, Random(seed))
    first = "kamu" if side == "first" else "model"
    model_column: int | None = None

    def model_move(obs: Observation) -> int:
        nonlocal model_column
        model_column = model(obs)
        return model_column

    def show_screen(obs: Observation) -> None:
        clear_screen()
        print(f"Kamu X, model O. Pemain pertama adalah {first}.")
        if model_column is not None:
            print(f"Model memilih kolom {model_column}.")
        show_board(obs)

    def prompt_move(obs: Observation) -> int:
        show_screen(obs)
        return human_move(obs)

    try:
        result, _ = play(env, human, prompt_move, model_move, on_finish=show_screen)
    except EOFError, KeyboardInterrupt:
        print("\nPertandingan dihentikan.")
        return
    print(
        {1.0: "Kamu menang.", 0.0: "Pertandingan seri.", -1.0: "Model menang."}[result]
    )
