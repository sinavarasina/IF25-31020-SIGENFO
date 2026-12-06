from pathlib import Path

from sigenfo.cli import main
from sigenfo.common.io import fingerprint, read_json
from sigenfo.game.environment import load_environment
from sigenfo.runners.train import run_training
from sigenfo.runners.tune import run_study
from sigenfo.schemes.contract import RunConfig
from sigenfo.schemes.registry import get_scheme

ENVIRONMENT = Path(__file__).resolve().parents[2] / "connect-four-pettingzoo.py"


def test_run_training_and_study_on_pettingzoo_env(tmp_path: Path) -> None:
    env_hash = fingerprint(ENVIRONMENT)
    scheme = get_scheme("linear-q")
    run_config = RunConfig(
        episodes=4, checkpoint_every=2, validation_games=1, test_games=1, seed=7
    )
    env = load_environment(ENVIRONMENT)()
    try:
        train_dir = tmp_path / "train-run"
        result = run_training(
            env, scheme, run_config, scheme.parse_params({}), train_dir, env_hash
        )
        assert result.scheme == "linear-q"
        assert result.model_path == train_dir / "model.json"
        assert (train_dir / "config.json").is_file()
        assert (train_dir / "evaluation.json").is_file()
        assert read_json(result.model_path)["scheme"] == "linear-q"

        study_dir = tmp_path / "study-run"
        study = run_study(
            env,
            scheme,
            run_config,
            candidates=[{"alpha": 0.05}, {"alpha": 0.1, "gamma": 0.95}],
            out=study_dir,
            env_hash=env_hash,
        )
        assert study.scheme == "linear-q"
        assert len(study.trials) == 2
        assert study.summary_path.is_file()
        assert not (study_dir / "trial-001" / "evaluation.json").exists()
        assert read_json(study.summary_path)["best_trial_id"] == study.best_trial_id
    finally:
        env.close()


def test_cli_train_and_evaluate_end_to_end(tmp_path: Path) -> None:
    run_dir = tmp_path / "cli-run"
    eval_path = tmp_path / "cli-eval.json"
    main(
        [
            "train",
            "linear-q",
            "--environment",
            str(ENVIRONMENT),
            "--output",
            str(run_dir),
            "--episodes",
            "2",
            "--checkpoint-every",
            "2",
            "--validation-games",
            "1",
            "--test-games",
            "1",
            "--seed",
            "3",
        ]
    )
    main(
        [
            "evaluate",
            "--environment",
            str(ENVIRONMENT),
            "--model",
            str(run_dir / "model.json"),
            "--output",
            str(eval_path),
            "--games-per-side",
            "1",
            "--seed",
            "5",
        ]
    )
    report = read_json(eval_path)
    assert report["scheme"] == "linear-q"
    assert set(report["models"]) == {"untrained", "trained", "heuristic"}
