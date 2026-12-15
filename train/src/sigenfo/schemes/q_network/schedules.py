"""Exploration, cosine learning-rate, and temperature schedules for Q-network."""

from math import cos, pi

from .params import QNetworkParams


def epsilon_at(params: QNetworkParams, episode: int, total_episodes: int) -> float:
    if params.epsilon_start == params.epsilon_end:
        return params.epsilon_end
    target_steps = max(1, int(total_episodes * 0.85))
    step = min(max(0, episode - 1), target_steps)
    if params.epsilon_end == 0.0:
        return params.epsilon_start * (1.0 - step / target_steps)
    ratio = params.epsilon_end / params.epsilon_start
    return max(
        params.epsilon_end,
        params.epsilon_start * (ratio ** (step / target_steps)),
    )


def cosine_lr_at(params: QNetworkParams, episode: int, total_episodes: int) -> float:
    progress = min(1.0, max(0.0, (episode - 1) / max(1, total_episodes - 1)))
    min_lr = params.lr * params.lr_min_ratio
    return min_lr + 0.5 * (params.lr - min_lr) * (1.0 + cos(pi * progress))


def temperature_at(params: QNetworkParams, episode: int, total_episodes: int) -> float:
    if params.temperature <= 0.0:
        return 0.0
    progress = min(1.0, max(0.0, (episode - 1) / max(1, total_episodes - 1)))
    floor = max(0.05, params.temperature * 0.1)
    return floor + (params.temperature - floor) * (1.0 - progress)
