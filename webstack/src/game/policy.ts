import { features } from './features'
import type { Features } from './features'

/** Bobot pembanding di `evaluation/benchmark.py`, dipakai apa adanya. */
export const HEURISTIC_WEIGHTS: Features = [10, -8, 0.5, 2, 0.2]

export function score(weights: Features, values: Features): number {
  return weights.reduce(
    (total, weight, index) => total + weight * values[index],
    0,
  )
}

/**
 * Skor semua kolom legal, ambil yang tertinggi, dan pilih seragam di antara
 * nilai yang seri. Sama dengan `policy.choose` saat epsilon = 0.
 */
export function chooseColumn(
  weights: Features,
  board: number[],
  legal: number[],
  random: () => number,
): number {
  if (legal.length === 0) return -1
  const scored = legal.map((column) => ({
    column,
    value: score(weights, features(board, column)),
  }))
  const best = Math.max(...scored.map((entry) => entry.value))
  const winners = scored.filter((entry) => entry.value === best)
  const pick = winners[Math.floor(random() * winners.length)]
  return pick.column
}
