from pathlib import Path
from random import Random

import pytest

from sigenfo.common.io import read_json, write_json
from sigenfo.game.features import FEATURE_NAMES
from sigenfo.schemes.linear_q.params import LinearQParams, parse_params
from sigenfo.schemes.linear_q.storage import save_model
from sigenfo.schemes.registry import get_scheme, list_schemes, load_model_policy


def test_registry_contains_linear_q_and_rejects_unknown() -> None:
    names = {scheme.name for scheme in list_schemes()}
    assert "linear-q" in names
    assert get_scheme("linear-q").name == "linear-q"
    with pytest.raises(ValueError, match="Unknown training scheme"):
        get_scheme("nonexistent-scheme")


def test_parse_params_merges_defaults_and_rejects_unknown_keys() -> None:
    params = parse_params({"alpha": 0.02})
    assert params == LinearQParams(alpha=0.02)
    with pytest.raises(ValueError, match="Unknown linear-q parameter"):
        parse_params({"alpa": 0.02})
    with pytest.raises(ValueError, match="alpha"):
        parse_params({"alpha": 0.0})


def test_load_model_policy_detects_scheme_and_legacy_models(tmp_path: Path) -> None:
    model_path = tmp_path / "model.json"
    weights = (1.0, -1.0, 0.2, 0.5, 0.1)
    assert len(weights) == len(FEATURE_NAMES)
    save_model(model_path, weights, episode=10, env_hash="abc123")
    scheme, factory = load_model_policy(model_path, env_hash="abc123")
    assert scheme.name == "linear-q"
    assert callable(factory(Random(0)))

    legacy = read_json(model_path)
    legacy.pop("scheme")
    legacy_path = tmp_path / "legacy.json"
    write_json(legacy_path, legacy)
    legacy_scheme, _ = load_model_policy(legacy_path, env_hash="abc123")
    assert legacy_scheme.name == "linear-q"
