"""CLI argument builders and command dispatch for sigenfo continual."""

from argparse import ArgumentParser, Namespace, _SubParsersAction
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from pettingzoo import AECEnv

from ..common.io import read_json, write_json
from .audit_ops import (
    finalize_after_push,
    postgres_from_env,
    record_rollback_audit,
    sync_models_to_db,
)
from .finetune import FineTuneConfig
from .runner import run_continual_cycle


def add_continual_subcommands(
    commands: _SubParsersAction[Any], env_parent: ArgumentParser
) -> None:
    cont = commands.add_parser(
        "continual", help="Continual retraining, quality gate, and PostgreSQL sync"
    )
    sub = cont.add_subparsers(dest="continual_action", required=True)

    run_p = sub.add_parser("run", parents=[env_parent], help="Run continual cycle")
    run_p.add_argument("--artifacts-dir", type=Path, required=True)
    run_p.add_argument("--fallback-models-dir", type=Path, required=True)
    run_p.add_argument("--tag", type=str, default="")
    run_p.add_argument("--min-traps", type=int, default=5)
    run_p.add_argument("--episodes", type=int, default=240)
    run_p.add_argument("--bench-games", type=int, default=50)
    run_p.add_argument("--h2h-games", type=int, default=40)
    run_p.add_argument("--ab-games", type=int, default=30)
    run_p.add_argument("--dry-run", action="store_true")
    run_p.add_argument("--local-matches", type=Path, default=None)
    run_p.add_argument("--summary-out", type=Path, default=None)
    run_p.add_argument("--decision-out", type=Path, default=None)

    sync_p = sub.add_parser(
        "sync-models", parents=[env_parent], help="Sync models into PostgreSQL"
    )
    sync_p.add_argument("--models-dir", type=Path, required=True)
    sync_p.add_argument("--leaderboard-out", type=Path, default=None)

    fin_p = sub.add_parser(
        "finalize-db",
        parents=[env_parent],
        help="Sync active models and mark matches consumed after artifacts push",
    )
    fin_p.add_argument("--decision", type=Path, required=True)
    fin_p.add_argument("--artifacts-dir", type=Path, default=None)

    rb_p = sub.add_parser(
        "record-rollback", parents=[env_parent], help="Record rollback in manifest"
    )
    rb_p.add_argument("--artifacts-dir", type=Path, required=True)
    rb_p.add_argument("--target-ref", type=str, required=True)
    rb_p.add_argument("--tag", type=str, required=True)


def run_continual_command(env: AECEnv, args: Namespace, env_hash: str) -> Path:
    action = args.continual_action
    if action == "sync-models":
        count = sync_models_to_db(args.models_dir, args.leaderboard_out)
        print(f"Synced {count} model(s) to active_models")
        return args.leaderboard_out or args.models_dir
    if action == "finalize-db":
        store = postgres_from_env()
        if store is None:
            raise ValueError("DATABASE_URL environment variable is required")
        report = read_json(args.decision)
        ids = [str(m) for m in report.get("consumed_match_ids", []) if m]
        synced = finalize_after_push(store, ids, args.artifacts_dir)
        print(f"Synced {synced} model(s) and marked {len(ids)} match(es) consumed")
        return args.decision
    if action == "record-rollback":
        record_rollback_audit(args.artifacts_dir, args.target_ref, args.tag)
        return args.artifacts_dir / "manifest.json"
    tag = args.tag or f"model-{datetime.now(UTC).strftime('%Y%m%d-%H%M')}"
    cfg = FineTuneConfig(episodes=args.episodes)
    report = run_continual_cycle(
        env,
        env_hash,
        args.artifacts_dir,
        args.fallback_models_dir,
        tag=tag,
        min_traps=args.min_traps,
        dry_run=args.dry_run,
        local_matches_path=args.local_matches,
        summary_out=args.summary_out,
        cfg=cfg,
        bench_games=args.bench_games,
        h2h_games=args.h2h_games,
        ab_games=args.ab_games,
    )
    if args.decision_out is not None:
        write_json(args.decision_out, report)
        return args.decision_out
    return args.artifacts_dir
