from pathlib import Path
from random import Random

import pytest

from sigenfo.cli import main
from sigenfo.common.io import fingerprint, read_json, write_json
from sigenfo.game.environment import load_environment
from sigenfo.runners.train import run_training
from sigenfo.schemes.contract import RunConfig
from sigenfo.schemes.q_network.network import init_weights
from sigenfo.schemes.q_network.storage import load_weights, save_model
from sigenfo.schemes.registry import get_scheme, list_schemes, load_model_policy

ENVIRONMENT = Path(__file__).resolve().parents[2] / "connect-four-pettingzoo.py"


def test_q_network_registered_and_storage_roundtrip(tmp_path: Path) -> None:
    assert "q-network" in {scheme.name for scheme in list_schemes()}
    assert get_scheme("q-network").name == "q-network"

    model_path = tmp_path / "model.json"
    weights = init_weights(hidden_layers=3, hidden_dim=16, rng=Random(5))
    save_model(model_path, weights, episode=25, env_hash="envhash")
    loaded = load_weights(model_path, env_hash="envhash")
    assert len(loaded) == 4
    scheme, factory = load_model_policy(model_path, env_hash="envhash")
    assert scheme.name == "q-network"
    assert callable(factory(Random(0)))

    with pytest.raises(ValueError, match="different environment"):
        load_weights(model_path, env_hash="other")

    bad = read_json(model_path)
    bad["output_activation"] = "linear"
    bad_path = tmp_path / "bad.json"
    write_json(bad_path, bad)
    with pytest.raises(ValueError, match="activations"):
        load_weights(bad_path, env_hash="envhash")


def test_q_network_train_evaluate_and_tune_on_pettingzoo(tmp_path: Path) -> None:
    env_hash = fingerprint(ENVIRONMENT)
    scheme = get_scheme("q-network")
    env = load_environment(ENVIRONMENT)()
    try:
        train_dir = tmp_path / "qn-train"
        params = scheme.parse_params({"hidden_layers": 2, "hidden_dim": 16})
        result = run_training(
            env,
            scheme,
            RunConfig(
                episodes=4,
                checkpoint_every=2,
                validation_games=1,
                test_games=1,
                seed=7,
            ),
            params,
            train_dir,
            env_hash,
        )
        assert result.scheme == "q-network"
        saved = read_json(result.model_path)
        assert saved["scheme"] == "q-network"
        assert saved["hidden_layers"] == 2
        assert saved["hidden_dim"] == 16
        assert (train_dir / "evaluation.json").is_file()
    finally:
        env.close()

    eval_path = tmp_path / "qn-eval.json"
    main(
        [
            "evaluate",
            "--environment",
            str(ENVIRONMENT),
            "--model",
            str(train_dir / "model.json"),
            "--output",
            str(eval_path),
            "--games-per-side",
            "1",
            "--seed",
            "11",
        ]
    )
    assert read_json(eval_path)["scheme"] == "q-network"

    study_dir = tmp_path / "qn-tune"
    main(
        [
            "tune",
            "grid",
            "q-network",
            "--environment",
            str(ENVIRONMENT),
            "--output",
            str(study_dir),
            "--episodes",
            "2",
            "--checkpoint-every",
            "2",
            "--validation-games",
            "1",
            "--test-games",
            "1",
            "--seed",
            "9",
            "--grid",
            "hidden-layers=2,3",
            "--grid",
            "hidden-dim=8",
        ]
    )
    summary = read_json(study_dir / "study.json")
    assert summary["scheme"] == "q-network"
    assert len(summary["trials"]) == 2
    assert (study_dir / "model.json").is_file()
