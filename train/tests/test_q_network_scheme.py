from pathlib import Path
from random import Random

import numpy as np
import pytest

from sigenfo.cli import main
from sigenfo.common.io import fingerprint, read_json, write_json
from sigenfo.game.board import COLS, ROWS, Observation
from sigenfo.game.environment import load_environment
from sigenfo.runners.train import run_training
from sigenfo.schemes.contract import RunConfig
from sigenfo.schemes.q_network.features import FEATURE_MODE_TACTICAL
from sigenfo.schemes.q_network.network import init_weights
from sigenfo.schemes.q_network.storage import load_weights, save_model
from sigenfo.schemes.registry import get_scheme, list_schemes, load_model_policy

ENVIRONMENT = Path(__file__).resolve().parents[2] / "connect-four-pettingzoo.py"


def test_storage_roundtrip_and_validation(tmp_path: Path) -> None:
    assert "q-network" in {scheme.name for scheme in list_schemes()}
    model_path = tmp_path / "tactical.json"
    save_model(model_path, init_weights(1, 16, Random(5)), episode=25, env_hash="env")
    loaded = load_weights(model_path, env_hash="env")
    assert len(loaded) == 2
    scheme, factory = load_model_policy(model_path, env_hash="env")
    assert scheme.name == "q-network"

    obs: Observation = {
        "observation": np.zeros((ROWS, COLS, 2), dtype=np.int8),
        "action_mask": np.ones(COLS, dtype=np.int8),
    }
    assert 0 <= factory(Random(0))(obs) < COLS

    with pytest.raises(ValueError, match="different environment"):
        load_weights(model_path, env_hash="other")

    bad = read_json(model_path)
    bad["output_activation"] = "tanh"
    bad_path = tmp_path / "bad.json"
    write_json(bad_path, bad)
    with pytest.raises(ValueError, match="activations"):
        load_weights(bad_path, env_hash="env")


def test_q_network_train_evaluate_and_random_tune(tmp_path: Path) -> None:
    env_hash = fingerprint(ENVIRONMENT)
    scheme = get_scheme("q-network")
    env = load_environment(ENVIRONMENT)()
    train_dir = tmp_path / "qn-train"
    try:
        cfg = RunConfig(
            episodes=4, checkpoint_every=2, validation_games=1, test_games=1, seed=7
        )
        result = run_training(
            env,
            scheme,
            cfg,
            scheme.parse_params({"hidden_layers": 1, "hidden_dim": 16}),
            train_dir,
            env_hash,
        )
        saved = read_json(result.model_path)
        assert saved["scheme"] == "q-network"
        assert saved["feature_mode"] == FEATURE_MODE_TACTICAL
        assert saved["output_activation"] == "linear"
        assert saved["hidden_layers"] == 1
    finally:
        env.close()

    eval_path = tmp_path / "qn-eval.json"
    main(
        [
            "evaluate",
            f"--environment={ENVIRONMENT}",
            f"--model={train_dir / 'model.json'}",
            f"--output={eval_path}",
            "--games-per-side=1",
            "--seed=11",
        ]
    )
    assert read_json(eval_path)["scheme"] == "q-network"

    study_dir = tmp_path / "qn-random-tune"
    main(
        [
            "tune",
            "random",
            "q-network",
            f"--environment={ENVIRONMENT}",
            f"--output={study_dir}",
            "--episodes=2",
            "--checkpoint-every=2",
            "--validation-games=1",
            "--test-games=1",
            "--seed=9",
            "--trials=2",
            "--sample-seed=3",
            "--grid=hidden-layers=1,2",
            "--grid=hidden-dim=8,16",
        ]
    )
    summary = read_json(study_dir / "study.json")
    assert (summary["strategy"], summary["scheme"]) == ("random", "q-network")
    assert len(summary["trials"]) == 2
