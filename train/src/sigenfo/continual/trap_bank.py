"""Bounded 70/30 curated human-trap bank with deterministic split and streak cap."""

from collections.abc import Iterable
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path
from typing import Any

from ..common.io import read_json, write_json

MAX_TRAIN_TRAPS = 420
MAX_HOLDOUT_TRAPS = 180


@dataclass(frozen=True)
class TrapEntry:
    key: str
    moves: tuple[int, ...]
    ai_side: str
    seen: int = 1
    solved_streak: int = 0


@dataclass
class TrapBank:
    train: list[TrapEntry]
    holdout: list[TrapEntry]
    pending_traps: int = 0


def trap_key(moves: tuple[int, ...], ai_side: str) -> str:
    joined = "".join(str(m) for m in moves)
    return sha256(f"{ai_side}:{joined}".encode()).hexdigest()[:16]


def _is_train_bucket(key: str) -> bool:
    return int(key[:8], 16) % 10 < 7


def _evict_to_cap(entries: list[TrapEntry], cap: int) -> list[TrapEntry]:
    if len(entries) <= cap:
        return entries
    ranked = sorted(
        enumerate(entries),
        key=lambda pair: (pair[1].solved_streak, -pair[0]),
    )
    keep_indices = {idx for idx, _ in ranked[:cap]}
    return [entry for idx, entry in enumerate(entries) if idx in keep_indices]


def merge_traps(
    bank: TrapBank,
    prefixes: Iterable[tuple[tuple[int, ...], str]],
    *,
    train_cap: int = MAX_TRAIN_TRAPS,
    holdout_cap: int = MAX_HOLDOUT_TRAPS,
) -> tuple[TrapBank, int]:
    train_map = {e.key: e for e in bank.train}
    holdout_map = {e.key: e for e in bank.holdout}
    added = 0
    for moves, ai_side in prefixes:
        key = trap_key(moves, ai_side)
        bucket = train_map if _is_train_bucket(key) else holdout_map
        existing = bucket.get(key)
        if existing is None:
            bucket[key] = TrapEntry(key=key, moves=moves, ai_side=ai_side)
            added += 1
        else:
            bucket[key] = TrapEntry(
                key=existing.key,
                moves=existing.moves,
                ai_side=existing.ai_side,
                seen=existing.seen + 1,
                solved_streak=0,
            )
    merged = TrapBank(
        train=_evict_to_cap(list(train_map.values()), train_cap),
        holdout=_evict_to_cap(list(holdout_map.values()), holdout_cap),
        pending_traps=bank.pending_traps + added,
    )
    return merged, added


def _serialize_entry(entry: TrapEntry) -> dict[str, Any]:
    return {
        "key": entry.key,
        "moves": list(entry.moves),
        "ai_side": entry.ai_side,
        "seen": entry.seen,
        "solved_streak": entry.solved_streak,
    }


def _parse_entry(raw: dict[str, Any]) -> TrapEntry:
    return TrapEntry(
        key=str(raw["key"]),
        moves=tuple(int(m) for m in raw["moves"]),
        ai_side=str(raw["ai_side"]),
        seen=int(raw.get("seen", 1)),
        solved_streak=int(raw.get("solved_streak", 0)),
    )


def load_trap_bank(path: Path) -> TrapBank:
    if not path.is_file():
        return TrapBank(train=[], holdout=[], pending_traps=0)
    data = read_json(path)
    return TrapBank(
        train=[_parse_entry(item) for item in data.get("train", [])],
        holdout=[_parse_entry(item) for item in data.get("holdout", [])],
        pending_traps=max(0, int(data.get("pending_traps", 0))),
    )


def save_trap_bank(path: Path, bank: TrapBank) -> None:
    write_json(
        path,
        {
            "pending_traps": bank.pending_traps,
            "train": [_serialize_entry(e) for e in bank.train],
            "holdout": [_serialize_entry(e) for e in bank.holdout],
        },
    )
