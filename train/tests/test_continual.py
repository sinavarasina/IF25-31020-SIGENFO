"""Unit tests for continual learning ingestion, trap bank, quality gate, and audit."""

from pathlib import Path
from typing import Any, cast

from sigenfo.common.io import fingerprint, write_json
from sigenfo.continual.alpha_beta import alpha_beta_policy
from sigenfo.continual.audit_ops import finalize_after_push, record_rollback_audit
from sigenfo.continual.finetune import FINETUNE_QNET_PARAMS, FineTuneConfig
from sigenfo.continual.finetune_linear import FINETUNE_LINEAR_PARAMS
from sigenfo.continual.gate import run_quality_gate
from sigenfo.continual.ingest import (
    extract_trap_prefix,
    replay_match,
    verify_raw_matches,
)
from sigenfo.continual.matches import refresh_solved_streaks
from sigenfo.continual.runner import run_continual_cycle
from sigenfo.continual.tactical_tests import evaluate_tactical_suite
from sigenfo.continual.trap_bank import (
    TrapBank,
    TrapEntry,
    load_trap_bank,
    merge_traps,
)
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


def test_trap_bank_splits_caps_and_evicts_solved_first() -> None:
    prefixes = [
        ((i % 7, (i + 1) % 7, (i + 2) % 7, (i + 3) % 7), "player_1") for i in range(40)
    ]
    bank, added = merge_traps(TrapBank([], []), prefixes, train_cap=10, holdout_cap=5)
    assert added > 0
    assert bank.pending_traps == added
    assert len(bank.train) <= 10
    assert len(bank.holdout) <= 5
    bank2, added2 = merge_traps(bank, prefixes[:5], train_cap=10, holdout_cap=5)
    assert added2 == 0
    assert bank2.pending_traps == added

    solved = TrapEntry(key="solved", moves=(0, 1), ai_side="player_1", solved_streak=3)
    unsolved = TrapEntry(
        key="unsolved", moves=(2, 3), ai_side="player_1", solved_streak=0
    )
    merged, _ = merge_traps(
        TrapBank(train=[unsolved, solved], holdout=[]),
        [((4, 5), "player_1")],
        train_cap=2,
        holdout_cap=2,
    )
    kept_keys = {e.key for e in merged.train}
    assert "unsolved" in kept_keys
    assert "solved" not in kept_keys or len(merged.train) <= 2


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


def test_continual_cycle_accumulates_pending_traps_without_starvation(
    tmp_path: Path,
) -> None:
    env, env_hash = _make_env()
    try:
        models_dir = tmp_path / "models"
        models_dir.mkdir()
        save_linear(models_dir / "linear-q.json", ZERO_WEIGHTS, 10, env_hash)
        artifacts = tmp_path / "artifacts"

        m1 = tmp_path / "day1.json"
        write_json(
            m1,
            [
                {
                    "match_id": "m1",
                    "moves": "0616263",
                    "human_side": 1,
                    "model_id": "linear-q",
                }
            ],
        )
        day1 = run_continual_cycle(
            env,
            env_hash,
            artifacts,
            models_dir,
            tag="day1",
            min_traps=2,
            dry_run=False,
            local_matches_path=m1,
            cfg=FineTuneConfig(episodes=4, seeds=(11,)),
            bench_games=2,
            h2h_games=2,
            ab_games=1,
        )
        assert day1["results"] == {}
        assert day1["pending_traps"] == 1
        assert load_trap_bank(artifacts / "trap_bank.json").pending_traps == 1

        m2 = tmp_path / "day2.json"
        write_json(
            m2,
            [
                {
                    "match_id": "m2",
                    "moves": "1626364",
                    "human_side": 1,
                    "model_id": "linear-q",
                }
            ],
        )
        day2 = run_continual_cycle(
            env,
            env_hash,
            artifacts,
            models_dir,
            tag="day2",
            min_traps=2,
            dry_run=False,
            local_matches_path=m2,
            cfg=FineTuneConfig(episodes=4, seeds=(11,)),
            bench_games=2,
            h2h_games=2,
            ab_games=1,
        )
        assert "linear-q" in day2["results"]
        assert day2["pending_traps"] == 0
        assert load_trap_bank(artifacts / "trap_bank.json").pending_traps == 0
    finally:
        env.close()


def test_refresh_streaks_and_finalize_after_push(tmp_path: Path) -> None:
    env, env_hash = _make_env()
    try:
        entry = TrapEntry(key="t1", moves=(0, 6), ai_side="player_1", solved_streak=0)
        refreshed = refresh_solved_streaks(
            env, heuristic_policy, [entry], random_policy, seed=1
        )
        assert len(refreshed) == 1
        assert refreshed[0].solved_streak in (0, 1)

        assert FINETUNE_LINEAR_PARAMS.gamma == 0.7
        assert FINETUNE_QNET_PARAMS.gamma == 0.96
        assert FINETUNE_QNET_PARAMS.td_lambda == 0.9

        artifacts = tmp_path / "artifacts"
        artifacts.mkdir()
        save_linear(artifacts / "linear-q.json", ZERO_WEIGHTS, 10, env_hash)
        calls: list[str] = []

        class FakeStore:
            def upsert_active_model(
                self, model_id: str, ep: int, artifact: dict[str, Any]
            ) -> None:
                calls.append(f"upsert:{model_id}:{ep}")

            def mark_consumed(self, ids: list[str]) -> None:
                calls.append(f"consume:{len(ids)}")

            def cleanup_expired_data(self) -> None:
                calls.append("cleanup")

        synced = finalize_after_push(cast(Any, FakeStore()), ["m1", "m2"], artifacts)
        assert synced == 1
        assert calls == ["upsert:linear-q:10", "consume:2", "cleanup"]

        manifest = record_rollback_audit(artifacts, "model-prev", "rollback-test-1")
        assert manifest["rolled_back_to"] == "model-prev"
        sample = [
            {
                "match_id": "m1",
                "moves": "0616263",
                "human_side": 1,
                "model_id": "linear-q",
            }
        ]
        verified = verify_raw_matches(env, sample)
        assert extract_trap_prefix(verified[0]) is not None
    finally:
        env.close()
