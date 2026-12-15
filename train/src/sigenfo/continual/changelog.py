"""Human-readable CHANGELOG.md writer and GitHub Actions summary formatter."""

from pathlib import Path
from typing import Any

CHANGELOG_HEADER = (
    "# Model Artifacts Changelog\n\n"
    "Automated audit trail of promoted and rolled-back Connect 4 RL models.\n\n"
)


def prepend_changelog_entry(path: Path, entry_markdown: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_file():
        existing = path.read_text(encoding="utf-8")
        body = (
            existing[len(CHANGELOG_HEADER) :]
            if existing.startswith(CHANGELOG_HEADER)
            else existing
        )
    else:
        body = ""
    path.write_text(f"{CHANGELOG_HEADER}{entry_markdown}\n{body}", encoding="utf-8")


def format_promote_changelog(
    tag: str,
    timestamp: str,
    ingested: int,
    new_traps: int,
    results: dict[str, dict[str, Any]],
) -> str:
    lines = [
        f"## {tag} ({timestamp[:10]})",
        "",
        f"- Event: `promote` | Matches: `{ingested}` | New traps: `{new_traps}`",
    ]
    for model_id, info in results.items():
        if not info.get("promoted"):
            continue
        p, c = info["prod"], info["candidate"]
        bench = f"{p['benchmark_score']} -> {c['benchmark_score']}/{c['benchmark_max']}"
        lines.append(
            f"- `{model_id}` ep `{info['episode']}`: bench `{bench}`, "
            f"holdout `{p['holdout_score']:.2f} -> {c['holdout_score']:.2f}`, "
            f"h2h `{info['h2h_vs_prod']:.2%}`"
        )
    return "\n".join(lines) + "\n"


def format_rollback_changelog(
    tag: str, timestamp: str, target_ref: str, parent_tag: str | None
) -> str:
    return (
        f"## {tag} ({timestamp[:10]})\n\n"
        f"- Event: `rollback`\n"
        f"- Restored ref: `{target_ref}`\n"
        f"- Replaced tag: `{parent_tag or 'none'}`\n"
    )


def format_step_summary(
    tag: str,
    dry_run: bool,
    ingested: int,
    new_traps: int,
    results: dict[str, dict[str, Any]],
) -> str:
    mode = "DRY RUN" if dry_run else "LIVE"
    lines = [
        f"## Nightly Continual Learning Summary ({mode})",
        "",
        f"- Tag: `{tag}`",
        f"- Verified matches ingested: `{ingested}`",
        f"- New unique traps curated: `{new_traps}`",
        "",
        "| Model | Status | Bench | Holdout | AlphaBeta | H2H | Notes |",
        "| :--- | :--- | :---: | :---: | :---: | :---: | :--- |",
    ]
    for model_id, info in results.items():
        p, c = info["prod"], info["candidate"]
        status = "PROMOTED" if info["promoted"] else "REJECTED"
        notes = "; ".join(info["reasons"]) if info["reasons"] else "All 5 gates passed"
        bench_txt = (
            f"{p['benchmark_score']} -> {c['benchmark_score']}/{c['benchmark_max']}"
        )
        lines.append(
            f"| `{model_id}` | **{status}** | {bench_txt} | "
            f"{p['holdout_score']:.2f} -> {c['holdout_score']:.2f} | "
            f"{p['alpha_beta_score']:.2f} -> {c['alpha_beta_score']:.2f} | "
            f"{info['h2h_vs_prod']:.2%} | {notes} |"
        )
    return "\n".join(lines) + "\n"
