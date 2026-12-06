"""Pure JSON, JSONL, and file fingerprint helpers."""

import json
from hashlib import sha256
from pathlib import Path
from typing import Any, TextIO


def fingerprint(path: Path) -> str:
    return sha256(path.read_bytes()).hexdigest()


def read_json(path: Path) -> dict[str, Any]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError(f"Expected JSON object in {path}")
    return data


def write_json(path: Path, data: object) -> None:
    path.write_text(
        json.dumps(data, indent=2, allow_nan=False) + "\n", encoding="utf-8"
    )


def log_row(stream: TextIO, data: object) -> None:
    stream.write(json.dumps(data, allow_nan=False) + "\n")
