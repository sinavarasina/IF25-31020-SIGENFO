"""Episodic Q(lambda) learner state and update without replay or target nets."""

from dataclasses import dataclass, field
from random import Random

import numpy as np

from ...game.board import Observation
from .features import FloatArray, legal_action_matrix
from .network import (
    ModelWeights,
    backward_batch,
    forward_batch,
    score_legal_actions,
    weights_are_finite,
)
from .optimizer import AdamState, adamw_step, clip_grad_norm, smooth_l1_batch
from .params import QNetworkParams
from .policy import pick_action_index


@dataclass(frozen=True)
class Transition:
    features: FloatArray
    reward: float
    next_value: float
    done: bool


@dataclass
class QNetworkState:
    model: ModelWeights
    adam: AdamState
    opponent_pool: list[ModelWeights] = field(default_factory=list)
    episode_trace: list[Transition] = field(default_factory=list)
    previous_obs: Observation | None = None
    previous_features: FloatArray | None = None
    total_loss: float = 0.0
    updates: int = 0


def _copy_observation(observation: Observation) -> Observation:
    return {
        "observation": observation["observation"].copy(),
        "action_mask": observation["action_mask"].copy(),
    }


def select_action(
    state: QNetworkState,
    observation: Observation,
    rng: Random,
    epsilon: float,
    temperature: float,
) -> int:
    actions, matrix = legal_action_matrix(observation)
    scores = forward_batch(
        state.model.layers, matrix, state.model.output_activation
    ).outputs.reshape(-1)
    idx = pick_action_index(scores, rng, epsilon, temperature)
    state.previous_obs = _copy_observation(observation)
    state.previous_features = matrix[idx].copy()
    return actions[idx]


def record_transition(
    state: QNetworkState,
    reward: float,
    next_obs: Observation | None,
) -> None:
    if state.previous_features is None:
        raise ValueError("Feedback arrived before learner action")
    if next_obs is None:
        next_value, done = 0.0, True
    else:
        _, next_scores = score_legal_actions(state.model, next_obs)
        next_value, done = float(np.max(next_scores)), False
    state.episode_trace.append(
        Transition(state.previous_features, reward, next_value, done)
    )
    state.previous_obs = None
    state.previous_features = None


def compute_lambda_targets(
    trace: list[Transition], gamma: float, td_lambda: float
) -> FloatArray:
    count = len(trace)
    targets = np.empty(count, dtype=np.float64)
    next_return = 0.0
    for index in range(count - 1, -1, -1):
        step = trace[index]
        if step.done:
            target = step.reward
        else:
            mixed = (1.0 - td_lambda) * step.next_value + td_lambda * next_return
            target = step.reward + gamma * mixed
        targets[index] = target
        next_return = target
    return targets


def apply_episode_update(
    state: QNetworkState, params: QNetworkParams, lr: float
) -> float:
    trace = state.episode_trace
    if not trace:
        return 0.0
    features = np.stack([step.features for step in trace], axis=0)
    targets = compute_lambda_targets(trace, params.gamma, params.td_lambda).reshape(
        -1, 1
    )
    cache = forward_batch(state.model.layers, features, state.model.output_activation)
    loss, d_loss = smooth_l1_batch(cache.outputs, targets)
    grads = backward_batch(
        state.model.layers, cache, d_loss, state.model.output_activation
    )
    clipped = clip_grad_norm(grads, params.grad_clip)
    adamw_step(state.model.layers, state.adam, clipped, lr, params.weight_decay)
    if not weights_are_finite(state.model.layers):
        raise ArithmeticError("Non-finite Q-network weights. Try a smaller lr.")
    state.total_loss += loss
    state.updates += len(trace)
    state.episode_trace.clear()
    return loss
