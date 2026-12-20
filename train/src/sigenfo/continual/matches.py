"""Head-to-head and trap-prefix match evaluation helpers."""

from collections.abc import Sequence
from random import Random

from pettingzoo import AECEnv

from ..game.environment import SIDES
from ..game.episode import play
from ..game.policies import PolicyFactory
from .prefix_play import play_from_prefix
from .trap_bank import TrapEntry


def head_to_head(
    env: AECEnv,
    challenger: PolicyFactory,
    champion: PolicyFactory,
    games_per_side: int,
    seed: int,
) -> float:
    schedule = Random(seed)
    total = 0.0
    games = 0
    for side in SIDES:
        for _ in range(games_per_side):
            r_c = Random(schedule.getrandbits(64))
            r_o = Random(schedule.getrandbits(64))
            reward, _ = play(env, side, challenger(r_c), champion(r_o))
            total += 1.0 if reward > 0 else (0.5 if reward == 0 else 0.0)
            games += 1
    return total / max(1, games)


def evaluate_traps(
    env: AECEnv,
    policy_factory: PolicyFactory,
    traps: Sequence[TrapEntry],
    opponent_factory: PolicyFactory,
    seed: int,
) -> float:
    if not traps:
        return 1.0
    schedule = Random(seed)
    total = 0.0
    for trap in traps:
        r_a = Random(schedule.getrandbits(64))
        r_o = Random(schedule.getrandbits(64))
        reward = play_from_prefix(
            env,
            trap.ai_side,
            trap.moves,
            policy_factory(r_a),
            opponent_factory(r_o),
        )
        total += 1.0 if reward > 0 else (0.5 if reward == 0 else 0.0)
    return total / len(traps)


def refresh_solved_streaks(
    env: AECEnv,
    policy_factory: PolicyFactory,
    traps: Sequence[TrapEntry],
    opponent_factory: PolicyFactory,
    seed: int,
) -> list[TrapEntry]:
    schedule = Random(seed)
    updated: list[TrapEntry] = []
    for trap in traps:
        r_a = Random(schedule.getrandbits(64))
        r_o = Random(schedule.getrandbits(64))
        reward = play_from_prefix(
            env,
            trap.ai_side,
            trap.moves,
            policy_factory(r_a),
            opponent_factory(r_o),
        )
        updated.append(
            TrapEntry(
                key=trap.key,
                moves=trap.moves,
                ai_side=trap.ai_side,
                seen=trap.seen,
                solved_streak=trap.solved_streak + 1 if reward > 0 else 0,
            )
        )
    return updated
