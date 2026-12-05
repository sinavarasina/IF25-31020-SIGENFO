from argparse import ArgumentParser
from dataclasses import asdict
from pathlib import Path

from .artifacts import fingerprint, load_model
from .config import Settings
from .environment import load_environment
from .evaluation import evaluate_run
from .terminal import play_terminal
from .training import train


def main() -> None:
    parser = ArgumentParser(description="Train, evaluate or play a Connect Four agent")
    parser.add_argument(
        "--environment", type=Path, default=Path("../connect-four-pettingzoo.py")
    )
    commands = parser.add_subparsers(dest="command", required=True)
    training = commands.add_parser("train")
    training.add_argument("--output", type=Path, required=True)
    defaults = Settings()
    for name in (
        "episodes",
        "checkpoint_every",
        "validation_games",
        "test_games",
        "seed",
    ):
        training.add_argument(
            f"--{name.replace('_', '-')}", type=int, default=getattr(defaults, name)
        )
    for name in ("alpha", "gamma", "epsilon_start", "epsilon_end"):
        training.add_argument(
            f"--{name.replace('_', '-')}", type=float, default=getattr(defaults, name)
        )
    evaluation = commands.add_parser("evaluate")
    evaluation.add_argument("--model", type=Path, required=True)
    evaluation.add_argument("--output", type=Path, required=True)
    evaluation.add_argument("--games-per-side", type=int, default=50)
    evaluation.add_argument("--seed", type=int, required=True)
    game = commands.add_parser(
        "play", help="Play against a saved model in the terminal"
    )
    game.add_argument("--model", type=Path, required=True)
    game.add_argument("--side", choices=("first", "second"), default="first")
    game.add_argument("--seed", type=int, default=None, help="Model tie-break seed")
    args = parser.parse_args()
    if args.command == "train":
        fields = asdict(defaults)
        settings = Settings(**{name: getattr(args, name) for name in fields})
        if (
            min(
                settings.episodes,
                settings.checkpoint_every,
                settings.validation_games,
                settings.test_games,
            )
            < 1
        ):
            parser.error("episode, checkpoint and game counts must be positive")
        if not (
            0 < settings.alpha <= 1
            and 0 <= settings.gamma <= 1
            and 0 <= settings.epsilon_end <= settings.epsilon_start <= 1
        ):
            parser.error(
                "use 0 < alpha <= 1, 0 <= gamma <= 1, "
                "and 0 <= epsilon-end <= epsilon-start <= 1"
            )
    elif args.command == "evaluate" and args.games_per_side < 1:
        parser.error("--games-per-side must be positive")
    if args.seed is not None and args.seed < 0:
        parser.error("--seed must be nonnegative")
    try:
        env_hash = fingerprint(args.environment)
        env = load_environment(args.environment)()
        try:
            if args.command == "train":
                train(env, args.output, settings, env_hash)
            elif args.command == "play":
                weights = load_model(args.model, env_hash)
                play_terminal(env, weights, args.side, args.seed)
                return
            else:
                if args.output.exists():
                    raise FileExistsError(f"Output already exists: {args.output}")
                weights = load_model(args.model, env_hash)
                evaluate_run(env, weights, args.games_per_side, args.seed, args.output)
        finally:
            env.close()
    except (
        OSError,
        ImportError,
        ValueError,
        ArithmeticError,
        KeyError,
        TypeError,
    ) as exc:
        parser.exit(1, f"sigenfo: {exc}\n")
    print(f"Results saved to {args.output}")
