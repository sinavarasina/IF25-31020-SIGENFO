"""Shallow vanilla Q-network training scheme with episodic Q(lambda) and PBRS."""

from dataclasses import asdict
from random import Random

from pettingzoo import AECEnv

from ...game.board import Observation, legal_actions
from ...game.episode import play
from ...game.policies import PolicyFactory
from ..contract import EpisodeContext, EpisodeResult, TrainingScheme
from .curriculum import choose_opponent, maybe_record_pool_snapshot, opening_plies_for
from .learner import (
    QNetworkState,
    apply_episode_update,
    record_transition,
    select_action,
)
from .network import NetworkWeights, clone_weights, init_weights
from .optimizer import init_adam
from .params import (
    DEFAULT_GRID,
    DEFAULT_PARAMS,
    QNetworkParams,
    add_cli_args,
    parse_params,
)
from .policy import q_network_policy
from .schedules import cosine_lr_at, epsilon_at, temperature_at
from .shaping import pbrs_reward
from .storage import SCHEME_NAME, load_policy, save_model


def init_state(params: QNetworkParams, rng: Random) -> QNetworkState:
    weights = init_weights(params.hidden_layers, params.hidden_dim, rng)
    return QNetworkState(weights=weights, adam=init_adam(weights))


def train_episode(
    env: AECEnv,
    state: QNetworkState,
    params: QNetworkParams,
    ctx: EpisodeContext,
) -> EpisodeResult:
    epsilon = epsilon_at(params, ctx.episode, ctx.total_episodes)
    lr = cosine_lr_at(params, ctx.episode, ctx.total_episodes)
    temperature = temperature_at(params, ctx.episode, ctx.total_episodes)
    opening_plies = opening_plies_for(ctx, params.opening_noise)
    base_opponent = choose_opponent(state, ctx, epsilon, temperature)
    ply = 0

    state.total_loss = 0.0
    state.updates = 0
    state.previous_obs = None
    state.previous_features = None
    state.episode_trace.clear()

    def learner_act(obs: Observation) -> int:
        nonlocal ply
        eff_eps = 1.0 if ply < opening_plies else epsilon
        ply += 1
        return select_action(state, obs, ctx.agent_rng, eff_eps, temperature)

    def opponent_act(obs: Observation) -> int:
        nonlocal ply
        if ply < opening_plies:
            ply += 1
            return ctx.opponent_rng.choice(legal_actions(obs))
        ply += 1
        return base_opponent(obs)

    def on_feedback(reward: float, next_obs: Observation | None) -> None:
        effective = reward
        if params.shaping_scale > 0.0 and state.previous_obs is not None:
            effective = pbrs_reward(
                reward, state.previous_obs, next_obs, params.gamma, params.shaping_scale
            )
        record_transition(state, effective, next_obs)

    reward, moves = play(env, ctx.side, learner_act, opponent_act, on_feedback)
    loss = apply_episode_update(state, params, lr)
    maybe_record_pool_snapshot(state, ctx.episode, ctx.total_episodes)
    return EpisodeResult(
        reward=reward,
        moves=moves,
        metrics={
            "epsilon": epsilon,
            "lr": lr,
            "updates": state.updates,
            "mean_loss": loss,
        },
    )


def snapshot(state: QNetworkState) -> NetworkWeights:
    return clone_weights(state.weights)


def make_policy(weights: NetworkWeights) -> PolicyFactory:
    return lambda rng: q_network_policy(weights, rng)


Q_NETWORK_SCHEME: TrainingScheme[QNetworkState, NetworkWeights, QNetworkParams] = (
    TrainingScheme(
        name=SCHEME_NAME,
        description="Shallow Vanilla Q-Network with Episodic Q(lambda)",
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
