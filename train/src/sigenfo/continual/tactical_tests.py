"""Deterministic 1-ply tactical win/block regression suite via PettingZoo."""

from dataclasses import dataclass
from random import Random
from typing import cast

from pettingzoo import AECEnv

from ..game.board import Observation
from ..game.policies import PolicyFactory


@dataclass(frozen=True)
class TacticalCase:
    name: str
    prefix: tuple[int, ...]
    expected_actions: tuple[int, ...]


TACTICAL_CASES: tuple[TacticalCase, ...] = (
    TacticalCase("win_horizontal", (0, 6, 1, 6, 2, 6), (3,)),
    TacticalCase("win_vertical", (3, 0, 3, 1, 3, 2), (3,)),
    TacticalCase("win_diag_up", (0, 1, 1, 3, 2, 2, 2, 3, 3, 6), (3,)),
    TacticalCase("win_diag_down", (6, 5, 5, 3, 4, 4, 4, 3, 3, 0), (3,)),
    TacticalCase("block_horizontal", (0, 6, 1, 5, 2), (3,)),
    TacticalCase("block_vertical", (3, 0, 3, 1, 3), (3,)),
    TacticalCase("block_diag_up", (0, 1, 1, 3, 2, 2, 2, 3, 3), (3,)),
    TacticalCase("block_diag_down", (6, 5, 5, 3, 4, 4, 4, 3, 3), (3,)),
)


def _observation_after(env: AECEnv, prefix: tuple[int, ...]) -> Observation:
    env.reset()
    idx = 0
    for _ in env.agent_iter():
        raw, _, terminated, truncated, _ = env.last()
        if terminated or truncated:
            raise ValueError(f"Tactical prefix ended early at ply {idx}")
        obs = cast(Observation, raw)
        if idx == len(prefix):
            return obs
        env.step(prefix[idx])
        idx += 1
    raise ValueError("Environment terminated before prefix completed")


def evaluate_tactical_suite(
    env: AECEnv, policy_factory: PolicyFactory, seed: int = 0
) -> tuple[int, int]:
    policy = policy_factory(Random(seed))
    passed = 0
    for case in TACTICAL_CASES:
        obs = _observation_after(env, case.prefix)
        chosen = policy(obs)
        if chosen in case.expected_actions:
            passed += 1
    return passed, len(TACTICAL_CASES)
