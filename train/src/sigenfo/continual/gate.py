"""Multi-tier (G2-G6) hard quality gate preventing production model degradation."""

from collections.abc import Sequence
from dataclasses import dataclass

from pettingzoo import AECEnv

from ..evaluation.benchmark import evaluate_policy, max_half_points, score_half_points
from ..game.policies import PolicyFactory, heuristic_policy
from .alpha_beta import alpha_beta_policy
from .matches import evaluate_traps, head_to_head
from .tactical_tests import evaluate_tactical_suite
from .trap_bank import TrapEntry


@dataclass(frozen=True)
class GateMetrics:
    tactical_passed: int
    tactical_total: int
    benchmark_score: int
    benchmark_max: int
    holdout_score: float
    alpha_beta_score: float
    hof_score: float


@dataclass(frozen=True)
class GateDecision:
    promoted: bool
    reasons: tuple[str, ...]
    prod: GateMetrics
    candidate: GateMetrics
    h2h_vs_prod: float


def _measure(
    env: AECEnv,
    policy: PolicyFactory,
    holdout: Sequence[TrapEntry],
    hof: Sequence[PolicyFactory],
    bench_games: int,
    ab_games: int,
    seed: int,
) -> GateMetrics:
    tac_ok, tac_total = evaluate_tactical_suite(env, policy, seed)
    bench_rows = evaluate_policy(env, policy, bench_games, seed)
    bench_score = score_half_points(bench_rows)
    holdout_score = evaluate_traps(env, policy, holdout, heuristic_policy, seed + 17)
    ab_score = head_to_head(env, policy, alpha_beta_policy(2), ab_games, seed + 31)
    if hof:
        hof_scores = [
            head_to_head(env, policy, ref, max(4, ab_games // 2), seed + 50 + idx)
            for idx, ref in enumerate(hof)
        ]
        hof_score = sum(hof_scores) / len(hof_scores)
    else:
        hof_score = 1.0
    return GateMetrics(
        tactical_passed=tac_ok,
        tactical_total=tac_total,
        benchmark_score=bench_score,
        benchmark_max=max_half_points(bench_games),
        holdout_score=holdout_score,
        alpha_beta_score=ab_score,
        hof_score=hof_score,
    )


def run_quality_gate(
    env: AECEnv,
    prod_policy: PolicyFactory,
    cand_policy: PolicyFactory,
    holdout_traps: Sequence[TrapEntry],
    hof_policies: Sequence[PolicyFactory],
    *,
    bench_games: int = 50,
    h2h_games: int = 40,
    ab_games: int = 30,
    ab_regression_tolerance: float = 0.10,
    seed: int = 42,
) -> GateDecision:
    prod = _measure(
        env, prod_policy, holdout_traps, hof_policies, bench_games, ab_games, seed
    )
    cand = _measure(
        env, cand_policy, holdout_traps, hof_policies, bench_games, ab_games, seed
    )
    h2h = head_to_head(env, cand_policy, prod_policy, h2h_games, seed + 99)
    reasons: list[str] = []
    if cand.tactical_passed < cand.tactical_total:
        reasons.append(
            f"G2 tactical failed ({cand.tactical_passed}/{cand.tactical_total})"
        )
    if cand.benchmark_score < prod.benchmark_score:
        reasons.append(
            f"G3 benchmark regressed ({cand.benchmark_score} < {prod.benchmark_score})"
        )
    if holdout_traps and cand.holdout_score + 1e-9 < prod.holdout_score:
        reasons.append(
            f"G4 holdout regressed ({cand.holdout_score:.3f}"
            f" < {prod.holdout_score:.3f})"
        )
    if h2h + 1e-9 < 0.50:
        reasons.append(f"G5 h2h below 50% ({h2h:.3f})")
    if hof_policies and cand.hof_score + 1e-9 < prod.hof_score:
        reasons.append(
            f"G5 HoF regressed ({cand.hof_score:.3f} < {prod.hof_score:.3f})"
        )
    if cand.alpha_beta_score + 1e-9 < prod.alpha_beta_score - ab_regression_tolerance:
        reasons.append(
            f"G6 alpha-beta regressed ({cand.alpha_beta_score:.3f}"
            f" < {prod.alpha_beta_score:.3f} - {ab_regression_tolerance:.2f})"
        )
    improved = (
        cand.benchmark_score > prod.benchmark_score
        or (holdout_traps and cand.holdout_score > prod.holdout_score + 1e-6)
        or cand.alpha_beta_score > prod.alpha_beta_score + 1e-6
        or h2h > 0.52
    )
    if not improved:
        reasons.append("G5 no strict improvement over current champion")
    return GateDecision(
        promoted=not reasons,
        reasons=tuple(reasons),
        prod=prod,
        candidate=cand,
        h2h_vs_prod=h2h,
    )
