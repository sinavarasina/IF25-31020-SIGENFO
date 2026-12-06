"""Run a scheme-agnostic training loop with checkpoint validation."""

from pathlib import Path
from random import Random

from pettingzoo import AECEnv

from ..common.io import log_row
from ..evaluation.benchmark import max_half_points, write_evaluation_report
from ..game.environment import SIDES
from ..schemes.contract import (
    EpisodeContext,
    RunConfig,
    TrainingScheme,
    TrainResult,
    validate_run_config,
)
from .checkpoint import validate_checkpoint, write_run_config


def run_training[State, Snapshot, Params](
    env: AECEnv,
    scheme: TrainingScheme[State, Snapshot, Params],
    run_config: RunConfig,
    params: Params,
    out: Path,
    env_hash: str,
    *,
    run_test: bool = True,
) -> TrainResult:
    validate_run_config(run_config)
    out.mkdir(parents=True, exist_ok=False)
    seed = run_config.seed
    init_rng = Random(f"init:{seed}")
    agent_rng, opponent_rng = Random(f"agent:{seed}"), Random(f"opponent:{seed}")
    validation_seed, test_seed = 2 * seed, 2 * seed + 1
    serialized_params = scheme.serialize_params(params)
    write_run_config(
        out,
        scheme.name,
        run_config,
        serialized_params,
        env_hash,
        validation_seed,
        test_seed,
    )
    state = scheme.init_state(params, init_rng)
    initial_snapshot = scheme.snapshot(state)
    best_snapshot, best_score, selected = initial_snapshot, -1, 0
    max_score = max_half_points(run_config.validation_games)
    with (
        (out / "training.jsonl").open("w", encoding="utf-8", buffering=1) as training,
        (out / "validation.jsonl").open(
            "w", encoding="utf-8", buffering=1
        ) as validation,
    ):
        for episode in range(1, run_config.episodes + 1):
            side = SIDES[(episode - 1) % len(SIDES)]
            ctx = EpisodeContext(
                episode, run_config.episodes, side, agent_rng, opponent_rng
            )
            ep = scheme.train_episode(env, state, params, ctx)
            log_row(
                training,
                {
                    "episode": episode,
                    "side": side,
                    "reward": ep.reward,
                    "moves": ep.moves,
                    **ep.metrics,
                },
            )
            if episode % run_config.checkpoint_every and episode != run_config.episodes:
                continue
            current, score = validate_checkpoint(
                env,
                scheme,
                state,
                episode,
                run_config,
                out,
                env_hash,
                validation_seed,
                validation,
            )
            if score > best_score:
                best_score, selected, best_snapshot = score, episode, current
    model_path = out / "model.json"
    scheme.save_model(model_path, best_snapshot, selected, env_hash)
    if run_test:
        write_evaluation_report(
            env,
            trained=scheme.make_policy(best_snapshot),
            untrained=scheme.make_policy(initial_snapshot),
            games_per_side=run_config.test_games,
            seed=test_seed,
            output=out / "evaluation.json",
            scheme=scheme.name,
        )
    return TrainResult(
        scheme=scheme.name,
        output_dir=out,
        model_path=model_path,
        best_episode=selected,
        best_validation_score=best_score,
        max_validation_score=max_score,
        params=serialized_params,
    )
