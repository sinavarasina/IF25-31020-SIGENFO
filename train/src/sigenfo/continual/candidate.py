"""Best-of-K continual candidate search and schema reload verification."""

from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Any

from pettingzoo import AECEnv

from ..common.io import read_json
from ..game.policies import PolicyFactory, linear_policy
from ..schemes.linear_q.storage import load_policy as load_lin_policy
from ..schemes.linear_q.storage import load_weights as load_lin_weights
from ..schemes.linear_q.storage import save_model as save_lin_model
from ..schemes.q_network.policy import q_network_policy
from ..schemes.q_network.storage import load_policy as load_qn_policy
from ..schemes.q_network.storage import load_weights as load_qn_weights
from ..schemes.q_network.storage import save_model as save_qn_model
from .finetune import FineTuneConfig, finetune_linear_q, finetune_q_network
from .gate import GateDecision, run_quality_gate
from .trap_bank import TrapBank


def load_hof_policies(
    hof_dir: Path, model_id: str, env_hash: str
) -> list[PolicyFactory]:
    target = hof_dir / model_id
    if not target.is_dir():
        return []
    loader = load_qn_policy if model_id == "q-network" else load_lin_policy
    policies: list[PolicyFactory] = []
    for path in sorted(target.glob("*.json")):
        try:
            policies.append(loader(path, env_hash))
        except ValueError, KeyError, OSError:
            continue
    return policies


def _save_and_verify(
    model_id: str,
    weights: Any,
    episode: int,
    env_hash: str,
    dest: Path,
) -> PolicyFactory:
    if model_id == "q-network":
        save_qn_model(dest, weights, episode, env_hash)
        return load_qn_policy(dest, env_hash)
    save_lin_model(dest, weights, episode, env_hash)
    return load_lin_policy(dest, env_hash)


def evaluate_model_update(
    env: AECEnv,
    model_id: str,
    prod_path: Path,
    bank: TrapBank,
    hof_dir: Path,
    env_hash: str,
    cfg: FineTuneConfig,
    *,
    bench_games: int = 50,
    h2h_games: int = 40,
    ab_games: int = 30,
    seed: int = 42,
) -> tuple[GateDecision, Any, int]:
    meta = read_json(prod_path)
    next_ep = int(meta.get("episode", 0)) + cfg.episodes
    hof = load_hof_policies(hof_dir, model_id, env_hash)
    if model_id == "q-network":
        qn_w = load_qn_weights(prod_path, env_hash)
        prod_pol: PolicyFactory = lambda rng, w=qn_w: q_network_policy(w, rng)  # noqa: E731
        best_weights: Any = qn_w
        run_trial = lambda s: finetune_q_network(env, qn_w, bank.train, hof, cfg, s)  # noqa: E731
    else:
        lin_w = load_lin_weights(prod_path, env_hash)
        prod_pol = lambda rng, w=lin_w: linear_policy(w, rng)  # noqa: E731
        best_weights = lin_w
        run_trial = lambda s: finetune_linear_q(env, lin_w, bank.train, hof, cfg, s)  # noqa: E731

    best_decision: GateDecision | None = None
    for idx, trial_seed in enumerate(cfg.seeds):
        cand_w = run_trial(trial_seed)
        with TemporaryDirectory() as tmp:
            cand_pol = _save_and_verify(
                model_id, cand_w, next_ep, env_hash, Path(tmp) / f"{model_id}.json"
            )
        decision = run_quality_gate(
            env,
            prod_pol,
            cand_pol,
            bank.holdout,
            hof,
            bench_games=bench_games,
            h2h_games=h2h_games,
            ab_games=ab_games,
            seed=seed + idx,
        )
        if best_decision is None or _rank_key(decision) > _rank_key(best_decision):
            best_decision = decision
            best_weights = cand_w

    assert best_decision is not None
    return best_decision, best_weights, next_ep


def _rank_key(decision: GateDecision) -> tuple[int, int, float, float, float]:
    c = decision.candidate
    return (
        int(decision.promoted),
        c.benchmark_score,
        c.holdout_score,
        c.alpha_beta_score,
        decision.h2h_vs_prod,
    )
