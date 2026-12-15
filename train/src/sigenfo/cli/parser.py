"""Build CLI argument parsers for training, tuning, evaluation, and play."""

from argparse import ArgumentParser
from dataclasses import fields
from pathlib import Path

from ..continual.cli import add_continual_subcommands
from ..game.environment import default_environment_path
from ..schemes.contract import RunConfig
from ..schemes.registry import list_schemes
from ..tuning.registry import list_strategies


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
    parser = ArgumentParser(
        description="Train, tune, evaluate or play a Connect Four agent"
    )
    env_parent = ArgumentParser(add_help=False)
    add_environment_arg(env_parent)
    commands = parser.add_subparsers(dest="command", required=True)

    train_cmd = commands.add_parser(
        "train", help="Train an agent using a registered scheme"
    )
    train_schemes = train_cmd.add_subparsers(dest="scheme", required=True)
    for scheme in list_schemes():
        sub = train_schemes.add_parser(
            scheme.name, parents=[env_parent], help=scheme.description
        )
        add_run_args(sub)
        scheme.add_cli_args(sub)

    tune_cmd = commands.add_parser(
        "tune", help="Tune hyperparameters for a registered training scheme"
    )
    tune_strategies = tune_cmd.add_subparsers(dest="strategy", required=True)
    for strategy in list_strategies():
        strat_parser = tune_strategies.add_parser(
            strategy.name, help=strategy.description
        )
        tune_schemes = strat_parser.add_subparsers(dest="scheme", required=True)
        for scheme in list_schemes():
            sub = tune_schemes.add_parser(
                scheme.name, parents=[env_parent], help=scheme.description
            )
            add_run_args(sub)
            strategy.add_cli_args(sub)
            sub.add_argument(
                "--workers",
                type=int,
                default=1,
                help="Number of parallel worker processes for trials",
            )
            sub.add_argument(
                "--skip-test",
                action="store_true",
                help="Skip held-out test evaluation of the winning trial",
            )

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

    add_continual_subcommands(commands, env_parent)
    return parser
