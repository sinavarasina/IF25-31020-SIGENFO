"""Vanilla Q-network (shallow MLP) training scheme definition."""

from dataclasses import asdict
from random import Random

from pettingzoo import AECEnv

from ...game.board import Observation
from ...game.episode import play
from ...game.policies import Policy, PolicyFactory, heuristic_policy, random_policy
from ..contract import EpisodeContext, EpisodeResult, TrainingScheme
from .learner import (
    QNetworkState,
    choose_q_action,
    q_network_policy,
    select_action,
    update_online,
)
from .network import NetworkWeights, clone_weights, init_weights
from .optimizer import init_adam
from .params import (
    DEFAULT_GRID,
    DEFAULT_PARAMS,
    QNetworkParams,
    add_cli_args,
    epsilon_at,
    parse_params,
)
from .shaping import compute_shaped_reward
from .storage import SCHEME_NAME, load_policy, save_model


def init_state(params: QNetworkParams, rng: Random) -> QNetworkState:
    weights = init_weights(params.hidden_layers, params.hidden_dim, rng)
    return QNetworkState(weights=weights, adam=init_adam(weights))


def _opponent_policy(
    state: QNetworkState,
    ctx: EpisodeContext,
    epsilon: float,
) -> Policy:
    mode = ctx.episode % 4
    if mode in (0, 1):
        return heuristic_policy(ctx.opponent_rng)
    if mode == 2:
        return lambda obs: choose_q_action(
            state.weights, obs, ctx.opponent_rng, epsilon
        )
    return random_policy(ctx.opponent_rng)


def train_episode(
    env: AECEnv,
    state: QNetworkState,
    params: QNetworkParams,
    ctx: EpisodeContext,
) -> EpisodeResult:
    epsilon = epsilon_at(params, ctx.episode, ctx.total_episodes)
    state.total_loss = 0.0
    state.updates = 0
    state.previous_obs = None
    state.previous_action = None

    def on_feedback(reward: float, next_obs: Observation | None) -> None:
        effective_reward = reward
        if (
            params.use_shaping
            and state.previous_obs is not None
            and state.previous_action is not None
        ):
            effective_reward = compute_shaped_reward(
                reward, state.previous_obs, state.previous_action, next_obs
            )
        update_online(state, effective_reward, next_obs, params)

    reward, moves = play(
        env,
        ctx.side,
        lambda obs: select_action(state, obs, ctx.agent_rng, epsilon),
        _opponent_policy(state, ctx, epsilon),
        on_feedback,
    )
    mean_loss = state.total_loss / state.updates if state.updates else 0.0
    return EpisodeResult(
        reward=reward,
        moves=moves,
        metrics={
            "epsilon": epsilon,
            "updates": state.updates,
            "mean_loss": mean_loss,
        },
    )


def snapshot(state: QNetworkState) -> NetworkWeights:
    return clone_weights(state.weights)


def make_policy(weights: NetworkWeights) -> PolicyFactory:
    return lambda rng: q_network_policy(weights, rng)


Q_NETWORK_SCHEME: TrainingScheme[QNetworkState, NetworkWeights, QNetworkParams] = (
    TrainingScheme(
        name=SCHEME_NAME,
        description="Vanilla Q-Network (Shallow MLP) with Online TD(0)",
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
)
