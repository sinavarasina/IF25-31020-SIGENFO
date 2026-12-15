"""Unit tests for continual learning ingestion, trap bank, quality gate, and audit."""

from pathlib import Path

from sigenfo.common.io import fingerprint, write_json
from sigenfo.continual.alpha_beta import alpha_beta_policy
from sigenfo.continual.audit_ops import record_rollback_audit
from sigenfo.continual.finetune import FineTuneConfig
from sigenfo.continual.gate import run_quality_gate
from sigenfo.continual.ingest import (
    extract_trap_prefix,
    replay_match,
    verify_raw_matches,
)
from sigenfo.continual.runner import run_continual_cycle
from sigenfo.continual.tactical_tests import evaluate_tactical_suite
from sigenfo.continual.trap_bank import TrapBank, merge_traps
from sigenfo.game.environment import default_environment_path, load_environment
from sigenfo.game.policies import heuristic_policy, random_policy
from sigenfo.schemes.linear_q.params import ZERO_WEIGHTS
from sigenfo.schemes.linear_q.storage import save_model as save_linear

ENV_PATH = Path(__file__).resolve().parents[2] / "connect-four-pettingzoo.py"


def _make_env():
    path = ENV_PATH if ENV_PATH.is_file() else default_environment_path()
    return load_environment(path)(), fingerprint(path)


def test_replay_verifies_valid_and_rejects_illegal() -> None:
    env, _ = _make_env()
    try:
        assert replay_match(env, (0, 6, 1, 6, 2, 6, 3), human_side=1) == "win"
        assert replay_match(env, (0, 6, 1, 6, 2, 6, 3), human_side=2) == "lose"
        assert replay_match(env, (0, 6, 1, 6, 2), human_side=1) is None
        assert replay_match(env, (0, 6, 1, 6, 2, 6, 3, 4), human_side=1) is None
    finally:
        env.close()


def test_trap_bank_splits_and_caps() -> None:
    prefixes = [
        ((i % 7, (i + 1) % 7, (i + 2) % 7, (i + 3) % 7), "player_1") for i in range(40)
    ]
    bank, added = merge_traps(TrapBank([], []), prefixes, train_cap=10, holdout_cap=5)
    assert added > 0
    assert len(bank.train) <= 10
    assert len(bank.holdout) <= 5
    bank2, added2 = merge_traps(bank, prefixes[:5], train_cap=10, holdout_cap=5)
    assert added2 == 0
    assert len(bank2.train) <= 10


def test_tactical_suite_and_quality_gate_rejects_degraded_model() -> None:
    env, _ = _make_env()
    try:
        ok, total = evaluate_tactical_suite(env, alpha_beta_policy(2))
        assert ok == total
        decision = run_quality_gate(
            env,
            prod_policy=heuristic_policy,
            cand_policy=random_policy,
            holdout_traps=[],
            hof_policies=[],
            bench_games=4,
            h2h_games=4,
            ab_games=2,
            seed=7,
        )
        assert not decision.promoted
        assert any("G2 tactical" in r or "G3 benchmark" in r for r in decision.reasons)
    finally:
        env.close()


def test_continual_cycle_dry_run_and_rollback_audit(tmp_path: Path) -> None:
    env, env_hash = _make_env()
    try:
        models_dir = tmp_path / "models"
        models_dir.mkdir()
        save_linear(models_dir / "linear-q.json", ZERO_WEIGHTS, 10, env_hash)
        matches_path = tmp_path / "matches.json"
        write_json(
            matches_path,
            [
                {
                    "match_id": "m1",
                    "moves": "0616263",
                    "human_side": 1,
                    "model_id": "linear-q",
                }
            ],
        )
        sample = [
            {
                "match_id": "m1",
                "moves": "0616263",
                "human_side": 1,
                "model_id": "linear-q",
            }
        ]
        verified = verify_raw_matches(env, sample)
        assert len(verified) == 1
        assert extract_trap_prefix(verified[0]) is not None
        artifacts = tmp_path / "artifacts"
        summary = tmp_path / "summary.md"
        report = run_continual_cycle(
            env,
            env_hash,
            artifacts,
            models_dir,
            tag="model-test-1",
            min_traps=1,
            dry_run=True,
            local_matches_path=matches_path,
            summary_out=summary,
            cfg=FineTuneConfig(episodes=6, seeds=(11,)),
            bench_games=2,
            h2h_games=2,
            ab_games=1,
        )
        assert report["ingested"] == 1
        assert not report["promoted"]
        assert summary.is_file()
        save_linear(artifacts / "linear-q.json", ZERO_WEIGHTS, 10, env_hash)
        manifest = record_rollback_audit(artifacts, "model-prev", "rollback-test-1")
        assert manifest["rolled_back_to"] == "model-prev"
        assert (artifacts / "history.jsonl").is_file()
        changelog = (artifacts / "CHANGELOG.md").read_text(encoding="utf-8")
        assert "rollback-test-1" in changelog and "model-prev" in changelog
    finally:
        env.close()
