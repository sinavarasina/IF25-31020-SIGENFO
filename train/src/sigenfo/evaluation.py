"""Frozen-policy matches on a repeatable schedule."""

from pathlib import Path
from random import Random

from pettingzoo import AECEnv

from .artifacts import write_json
from .episode import play
from .features import Features
from .policy import HEURISTIC_WEIGHTS, ZERO_WEIGHTS, linear_policy, random_policy

SIDES = ("player_0", "player_1")
OPPONENTS = ("random", "heuristic")


def evaluate(
    env: AECEnv, weights: Features, games_per_side: int, seed: int
) -> list[dict[str, str | int | float]]:
    schedule = Random(seed)
    rows = []
    for opponent in OPPONENTS:
        for side in SIDES:
            counts = {1: 0, 0: 0, -1: 0}
            for _ in range(games_per_side):
                agent_rng = Random(schedule.getrandbits(64))
                opponent_rng = Random(schedule.getrandbits(64))
                rival = (
                    random_policy(opponent_rng)
                    if opponent == "random"
                    else linear_policy(HEURISTIC_WEIGHTS, opponent_rng)
                )
                reward, _ = play(env, side, linear_policy(weights, agent_rng), rival)
                counts[int(reward)] += 1
            rows.append(
                {
                    "opponent": opponent,
                    "side": side,
                    "games": games_per_side,
                    "wins": counts[1],
                    "draws": counts[0],
                    "losses": counts[-1],
                    "win_rate": counts[1] / games_per_side,
                    "draw_rate": counts[0] / games_per_side,
                    "loss_rate": counts[-1] / games_per_side,
                }
            )
    return rows


def score_half_points(rows: list[dict[str, str | int | float]]) -> int:
    return sum(2 * int(row["wins"]) + int(row["draws"]) for row in rows)


def evaluate_run(
    env: AECEnv, weights: Features, games: int, seed: int, output: Path
) -> None:
    models = {
        "untrained": ZERO_WEIGHTS,
        "trained": weights,
        "heuristic": HEURISTIC_WEIGHTS,
    }
    report = {name: evaluate(env, w, games, seed) for name, w in models.items()}
    write_json(output, {"seed": seed, "games_per_side": games, "models": report})
