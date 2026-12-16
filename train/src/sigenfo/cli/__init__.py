"""CLI entry point for sigenfo."""

from collections.abc import Sequence

from ..common.io import fingerprint
from ..continual.cli import run_continual_command
from ..game.environment import load_environment
from .commands import (
    run_evaluate_command,
    run_play_command,
    run_train_command,
    run_tune_command,
)
from .parser import build_parser


def main(argv: Sequence[str] | None = None) -> None:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        env_hash = fingerprint(args.environment)
        env = load_environment(args.environment)()
        try:
            if args.command == "train":
                output = run_train_command(env, args, env_hash)
            elif args.command == "tune":
                output = run_tune_command(env, args, env_hash)
            elif args.command == "evaluate":
                output = run_evaluate_command(env, args, env_hash)
            elif args.command == "continual":
                output = run_continual_command(env, args, env_hash)
            else:
                run_play_command(env, args, env_hash)
                return
        finally:
            env.close()
    except (
        OSError,
        ImportError,
        ValueError,
        ArithmeticError,
        KeyError,
        RuntimeError,
        TypeError,
    ) as exc:
        parser.exit(1, f"sigenfo: {exc}\n")
    print(f"Results saved to {output}")
