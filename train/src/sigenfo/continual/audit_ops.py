"""Model sync to PostgreSQL and rollback audit recording helpers."""

import os
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from ..common.io import fingerprint, read_json, write_json
from .changelog import format_rollback_changelog, prepend_changelog_entry
from .ingest import VALID_MODELS
from .manifest import append_history, load_manifest
from .pg_store import PostgresStore


def postgres_from_env() -> PostgresStore | None:
    url = os.environ.get("DATABASE_URL", "").strip()
    return PostgresStore(url) if url else None


def public_leaderboard_entries(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Drop internal columns (player_id) before publishing a leaderboard snapshot."""
    return [{k: v for k, v in row.items() if k != "player_id"} for row in rows]


def sync_models_to_db(models_dir: Path, leaderboard_out: Path | None) -> int:
    store = postgres_from_env()
    if store is None:
        raise ValueError("DATABASE_URL environment variable is required")
    synced = 0
    for model_id in sorted(VALID_MODELS):
        path = models_dir / f"{model_id}.json"
        if not path.is_file():
            continue
        artifact = read_json(path)
        episode = int(artifact.get("episode", 0))
        store.upsert_active_model(model_id, episode, artifact)
        synced += 1
    if leaderboard_out is not None:
        rows = store.fetch_top10_leaderboard()
        write_json(
            leaderboard_out,
            {
                "updated_at": datetime.now(UTC).isoformat(),
                "entries": public_leaderboard_entries(rows),
            },
        )
    return synced


def record_rollback_audit(
    artifacts_dir: Path, target_ref: str, rollback_tag: str
) -> dict[str, Any]:
    manifest_path = artifacts_dir / "manifest.json"
    prev = load_manifest(manifest_path)
    models: dict[str, Any] = {}
    for model_id in sorted(VALID_MODELS):
        path = artifacts_dir / f"{model_id}.json"
        if not path.is_file():
            continue
        data = read_json(path)
        models[model_id] = {
            "episode": int(data.get("episode", 0)),
            "sha256": fingerprint(path),
            "tag": rollback_tag,
        }
    now = datetime.now(UTC).isoformat()
    manifest = {
        "updated_at": now,
        "tag": rollback_tag,
        "parent_tag": prev.get("tag"),
        "rolled_back_to": target_ref,
        "models": models,
    }
    write_json(manifest_path, manifest)
    append_history(
        artifacts_dir / "history.jsonl",
        {
            "event": "rollback",
            "timestamp": now,
            "tag": rollback_tag,
            "target_ref": target_ref,
            "parent_tag": prev.get("tag"),
        },
    )
    prepend_changelog_entry(
        artifacts_dir / "CHANGELOG.md",
        format_rollback_changelog(rollback_tag, now, target_ref, prev.get("tag")),
    )
    return manifest


def finalize_db_cycle(store: PostgresStore, artifacts_dir: Path) -> None:
    """Sync active models + leaderboard snapshot (safe to run before the push)."""
    for model_id in sorted(VALID_MODELS):
        path = artifacts_dir / f"{model_id}.json"
        if path.is_file():
            artifact = read_json(path)
            ep = int(artifact.get("episode", 0))
            store.upsert_active_model(model_id, ep, artifact)
    rows = store.fetch_top10_leaderboard()
    write_json(
        artifacts_dir / "leaderboard.json",
        {
            "updated_at": datetime.now(UTC).isoformat(),
            "entries": public_leaderboard_entries(rows),
        },
    )


def mark_matches_consumed(store: PostgresStore, match_ids: list[str]) -> None:
    """Mark matches consumed ONLY after artifacts are committed and pushed.

    This used to run at the end of the training cycle; if the git push failed
    afterwards, the new trap bank vanished with the ephemeral runner workspace
    while the matches were already marked consumed in the DB, losing the data
    permanently.
    """
    store.mark_consumed(match_ids)
    store.cleanup_expired_data()
