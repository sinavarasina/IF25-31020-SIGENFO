"""Audit trail (manifest.json, history.jsonl, CHANGELOG.md) and Hall-of-Fame."""

import json
import shutil
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from ..common.io import fingerprint, read_json, write_json
from .changelog import (
    format_promote_changelog,
    format_step_summary,
    prepend_changelog_entry,
)
from .gate import GateDecision

MAX_HOF_SNAPSHOTS = 5

__all__ = [
    "append_history",
    "decision_to_dict",
    "format_step_summary",
    "load_manifest",
    "rotate_hall_of_fame",
    "update_manifest",
]


def rotate_hall_of_fame(
    hof_dir: Path, model_id: str, current_model: Path, tag: str
) -> None:
    if not current_model.is_file():
        return
    target_dir = hof_dir / model_id
    target_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(current_model, target_dir / f"{tag}.json")
    existing = sorted(target_dir.glob("*.json"))
    while len(existing) > MAX_HOF_SNAPSHOTS:
        existing.pop(0).unlink()


def load_manifest(path: Path) -> dict[str, Any]:
    if not path.is_file():
        return {"updated_at": None, "tag": None, "parent_tag": None, "models": {}}
    return read_json(path)


def update_manifest(
    artifacts_dir: Path,
    tag: str,
    model_results: dict[str, dict[str, Any]],
    ingested_count: int,
    new_traps: int,
) -> dict[str, Any]:
    manifest_path = artifacts_dir / "manifest.json"
    prev = load_manifest(manifest_path)
    models = dict(prev.get("models", {}))
    for model_id, info in model_results.items():
        if not info.get("promoted"):
            continue
        artifact_path = artifacts_dir / f"{model_id}.json"
        models[model_id] = {
            "episode": info["episode"],
            "sha256": fingerprint(artifact_path),
            "tag": tag,
            "metrics": info["candidate"],
            "h2h_vs_prod": info["h2h_vs_prod"],
        }
    now = datetime.now(UTC).isoformat()
    manifest = {
        "updated_at": now,
        "tag": tag,
        "parent_tag": prev.get("tag"),
        "ingested_matches": ingested_count,
        "new_traps": new_traps,
        "models": models,
    }
    write_json(manifest_path, manifest)
    append_history(
        artifacts_dir / "history.jsonl",
        {
            "event": "promote",
            "timestamp": now,
            "tag": tag,
            "parent_tag": prev.get("tag"),
            "ingested_matches": ingested_count,
            "new_traps": new_traps,
            "results": model_results,
        },
    )
    prepend_changelog_entry(
        artifacts_dir / "CHANGELOG.md",
        format_promote_changelog(tag, now, ingested_count, new_traps, model_results),
    )
    return manifest


def append_history(path: Path, entry: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(entry, sort_keys=True) + "\n")


def decision_to_dict(decision: GateDecision, episode: int) -> dict[str, Any]:
    return {
        "promoted": decision.promoted,
        "episode": episode,
        "reasons": list(decision.reasons),
        "h2h_vs_prod": round(decision.h2h_vs_prod, 4),
        "prod": asdict(decision.prod),
        "candidate": asdict(decision.candidate),
    }
