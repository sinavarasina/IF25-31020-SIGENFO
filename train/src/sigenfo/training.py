"""Run a training experiment and select a checkpoint by validation."""

from dataclasses import asdict
from pathlib import Path
from random import Random

from pettingzoo import AECEnv

from .artifacts import log_row, save_model, write_json
from .config import Settings, epsilon_at
from .episode import play
from .evaluation import SIDES, evaluate, evaluate_run, score_half_points
from .learning import Learner, select, update
from .policy import HEURISTIC_WEIGHTS, ZERO_WEIGHTS, random_policy


def train(env: AECEnv, out: Path, settings: Settings, env_hash: str) -> None:
    out.mkdir(parents=True, exist_ok=False)
    seed = settings.seed
    agent_rng, opponent_rng = Random(f"agent:{seed}"), Random(f"opponent:{seed}")
    validation_seed, test_seed = 2 * seed, 2 * seed + 1
    write_json(
        out / "config.json",
        {
            **asdict(settings),
            "environment_sha256": env_hash,
            "validation_seed": validation_seed,
            "test_seed": test_seed,
            "heuristic_weights": HEURISTIC_WEIGHTS,
        },
    )
    learner = Learner()
    best_score, selected = -1, 0
    best_weights = ZERO_WEIGHTS
    with (
        (out / "training.jsonl").open("w", encoding="utf-8", buffering=1) as training,
        (out / "validation.jsonl").open(
            "w", encoding="utf-8", buffering=1
        ) as validation,
    ):
        for episode in range(1, settings.episodes + 1):
            side = SIDES[(episode - 1) % len(SIDES)]
            epsilon = epsilon_at(settings, episode)
            learner.abs_error = 0.0
            learner.updates = 0
            reward, turns = play(
                env,
                side,
                lambda obs, eps=epsilon: select(learner, obs, agent_rng, eps),
                random_policy(opponent_rng),
                lambda r, obs: update(learner, r, obs, settings.alpha, settings.gamma),
            )
            log_row(
                training,
                {
                    "episode": episode,
                    "side": side,
                    "reward": reward,
                    "moves": turns,
                    "epsilon": epsilon,
                    "updates": learner.updates,
                    "mean_abs_td": learner.abs_error / learner.updates,
                },
            )
            if episode % settings.checkpoint_every and episode != settings.episodes:
                continue
            save_model(
                out / f"checkpoint-{episode}.json", learner.weights, episode, env_hash
            )
            rows = evaluate(
                env, learner.weights, settings.validation_games, validation_seed
            )
            score = score_half_points(rows)
            log_row(
                validation, {"episode": episode, "half_points": score, "matches": rows}
            )
            print(
                f"Episode {episode}/{settings.episodes} | "
                f"validation half-points: {score}",
                flush=True,
            )
            if score > best_score:
                best_score, selected, best_weights = score, episode, learner.weights
    save_model(out / "model_weights.json", best_weights, selected, env_hash)
    evaluate_run(
        env, best_weights, settings.test_games, test_seed, out / "evaluation.json"
    )
