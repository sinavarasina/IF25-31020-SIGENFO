"""Run one episode through the public PettingZoo AEC API."""

from collections.abc import Callable
from typing import cast

from pettingzoo import AECEnv

from .board import Observation
from .policies import Policy

type Feedback = Callable[[float, Observation | None], None]


def play(
    env: AECEnv,
    side: str,
    learner: Policy,
    opponent: Policy,
    feedback: Feedback | None = None,
    *,
    on_finish: Callable[[Observation], None] | None = None,
) -> tuple[float, int]:
    env.reset()
    moved = False
    result = None
    turns = 0
    for actor in env.agent_iter():
        raw, reward, terminated, truncated, _ = env.last()
        done = terminated or truncated
        obs = None if done else cast(Observation, raw)
        if actor == side:
            if moved and feedback is not None:
                feedback(float(reward), obs)
            if done:
                result = float(reward)
                if on_finish is not None:
                    on_finish(cast(Observation, raw))
        if obs is None:
            env.step(None)
        else:
            env.step(learner(obs) if actor == side else opponent(obs))
            moved |= actor == side
            turns += 1
    if result not in (-1, 0, 1):
        raise ValueError(f"Unexpected terminal reward: {result}")
    return float(result), turns
