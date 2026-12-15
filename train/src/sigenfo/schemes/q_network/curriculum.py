"""Curriculum opponent schedule, historical sparring pool, and opening diversity."""

from random import Random

from ...game.board import Observation, legal_actions
from ...game.policies import Policy, heuristic_policy, random_policy
from ..contract import EpisodeContext
from .learner import QNetworkState
from .network import clone_weights
from .policy import choose_q_action

MAX_POOL_SIZE = 5
OPENING_RANDOM_PLIES = 2


def noisy_heuristic_policy(rng: Random, noise: float) -> Policy:
    base = heuristic_policy(rng)

    def act(observation: Observation) -> int:
        if rng.random() < noise:
            return rng.choice(legal_actions(observation))
        return base(observation)

    return act


def choose_opponent(
    state: QNetworkState,
    ctx: EpisodeContext,
    epsilon: float,
    temperature: float,
) -> Policy:
    progress = (ctx.episode - 1) / max(1, ctx.total_episodes - 1)
    rng = ctx.opponent_rng
    draw = rng.random()
    if progress < 0.20:
        if draw < 0.40:
            return random_policy(rng)
        if draw < 0.80:
            return noisy_heuristic_policy(rng, 0.25)
        return heuristic_policy(rng)
    if progress < 0.65:
        if draw < 0.35:
            return heuristic_policy(rng)
        if draw < 0.65:
            return noisy_heuristic_policy(rng, 0.12)
        if draw < 0.90:
            return lambda obs: choose_q_action(
                state.weights, obs, rng, epsilon, temperature
            )
        return random_policy(rng)
    if draw < 0.40:
        return heuristic_policy(rng)
    if draw < 0.75:
        if state.opponent_pool:
            sparring = rng.choice(state.opponent_pool)
            return lambda obs: choose_q_action(sparring, obs, rng, 0.05, 0.0)
        return noisy_heuristic_policy(rng, 0.10)
    return lambda obs: choose_q_action(state.weights, obs, rng, epsilon, temperature)


def maybe_record_pool_snapshot(
    state: QNetworkState, episode: int, total_episodes: int
) -> None:
    interval = max(100, total_episodes // 12)
    if episode < max(1, int(total_episodes * 0.20)) or episode % interval != 0:
        return
    state.opponent_pool.append(clone_weights(state.weights))
    if len(state.opponent_pool) > MAX_POOL_SIZE:
        del state.opponent_pool[0]


def opening_plies_for(ctx: EpisodeContext, opening_noise: float) -> int:
    if opening_noise > 0.0 and ctx.agent_rng.random() < opening_noise:
        return OPENING_RANDOM_PLIES
    return 0
