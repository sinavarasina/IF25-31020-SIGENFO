import { legalColumns } from '@/game/board'
import type { Board, Player } from '@/game/board'
import { relativeBoard } from '@/game/perspective'
import { HEURISTIC_WEIGHTS, chooseColumn } from '@/game/policy'
import { chooseQNetworkColumn } from '@/game/qNetworkPolicy'
import type { ModelArtifact } from '@/model/artifact'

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
  trained: 'Model hasil training (linear-q atau q-network) di train/.',
  heuristic: 'Bobot pembanding dari evaluation/benchmark.py.',
  random: 'Kolom legal dipilih acak.',
}

/** Satu keputusan langkah dari lawan, selalu dari sudut pandang pelangkah. */
export function opponentMove(
  kind: OpponentKind,
  board: Board,
  mover: Player,
  trained: ModelArtifact | null,
  random: () => number,
): number {
  const legal = legalColumns(board)
  if (legal.length === 0) return -1
  if (kind === 'heuristic') {
    return chooseColumn(
      HEURISTIC_WEIGHTS,
      relativeBoard(board, mover),
      legal,
      random,
    )
  }
  if (kind === 'trained' && trained !== null) {
    if (trained.scheme === 'q-network') {
      return chooseQNetworkColumn(
        trained.layers,
        trained.featureMode,
        trained.outputActivation,
        board,
        mover,
        legal,
        random,
      )
    }
    return chooseColumn(
      trained.weights,
      relativeBoard(board, mover),
      legal,
      random,
    )
  }
  return legal[Math.floor(random() * legal.length)]
}
