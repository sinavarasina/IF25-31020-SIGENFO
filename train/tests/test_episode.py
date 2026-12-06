from pathlib import Path

import pytest

from sigenfo.game.board import Observation
from sigenfo.game.environment import load_environment
from sigenfo.game.episode import play

ENVIRONMENT = Path(__file__).resolve().parents[2] / "connect-four-pettingzoo.py"


@pytest.mark.parametrize(
    ("side", "mine", "theirs", "expected"),
    [
        ("player_0", (0, 0, 0, 0), (1, 1, 1), 1),
        ("player_1", (1, 1, 1), (0, 0, 0, 0), -1),
        ("player_0", (1, 1, 1, 2), (0, 0, 0, 0), -1),
    ],
)
def test_feedback_waits_for_learner_turn_or_terminal(
    side: str, mine: tuple[int, ...], theirs: tuple[int, ...], expected: int
) -> None:
    env = load_environment(ENVIRONMENT)()
    learner_moves, opponent_moves = iter(mine), iter(theirs)
    seen: list[tuple[float, Observation | None]] = []
    try:
        result, turns = play(
            env,
            side,
            lambda _: next(learner_moves),
            lambda _: next(opponent_moves),
            lambda reward, obs: seen.append((reward, obs)),
        )
        assert (result, turns) == (expected, len(mine) + len(theirs))
        assert len(seen) == len(mine)
        assert seen[-1] == (expected, None)
        for i, (reward, obs) in enumerate(seen[:-1], start=1):
            assert reward == 0
            assert obs is not None
            assert obs["action_mask"].any()
            assert obs["observation"][..., 0].sum() == i
            assert obs["observation"][..., 1].sum() == i + (side == "player_1")
        assert not env.agents
    finally:
        env.close()
