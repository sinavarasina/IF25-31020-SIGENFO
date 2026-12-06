"""Linear Function Approximation Q-learning training scheme definition."""

from dataclasses import asdict
from random import Random

from pettingzoo import AECEnv

from ...game.episode import play
from ...game.features import Features
from ...game.policies import PolicyFactory, linear_policy, random_policy
from ..contract import EpisodeContext, EpisodeResult, TrainingScheme
from .learner import LinearQState, select_action, update_weights
from .params import (
    DEFAULT_GRID,
    DEFAULT_PARAMS,
    LinearQParams,
    add_cli_args,
    epsilon_at,
    parse_params,
)
from .storage import SCHEME_NAME, load_policy, save_model


def init_state(_params: LinearQParams, _rng: Random) -> LinearQState:
    return LinearQState()


def train_episode(
    env: AECEnv,
    state: LinearQState,
    params: LinearQParams,
    ctx: EpisodeContext,
) -> EpisodeResult:
    epsilon = epsilon_at(params, ctx.episode, ctx.total_episodes)
    state.abs_error = 0.0
    state.updates = 0
    state.previous = None
    reward, moves = play(
        env,
        ctx.side,
        lambda obs: select_action(state, obs, ctx.agent_rng, epsilon),
        random_policy(ctx.opponent_rng),
        lambda r, obs: update_weights(state, r, obs, params.alpha, params.gamma),
    )
    mean_abs_td = state.abs_error / state.updates if state.updates else 0.0
    return EpisodeResult(
        reward=reward,
        moves=moves,
        metrics={
            "epsilon": epsilon,
            "updates": state.updates,
            "mean_abs_td": mean_abs_td,
        },
    )


def snapshot(state: LinearQState) -> Features:
    return state.weights


def make_policy(weights: Features) -> PolicyFactory:
    return lambda rng: linear_policy(weights, rng)


LINEAR_Q_SCHEME: TrainingScheme[LinearQState, Features, LinearQParams] = TrainingScheme(
    name=SCHEME_NAME,
    description="Linear Function Approximation Q-learning",
    default_params=DEFAULT_PARAMS,
    default_grid=DEFAULT_GRID,
    add_cli_args=add_cli_args,
    parse_params=parse_params,
    serialize_params=asdict,
    init_state=init_state,
    train_episode=train_episode,
    snapshot=snapshot,
    make_policy=make_policy,
    save_model=save_model,
    load_policy=load_policy,
)
