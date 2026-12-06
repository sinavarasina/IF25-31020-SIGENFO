"""Policy contracts and shared baseline policies over legal actions."""

from collections.abc import Callable
from random import Random

from .board import Observation, legal_actions, relative_board
from .features import Features, features

type Policy = Callable[[Observation], int]
type PolicyFactory = Callable[[Random], Policy]

HEURISTIC_WEIGHTS: Features = (10.0, -8.0, 0.5, 2.0, 0.2)


def score(weights: Features, values: Features) -> float:
    return sum(w * x for w, x in zip(weights, values, strict=True))


def candidates(observation: Observation) -> dict[int, Features]:
    board = relative_board(observation)
    return {action: features(board, action) for action in legal_actions(observation)}


def choose(
    weights: Features, options: dict[int, Features], rng: Random, epsilon: float
) -> int:
    if epsilon > 0 and rng.random() < epsilon:
        return rng.choice(tuple(options))
    scores = {action: score(weights, values) for action, values in options.items()}
    best = max(scores.values())
    return rng.choice([action for action, value in scores.items() if value == best])


def linear_policy(weights: Features, rng: Random) -> Policy:
    return lambda obs: choose(weights, candidates(obs), rng, 0.0)


def heuristic_policy(rng: Random) -> Policy:
    return linear_policy(HEURISTIC_WEIGHTS, rng)


def random_policy(rng: Random) -> Policy:
    return lambda obs: rng.choice(legal_actions(obs))
