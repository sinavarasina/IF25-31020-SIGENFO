"""Verify and replay raw player matches through connect-four-pettingzoo.py."""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from typing import Any, cast

from pettingzoo import AECEnv

from ..game.board import Observation, legal_actions
from ..game.environment import SIDES

VALID_MODELS = frozenset({"q-network", "linear-q"})


@dataclass(frozen=True)
class VerifiedMatch:
    match_id: str
    moves: tuple[int, ...]
    human_side: int
    model_id: str
    outcome: str


def parse_moves(raw: str) -> tuple[int, ...] | None:
    text = raw.strip()
    if len(text) < 7 or len(text) > 42:
        return None
    moves: list[int] = []
    for ch in text:
        if ch < "0" or ch > "6":
            return None
        moves.append(ord(ch) - ord("0"))
    return tuple(moves)


def replay_match(env: AECEnv, moves: tuple[int, ...], human_side: int) -> str | None:
    if human_side not in (1, 2):
        return None
    target_side = SIDES[human_side - 1]
    env.reset()
    idx = 0
    result: float | None = None
    for actor in env.agent_iter():
        raw, reward, terminated, truncated, _ = env.last()
        done = terminated or truncated
        if done:
            if actor == target_side:
                result = float(reward)
            env.step(None)
            continue
        if idx >= len(moves):
            return None
        obs = cast(Observation, raw)
        col = moves[idx]
        if col not in legal_actions(obs):
            return None
        env.step(col)
        idx += 1
    if idx != len(moves) or result not in (-1.0, 0.0, 1.0):
        return None
    if result == 1.0:
        return "win"
    if result == -1.0:
        return "lose"
    return "draw"


def verify_raw_matches(
    env: AECEnv, rows: Iterable[Mapping[str, Any]]
) -> list[VerifiedMatch]:
    verified: list[VerifiedMatch] = []
    for row in rows:
        model_id = str(row.get("model_id", ""))
        if model_id not in VALID_MODELS:
            continue
        moves = parse_moves(str(row.get("moves", "")))
        if moves is None:
            continue
        human_side = int(row.get("human_side", 0))
        outcome = replay_match(env, moves, human_side)
        if outcome is None:
            continue
        verified.append(
            VerifiedMatch(
                match_id=str(row.get("match_id", "")),
                moves=moves,
                human_side=human_side,
                model_id=model_id,
                outcome=outcome,
            )
        )
    return verified


def extract_trap_prefix(
    match: VerifiedMatch,
) -> tuple[tuple[int, ...], str] | None:
    if match.outcome not in ("win", "draw"):
        return None
    ai_side_idx = 1 if match.human_side == 1 else 0
    ai_side = SIDES[ai_side_idx]
    cut = max(2, len(match.moves) - 4)
    if cut % 2 != ai_side_idx:
        cut = max(ai_side_idx, cut - 1)
    if cut < 1 or cut >= len(match.moves):
        return None
    return match.moves[:cut], ai_side
