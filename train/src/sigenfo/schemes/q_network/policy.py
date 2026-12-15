"""Greedy, epsilon-greedy, and Boltzmann action selection for Q-network."""

from random import Random

import numpy as np

from ...game.board import Observation
from ...game.policies import Policy
from .features import FloatArray
from .network import NetworkWeights, score_legal_actions


def pick_action_index(
    scores: FloatArray, rng: Random, epsilon: float, temperature: float
) -> int:
    count = int(scores.shape[0])
    if epsilon > 0.0 and rng.random() < epsilon:
        return rng.randrange(count)
    if temperature > 0.0:
        shifted = (scores - float(np.max(scores))) / temperature
        weights = np.exp(np.clip(shifted, -50.0, 0.0))
        probs = weights / float(np.sum(weights))
        draw = rng.random()
        cumulative = 0.0
        for index, prob in enumerate(probs):
            cumulative += float(prob)
            if draw <= cumulative:
                return index
        return count - 1
    best = float(np.max(scores))
    tied = [index for index, value in enumerate(scores) if float(value) == best]
    return rng.choice(tied)


def choose_q_action(
    weights: NetworkWeights,
    observation: Observation,
    rng: Random,
    epsilon: float,
    temperature: float = 0.0,
) -> int:
    actions, scores = score_legal_actions(weights, observation)
    return actions[pick_action_index(scores, rng, epsilon, temperature)]


def q_network_policy(weights: NetworkWeights, rng: Random) -> Policy:
    return lambda obs: choose_q_action(weights, obs, rng, 0.0, 0.0)
