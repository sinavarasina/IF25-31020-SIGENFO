from pathlib import Path

import pytest

from sigenfo.cli import main
from sigenfo.common.io import read_json, write_json
from sigenfo.tuning.grid import expand_grid, load_grid_file, parse_grid_item
from sigenfo.tuning.random_search import sample_random
from sigenfo.tuning.registry import get_strategy, list_strategies

ENVIRONMENT = Path(__file__).resolve().parents[2] / "connect-four-pettingzoo.py"


def test_tuning_registry_contains_grid_and_random() -> None:
    names = {s.name for s in list_strategies()}
    assert {"grid", "random"} <= names
    assert get_strategy("grid").name == "grid"
    assert get_strategy("random").name == "random"
    with pytest.raises(ValueError, match="Unknown tuning strategy"):
        get_strategy("nonexistent")


def test_random_search_is_deterministic_and_unique() -> None:
    space = {"alpha": (0.01, 0.05, 0.1), "gamma": (0.95, 0.99)}
    first = sample_random(space, trials=4, seed=7)
    second = sample_random(space, trials=4, seed=7)
    assert first == second
    assert len(first) == 4
    assert len({tuple(sorted(item.items())) for item in first}) == 4
    assert len(sample_random(space, trials=99, seed=7)) == 6


def test_grid_parsing_and_expansion(tmp_path: Path) -> None:
    assert parse_grid_item("epsilon-end=0.05,0.1") == ("epsilon_end", (0.05, 0.1))
    with pytest.raises(ValueError, match="KEY=V1,V2"):
        parse_grid_item("alpha")

    grid_file = tmp_path / "grid.json"
    write_json(grid_file, {"alpha": [0.01, 0.05], "gamma": [0.95, 0.99]})
    loaded = load_grid_file(grid_file)
    candidates = expand_grid(loaded)
    assert len(candidates) == 4
    assert candidates[0] == {"alpha": 0.01, "gamma": 0.95}
    assert candidates[-1] == {"alpha": 0.05, "gamma": 0.99}


def test_cli_tune_grid_end_to_end_and_prevalidation(tmp_path: Path) -> None:
    study_dir = tmp_path / "tune-run"
    main(
        [
            "tune",
            "grid",
            "linear-q",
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
            "5",
            "--grid",
            "alpha=0.02,0.05",
            "--grid",
            "gamma=0.95",
        ]
    )
    summary = read_json(study_dir / "study.json")
    assert summary["strategy"] == "grid"
    assert summary["scheme"] == "linear-q"
    assert "started_at" in summary and "finished_at" in summary
    assert summary["duration_seconds"] >= 0
    assert len(summary["trials"]) == 2
    assert (study_dir / "evaluation.json").is_file()
    assert summary["best_model"] == "model.json"
    assert (study_dir / "model.json").is_file()
    assert not (study_dir / "trial-001" / "evaluation.json").exists()

    bad_dir = tmp_path / "bad-tune"
    with pytest.raises(SystemExit) as exc:
        main(
            [
                "tune",
                "grid",
                "linear-q",
                "--environment",
                str(ENVIRONMENT),
                "--output",
                str(bad_dir),
                "--episodes",
                "2",
                "--checkpoint-every",
                "2",
                "--validation-games",
                "1",
                "--test-games",
                "1",
                "--grid",
                "alpa=0.05",
            ]
        )
    assert exc.value.code == 1
    assert not bad_dir.exists()
