"""Dispatch parsed CLI commands to the corresponding runners."""

from argparse import Namespace
from dataclasses import fields
from pathlib import Path

from pettingzoo import AECEnv

from ..evaluation.benchmark import write_evaluation_report
from ..runners.play import play_terminal
from ..runners.train import run_training
from ..runners.tune import run_study
from ..schemes.contract import RunConfig, validate_run_config
from ..schemes.registry import get_scheme, load_model_policy, untrained_policy
from ..tuning.registry import get_strategy


def parse_run_config(args: Namespace) -> RunConfig:
    values = {field.name: getattr(args, field.name) for field in fields(RunConfig)}
    return validate_run_config(RunConfig(**values))


def run_train_command(env: AECEnv, args: Namespace, env_hash: str) -> Path:
    scheme = get_scheme(args.scheme)
    run_config = parse_run_config(args)
    param_keys = scheme.serialize_params(scheme.default_params)
    params = scheme.parse_params({key: getattr(args, key) for key in param_keys})
    result = run_training(env, scheme, run_config, params, args.output, env_hash)
    return result.output_dir


def run_tune_command(env: AECEnv, args: Namespace, env_hash: str) -> Path:
    strategy = get_strategy(args.strategy)
    scheme = get_scheme(args.scheme)
    run_config = parse_run_config(args)
    candidates = strategy.build_candidates(scheme, args)
    study = run_study(
        env,
        scheme,
        run_config,
        candidates,
        args.output,
        env_hash,
        strategy=strategy.name,
        evaluate_best=not args.skip_test,
        workers=args.workers,
        env_path=args.environment,
    )
    return study.summary_path


def run_evaluate_command(env: AECEnv, args: Namespace, env_hash: str) -> Path:
    if args.games_per_side < 1:
        raise ValueError("--games-per-side must be positive")
    if args.seed < 0:
        raise ValueError("--seed must be nonnegative")
    if args.output.exists():
        raise FileExistsError(f"Output already exists: {args.output}")
    scheme, trained = load_model_policy(args.model, env_hash)
    write_evaluation_report(
        env,
        trained=trained,
        untrained=untrained_policy(scheme),
        games_per_side=args.games_per_side,
        seed=args.seed,
        output=args.output,
        scheme=scheme.name,
    )
    return args.output


def run_play_command(env: AECEnv, args: Namespace, env_hash: str) -> None:
    if args.seed is not None and args.seed < 0:
        raise ValueError("--seed must be nonnegative")
    _, policy_factory = load_model_policy(args.model, env_hash)
    play_terminal(env, policy_factory, args.side, args.seed)
