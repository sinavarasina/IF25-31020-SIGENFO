"""Training defaults and independent random streams."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    episodes: int = 5000
    checkpoint_every: int = 500
    validation_games: int = 20
    test_games: int = 50
    alpha: float = 0.05
    gamma: float = 0.99
    epsilon_start: float = 1.0
    epsilon_end: float = 0.05
    seed: int = 42


def epsilon_at(settings: Settings, episode: int) -> float:
    progress = (episode - 1) / max(1, settings.episodes - 1)
    return settings.epsilon_start + progress * (
        settings.epsilon_end - settings.epsilon_start
    )
