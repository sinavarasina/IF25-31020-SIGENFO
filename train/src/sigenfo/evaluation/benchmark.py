"""Repeatable frozen-policy evaluation against baseline opponents."""

from pathlib import Path
from random import Random

from pettingzoo import AECEnv

from ..common.io import write_json
from ..game.environment import SIDES
from ..game.episode import play
from ..game.policies import PolicyFactory, heuristic_policy, random_policy

OPPONENTS: dict[str, PolicyFactory] = {
    "random": random_policy,
    "heuristic": heuristic_policy,
}


def max_half_points(games_per_side: int) -> int:
    return 2 * len(OPPONENTS) * len(SIDES) * games_per_side


def score_half_points(rows: list[dict[str, str | int | float]]) -> int:
    return sum(2 * int(row["wins"]) + int(row["draws"]) for row in rows)


def evaluate_policy(
    env: AECEnv,
    policy_factory: PolicyFactory,
    games_per_side: int,
    seed: int,
) -> list[dict[str, str | int | float]]:
    schedule = Random(seed)
    rows: list[dict[str, str | int | float]] = []
    for opponent_name, opponent_factory in OPPONENTS.items():
        for side in SIDES:
            counts = {1: 0, 0: 0, -1: 0}
            for _ in range(games_per_side):
                agent_rng = Random(schedule.getrandbits(64))
                opponent_rng = Random(schedule.getrandbits(64))
                reward, _ = play(
                    env,
                    side,
                    policy_factory(agent_rng),
                    opponent_factory(opponent_rng),
                )
                counts[int(reward)] += 1
            rows.append(
                {
                    "opponent": opponent_name,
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


def write_evaluation_report(
    env: AECEnv,
    trained: PolicyFactory,
    untrained: PolicyFactory,
    games_per_side: int,
    seed: int,
    output: Path,
    *,
    scheme: str | None = None,
) -> dict[str, list[dict[str, str | int | float]]]:
    models: dict[str, PolicyFactory] = {
        "untrained": untrained,
        "trained": trained,
        "heuristic": heuristic_policy,
    }
    report = {
        name: evaluate_policy(env, factory, games_per_side, seed)
        for name, factory in models.items()
    }
    payload: dict[str, object] = {
        "seed": seed,
        "games_per_side": games_per_side,
        "models": report,
    }
    if scheme is not None:
        payload["scheme"] = scheme
    write_json(output, payload)
    return report
