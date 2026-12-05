"""Semi-gradient Q-learning on transitions between learner turns."""

from dataclasses import dataclass
from math import isfinite
from random import Random

from .board import Observation
from .features import Features
from .policy import ZERO_WEIGHTS, candidates, choose, score


@dataclass
class Learner:
    weights: Features = ZERO_WEIGHTS
    previous: Features | None = None
    abs_error: float = 0.0
    updates: int = 0


def select(state: Learner, obs: Observation, rng: Random, epsilon: float) -> int:
    options = candidates(obs)
    action = choose(state.weights, options, rng, epsilon)
    state.previous = options[action]
    return action


def update(
    state: Learner, reward: float, obs: Observation | None, alpha: float, gamma: float
) -> None:
    previous = state.previous
    if previous is None:
        raise ValueError("Feedback arrived before learner action")
    target = reward
    if obs is not None:
        target += gamma * max(score(state.weights, x) for x in candidates(obs).values())
    delta = target - score(state.weights, previous)
    state.weights = tuple(
        w + alpha * delta * x for w, x in zip(state.weights, previous, strict=True)
    )
    if not all(isfinite(w) for w in state.weights):
        raise ArithmeticError("Non-finite Q-learning weights. Try a smaller alpha.")
    state.abs_error += abs(delta)
    state.updates += 1
    state.previous = None
