import { legalColumns } from '@/game/board'
import type { Board, Player } from '@/game/board'
import type { Features } from '@/game/features'
import { relativeBoard } from '@/game/perspective'
import { HEURISTIC_WEIGHTS, chooseColumn } from '@/game/policy'

export type OpponentKind = 'trained' | 'heuristic' | 'random'

export const OPPONENT_ORDER: readonly OpponentKind[] = [
  'trained',
  'heuristic',
  'random',
]

export const OPPONENT_LABELS: Record<OpponentKind, string> = {
  trained: 'Model terlatih',
  heuristic: 'Heuristik',
  random: 'Acak',
}

export const OPPONENT_HINTS: Record<OpponentKind, string> = {
  trained: 'Bobot hasil training linear-q di train/.',
  heuristic: 'Bobot pembanding dari evaluation/benchmark.py.',
  random: 'Kolom legal dipilih acak.',
}

export function weightsFor(
  kind: OpponentKind,
  trained: Features | null,
): Features | null {
  if (kind === 'heuristic') return HEURISTIC_WEIGHTS
  if (kind === 'trained') return trained
  return null
}

/** Satu keputusan langkah dari lawan, selalu dari sudut pandang pelangkah. */
export function opponentMove(
  kind: OpponentKind,
  board: Board,
  mover: Player,
  trained: Features | null,
  random: () => number,
): number {
  const legal = legalColumns(board)
  if (legal.length === 0) return -1
  const weights = weightsFor(kind, trained)
  if (weights === null) {
    return legal[Math.floor(random() * legal.length)]
  }
  return chooseColumn(weights, relativeBoard(board, mover), legal, random)
}
