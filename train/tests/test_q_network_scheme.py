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
from sigenfo.schemes.q_network.features import FEATURE_MODE_RAW, FEATURE_MODE_TACTICAL
from sigenfo.schemes.q_network.network import (
    OUTPUT_TANH,
    RAW_INPUT_DIM,
    LayerWeights,
    ModelWeights,
    init_model,
)
from sigenfo.schemes.q_network.storage import load_weights, save_model
from sigenfo.schemes.registry import get_scheme, list_schemes, load_model_policy

ENVIRONMENT = Path(__file__).resolve().parents[2] / "connect-four-pettingzoo.py"


def test_storage_roundtrip_tactical_and_legacy_raw_board(tmp_path: Path) -> None:
    assert "q-network" in {scheme.name for scheme in list_schemes()}
    model_path = tmp_path / "tactical.json"
    save_model(model_path, init_model(1, 16, Random(5)), episode=25, env_hash="env")
    loaded = load_weights(model_path, env_hash="env")
    assert loaded.feature_mode == FEATURE_MODE_TACTICAL and len(loaded.layers) == 2
    scheme, factory = load_model_policy(model_path, env_hash="env")
    assert scheme.name == "q-network"

    obs: Observation = {
        "observation": np.zeros((ROWS, COLS, 2), dtype=np.int8),
        "action_mask": np.ones(COLS, dtype=np.int8),
    }
    assert 0 <= factory(Random(0))(obs) < COLS

    raw_layers = (
        LayerWeights(np.zeros((8, RAW_INPUT_DIM)), np.zeros(8)),
        LayerWeights(np.zeros((8, 8)), np.zeros(8)),
        LayerWeights(np.zeros((COLS, 8)), np.zeros(COLS)),
    )
    legacy_path = tmp_path / "legacy_raw.json"
    save_model(
        legacy_path,
        ModelWeights(raw_layers, FEATURE_MODE_RAW, OUTPUT_TANH),
        episode=10,
        env_hash="env",
    )
    legacy = read_json(legacy_path)
    legacy.pop("feature_mode")
    write_json(legacy_path, legacy)
    _, legacy_factory = load_model_policy(legacy_path, env_hash="env")
    assert 0 <= legacy_factory(Random(0))(obs) < COLS

    with pytest.raises(ValueError, match="different environment"):
        load_weights(model_path, env_hash="other")


def test_q_network_train_evaluate_grid_and_random_tune(tmp_path: Path) -> None:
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
    eval_args = [
        "evaluate",
        f"--environment={ENVIRONMENT}",
        f"--model={train_dir / 'model.json'}",
        f"--output={eval_path}",
        "--games-per-side=1",
        "--seed=11",
    ]
    main(eval_args)
    assert read_json(eval_path)["scheme"] == "q-network"

    study_dir = tmp_path / "qn-random-tune"
    tune_args = [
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
    main(tune_args)
    summary = read_json(study_dir / "study.json")
    assert (summary["strategy"], summary["scheme"]) == ("random", "q-network")
    assert len(summary["trials"]) == 2
