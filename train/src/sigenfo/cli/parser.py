"""Build CLI argument parsers for training schemes, evaluation, and play."""

from argparse import ArgumentParser
from dataclasses import fields
from pathlib import Path

from ..game.environment import default_environment_path
from ..schemes.contract import RunConfig
from ..schemes.registry import list_schemes


def add_environment_arg(parser: ArgumentParser) -> None:
    parser.add_argument(
        "--environment",
        type=Path,
        default=default_environment_path(),
        help="Path to connect-four-pettingzoo.py",
    )


def add_run_args(parser: ArgumentParser) -> None:
    parser.add_argument("--output", type=Path, required=True)
    defaults = RunConfig()
    for field in fields(RunConfig):
        parser.add_argument(
            f"--{field.name.replace('_', '-')}",
            type=int,
            default=getattr(defaults, field.name),
        )


def build_parser() -> ArgumentParser:
    parser = ArgumentParser(description="Train, evaluate or play a Connect Four agent")
    env_parent = ArgumentParser(add_help=False)
    add_environment_arg(env_parent)

    commands = parser.add_subparsers(dest="command", required=True)

    train_cmd = commands.add_parser(
        "train", help="Train an agent using a registered scheme"
    )
    scheme_parsers = train_cmd.add_subparsers(dest="scheme", required=True)
    for scheme in list_schemes():
        sub = scheme_parsers.add_parser(
            scheme.name,
            parents=[env_parent],
            help=scheme.description,
        )
        add_run_args(sub)
        scheme.add_cli_args(sub)

    eval_cmd = commands.add_parser(
        "evaluate",
        parents=[env_parent],
        help="Evaluate a saved model against baseline opponents",
    )
    eval_cmd.add_argument("--model", type=Path, required=True)
    eval_cmd.add_argument("--output", type=Path, required=True)
    eval_cmd.add_argument("--games-per-side", type=int, default=50)
    eval_cmd.add_argument("--seed", type=int, required=True)

    play_cmd = commands.add_parser(
        "play",
        parents=[env_parent],
        help="Play against a saved model in the terminal",
    )
    play_cmd.add_argument("--model", type=Path, required=True)
    play_cmd.add_argument("--side", choices=("first", "second"), default="first")
    play_cmd.add_argument("--seed", type=int, default=None, help="Model tie-break seed")

    return parser
