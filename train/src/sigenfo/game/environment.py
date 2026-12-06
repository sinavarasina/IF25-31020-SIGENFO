"""Load the repository's reference PettingZoo Connect Four environment."""

from collections.abc import Callable
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from typing import cast

from pettingzoo import AECEnv

SIDES = ("player_0", "player_1")


def default_environment_path() -> Path:
    for candidate in (
        Path("../connect-four-pettingzoo.py"),
        Path("connect-four-pettingzoo.py"),
    ):
        if candidate.is_file():
            return candidate
    return Path("../connect-four-pettingzoo.py")


def load_environment(path: Path) -> Callable[[], AECEnv]:
    spec = spec_from_file_location("sigenfo_pettingzoo_reference", path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load environment: {path}")
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return cast(Callable[[], AECEnv], module.env)
