"""Semi-gradient Q-learning state and TD update."""

from dataclasses import dataclass
from math import isfinite
from random import Random

from ...game.board import Observation
from ...game.features import Features
from ...game.policies import candidates, choose, score
from .params import ZERO_WEIGHTS


@dataclass
class LinearQState:
    weights: Features = ZERO_WEIGHTS
    previous: Features | None = None
    abs_error: float = 0.0
    updates: int = 0


def select_action(
    state: LinearQState, obs: Observation, rng: Random, epsilon: float
) -> int:
    options = candidates(obs)
    action = choose(state.weights, options, rng, epsilon)
    state.previous = options[action]
    return action


def update_weights(
    state: LinearQState,
    reward: float,
    obs: Observation | None,
    alpha: float,
    gamma: float,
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
