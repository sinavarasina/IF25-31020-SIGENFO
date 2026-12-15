"""Continual learning, trap curation, quality gating, and PostgreSQL sync."""

from .gate import GateDecision, GateMetrics, run_quality_gate
from .ingest import VerifiedMatch, extract_trap_prefix, replay_match
from .trap_bank import TrapBank, TrapEntry, load_trap_bank, merge_traps, save_trap_bank

__all__ = [
    "GateDecision",
    "GateMetrics",
    "TrapBank",
    "TrapEntry",
    "VerifiedMatch",
    "extract_trap_prefix",
    "load_trap_bank",
    "merge_traps",
    "replay_match",
    "run_quality_gate",
    "save_trap_bank",
]
