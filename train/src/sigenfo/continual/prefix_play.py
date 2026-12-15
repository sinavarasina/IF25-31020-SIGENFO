"""Prefix-seeded PettingZoo episode runner and rehearsal opponent selector."""

from collections.abc import Sequence
from dataclasses import dataclass
from random import Random
from typing import cast

from pettingzoo import AECEnv

from ..game.board import Observation
from ..game.episode import Feedback
from ..game.policies import Policy, PolicyFactory, heuristic_policy


@dataclass(frozen=True)
class FineTuneConfig:
    episodes: int = 240
    seeds: tuple[int, ...] = (101, 202, 303)
    trap_ratio: float = 0.25
    lr_scale: float = 0.15
    anchor_lambda: float = 0.02


def play_from_prefix(
    env: AECEnv,
    side: str,
    prefix: tuple[int, ...],
    learner: Policy,
    opponent: Policy,
    feedback: Feedback | None = None,
) -> float:
    env.reset()
    ply = 0
    moved = False
    result = 0.0
    for actor in env.agent_iter():
        raw, reward, terminated, truncated, _ = env.last()
        done = terminated or truncated
        obs = None if done else cast(Observation, raw)
        if actor == side:
            if moved and feedback is not None:
                feedback(float(reward), obs)
            if done:
                result = float(reward)
        if obs is None:
            env.step(None)
        elif ply < len(prefix):
            env.step(prefix[ply])
            ply += 1
        else:
            env.step(learner(obs) if actor == side else opponent(obs))
            moved |= actor == side
            ply += 1
    return result


def pick_opponent(
    self_policy: PolicyFactory,
    hof: Sequence[PolicyFactory],
    rng: Random,
) -> PolicyFactory:
    roll = rng.random()
    if hof and roll < 0.35:
        return rng.choice(hof)
    if roll < 0.70:
        return self_policy
    return heuristic_policy
