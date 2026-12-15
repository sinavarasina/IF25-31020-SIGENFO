"""Conservative mixed-rehearsal fine-tuning with anchor L2-SP regularization."""

from collections.abc import Sequence
from random import Random

from pettingzoo import AECEnv

from ..game.board import Observation
from ..game.environment import SIDES
from ..game.policies import PolicyFactory
from ..schemes.q_network.learner import (
    QNetworkState,
    apply_episode_update,
    record_transition,
)
from ..schemes.q_network.learner import (
    select_action as qn_select,
)
from ..schemes.q_network.network import NetworkWeights, clone_weights
from ..schemes.q_network.optimizer import init_adam
from ..schemes.q_network.params import DEFAULT_PARAMS as QN_DEFAULTS
from ..schemes.q_network.policy import q_network_policy
from ..schemes.q_network.shaping import pbrs_reward
from .finetune_linear import finetune_linear_q
from .prefix_play import FineTuneConfig, pick_opponent, play_from_prefix
from .trap_bank import TrapEntry

__all__ = [
    "FineTuneConfig",
    "finetune_linear_q",
    "finetune_q_network",
    "play_from_prefix",
]


def finetune_q_network(
    env: AECEnv,
    prod_weights: NetworkWeights,
    traps: Sequence[TrapEntry],
    hof: Sequence[PolicyFactory],
    cfg: FineTuneConfig,
    seed: int,
) -> NetworkWeights:
    rng = Random(seed)
    weights = clone_weights(prod_weights)
    state = QNetworkState(weights=weights, adam=init_adam(weights))
    base_lr = QN_DEFAULTS.lr * cfg.lr_scale
    for ep in range(cfg.episodes):
        frac = ep / max(1, cfg.episodes)
        lr = base_lr * (1.0 - 0.8 * frac)
        eps = 0.08 * (1.0 - frac) + 0.01
        use_trap = bool(traps) and rng.random() < cfg.trap_ratio
        trap = rng.choice(traps) if use_trap else None
        side = trap.ai_side if trap else SIDES[ep % 2]
        prefix = trap.moves if trap else ()
        opp_factory = pick_opponent(
            lambda r: q_network_policy(prod_weights, r), hof, rng
        )
        opp = opp_factory(Random(rng.getrandbits(64)))
        act_rng = Random(rng.getrandbits(64))
        state.previous_obs = None
        state.previous_features = None
        state.episode_trace.clear()

        def on_fb(
            reward: float,
            next_obs: Observation | None,
            st: QNetworkState = state,
        ) -> None:
            eff = reward
            if QN_DEFAULTS.shaping_scale > 0.0 and st.previous_obs is not None:
                eff = pbrs_reward(
                    reward,
                    st.previous_obs,
                    next_obs,
                    QN_DEFAULTS.gamma,
                    QN_DEFAULTS.shaping_scale,
                )
            record_transition(st, eff, next_obs)

        play_from_prefix(
            env,
            side,
            prefix,
            lambda obs, r=act_rng, e=eps: qn_select(state, obs, r, e, 0.0),
            opp,
            on_fb,
        )
        apply_episode_update(state, QN_DEFAULTS, lr)
        pull = lr * cfg.anchor_lambda
        for cur, ref in zip(state.weights, prod_weights, strict=True):
            cur.weight -= pull * (cur.weight - ref.weight)
            cur.bias -= pull * (cur.bias - ref.bias)
    return clone_weights(state.weights)
