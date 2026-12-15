"""Portable PostgreSQL store using standard DATABASE_URL via psycopg."""

import json
from typing import Any

import psycopg
from psycopg.rows import dict_row


class PostgresStoreError(RuntimeError):
    """Raised when a PostgreSQL operation fails."""


class PostgresStore:
    def __init__(self, database_url: str) -> None:
        self.database_url = database_url

    def _connect(self) -> psycopg.Connection[Any]:
        try:
            return psycopg.connect(self.database_url, connect_timeout=15)
        except psycopg.Error as exc:
            raise PostgresStoreError(f"PostgreSQL connection failed: {exc}") from exc

    def fetch_unconsumed_matches(self, limit: int = 2000) -> list[dict[str, Any]]:
        sql = (
            "select match_id::text, moves, human_side, model_id, "
            "model_episode, outcome "
            "from raw_matches where consumed_at is null "
            "order by created_at asc limit %s"
        )
        try:
            with self._connect() as conn, conn.cursor(row_factory=dict_row) as cur:
                cur.execute(sql, (limit,))
                return list(cur.fetchall())
        except psycopg.Error as exc:
            raise PostgresStoreError(f"Failed to fetch matches: {exc}") from exc

    def mark_consumed(self, match_ids: list[str]) -> None:
        if not match_ids:
            return
        sql = (
            "update raw_matches set consumed_at = now() "
            "where match_id = any(%s::uuid[])"
        )
        try:
            with self._connect() as conn, conn.cursor() as cur:
                cur.execute(sql, (match_ids,))
                conn.commit()
        except psycopg.Error as exc:
            raise PostgresStoreError(f"Failed to mark matches consumed: {exc}") from exc

    def cleanup_expired_data(self) -> None:
        try:
            with self._connect() as conn, conn.cursor() as cur:
                cur.execute("select cleanup_expired_data()")
                conn.commit()
        except psycopg.Error as exc:
            raise PostgresStoreError(f"Cleanup RPC failed: {exc}") from exc

    def upsert_active_model(
        self, model_id: str, episode: int, artifact: dict[str, Any]
    ) -> None:
        sql = (
            "insert into active_models (model_id, episode, artifact, updated_at) "
            "values (%s, %s, %s::jsonb, now()) "
            "on conflict (model_id) do update set "
            "episode = excluded.episode, "
            "artifact = excluded.artifact, "
            "updated_at = now()"
        )
        try:
            with self._connect() as conn, conn.cursor() as cur:
                cur.execute(sql, (model_id, episode, json.dumps(artifact)))
                conn.commit()
        except psycopg.Error as exc:
            raise PostgresStoreError(f"Failed to upsert active model: {exc}") from exc

    def fetch_top10_leaderboard(self) -> list[dict[str, Any]]:
        try:
            with self._connect() as conn, conn.cursor(row_factory=dict_row) as cur:
                cur.execute("select * from public_leaderboard_top10")
                return list(cur.fetchall())
        except psycopg.Error as exc:
            raise PostgresStoreError(f"Failed to fetch leaderboard: {exc}") from exc
