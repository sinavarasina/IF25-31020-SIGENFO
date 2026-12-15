"""Online TD(0) Q-network learner with horizontal symmetry updates."""

from dataclasses import dataclass
from random import Random

from ...game.board import COLS, Observation, legal_actions
from ...game.policies import Policy
from .network import (
    NetworkWeights,
    backward,
    encode_observation,
    flip_observation,
    forward,
    forward_q_values,
    weights_are_finite,
)
from .optimizer import (
    AdamState,
    adam_step,
    average_grads,
    clip_grad_norm,
    smooth_l1_loss_and_grad,
)
from .params import QNetworkParams


@dataclass
class QNetworkState:
    weights: NetworkWeights
    adam: AdamState
    previous_obs: Observation | None = None
    previous_action: int | None = None
    total_loss: float = 0.0
    updates: int = 0


def _copy_observation(observation: Observation) -> Observation:
    return {
        "observation": observation["observation"].copy(),
        "action_mask": observation["action_mask"].copy(),
    }


def choose_q_action(
    weights: NetworkWeights,
    observation: Observation,
    rng: Random,
    epsilon: float,
) -> int:
    legal = legal_actions(observation)
    if epsilon > 0.0 and rng.random() < epsilon:
        return rng.choice(legal)
    q_values = forward_q_values(weights, observation)
    scores = {column: float(q_values[column]) for column in legal}
    best = max(scores.values())
    return rng.choice([column for column, value in scores.items() if value == best])


def select_action(
    state: QNetworkState,
    observation: Observation,
    rng: Random,
    epsilon: float,
) -> int:
    action = choose_q_action(state.weights, observation, rng, epsilon)
    state.previous_obs = _copy_observation(observation)
    state.previous_action = action
    return action


def _transition_grads(
    weights: NetworkWeights,
    observation: Observation,
    action: int,
    reward: float,
    next_obs: Observation | None,
    gamma: float,
) -> tuple[float, NetworkWeights]:
    cache = forward(weights, encode_observation(observation))
    q_pred = float(cache.q_values[action])
    target = reward
    if next_obs is not None:
        next_q = forward_q_values(weights, next_obs)
        target += gamma * max(float(next_q[col]) for col in legal_actions(next_obs))
    loss, d_loss_dq = smooth_l1_loss_and_grad(q_pred, target)
    return loss, backward(weights, cache, action, d_loss_dq)


def update_online(
    state: QNetworkState,
    reward: float,
    next_obs: Observation | None,
    params: QNetworkParams,
) -> None:
    previous_obs = state.previous_obs
    previous_action = state.previous_action
    if previous_obs is None or previous_action is None:
        raise ValueError("Feedback arrived before learner action")
    loss_orig, grads_orig = _transition_grads(
        state.weights, previous_obs, previous_action, reward, next_obs, params.gamma
    )
    flipped_next = flip_observation(next_obs) if next_obs is not None else None
    loss_flip, grads_flip = _transition_grads(
        state.weights,
        flip_observation(previous_obs),
        COLS - 1 - previous_action,
        reward,
        flipped_next,
        params.gamma,
    )
    grads = clip_grad_norm(average_grads(grads_orig, grads_flip), params.grad_clip)
    adam_step(state.weights, state.adam, grads, params.lr)
    if not weights_are_finite(state.weights):
        raise ArithmeticError("Non-finite Q-network weights. Try a smaller lr.")
    state.total_loss += 0.5 * (loss_orig + loss_flip)
    state.updates += 1
    state.previous_obs = None
    state.previous_action = None


def q_network_policy(weights: NetworkWeights, rng: Random) -> Policy:
    return lambda obs: choose_q_action(weights, obs, rng, 0.0)
