"""Conservative mixed-rehearsal fine-tuning for linear Q-learning."""

from collections.abc import Sequence
from random import Random

from pettingzoo import AECEnv

from ..game.environment import SIDES
from ..game.features import Features
from ..game.policies import PolicyFactory, linear_policy
from ..schemes.linear_q.learner import LinearQState
from ..schemes.linear_q.learner import select_action as lin_select
from ..schemes.linear_q.learner import update_weights as lin_update
from ..schemes.linear_q.params import DEFAULT_PARAMS as LIN_DEFAULTS
from .prefix_play import FineTuneConfig, pick_opponent, play_from_prefix
from .trap_bank import TrapEntry


def finetune_linear_q(
    env: AECEnv,
    prod_weights: Features,
    traps: Sequence[TrapEntry],
    hof: Sequence[PolicyFactory],
    cfg: FineTuneConfig,
    seed: int,
) -> Features:
    rng = Random(seed)
    state = LinearQState(weights=prod_weights)
    base_alpha = LIN_DEFAULTS.alpha * cfg.lr_scale
    for ep in range(cfg.episodes):
        frac = ep / max(1, cfg.episodes)
        alpha = base_alpha * (1.0 - 0.8 * frac)
        eps = 0.08 * (1.0 - frac) + 0.01
        use_trap = bool(traps) and rng.random() < cfg.trap_ratio
        trap = rng.choice(traps) if use_trap else None
        side = trap.ai_side if trap else SIDES[ep % 2]
        prefix = trap.moves if trap else ()
        opp_factory = pick_opponent(lambda r: linear_policy(prod_weights, r), hof, rng)
        opp = opp_factory(Random(rng.getrandbits(64)))
        act_rng = Random(rng.getrandbits(64))
        state.previous = None
        play_from_prefix(
            env,
            side,
            prefix,
            lambda obs, r=act_rng, e=eps: lin_select(state, obs, r, e),
            opp,
            lambda rew, nxt, a=alpha: lin_update(
                state, rew, nxt, a, LIN_DEFAULTS.gamma
            ),
        )
        pull = alpha * cfg.anchor_lambda
        state.weights = tuple(
            w - pull * (w - ref)
            for w, ref in zip(state.weights, prod_weights, strict=True)
        )
    return state.weights
