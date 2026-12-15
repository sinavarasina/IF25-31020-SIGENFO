import {
  COLS,
  ROWS,
  isWinAtCell,
  landingCell,
  legalColumns,
  linearFeatures,
  relativeBoard,
} from './board.js'
import { tacticalFeatures } from './tactical.js'

export type MatchOutcome = 'win' | 'lose' | 'draw'

type QLayer = { weight: number[][]; bias: number[] }

function forwardQNetwork(
  layers: readonly QLayer[],
  input: readonly number[],
): number {
  let act: readonly number[] = input
  const last = layers.length - 1
  for (let i = 0; i < layers.length; i++) {
    const { weight, bias } = layers[i]
    const next = new Array<number>(bias.length)
    for (let out = 0; out < bias.length; out++) {
      const row = weight[out]
      let sum = bias[out]
      for (let j = 0; j < act.length; j++) sum += row[j] * act[j]
      next[out] = i === last ? sum : Math.max(0, sum)
    }
    act = next
  }
  return act[0]
}

function bestColumnsFor(
  artifact: Record<string, unknown>,
  relBoard: readonly number[],
  legal: readonly number[],
): number[] {
  const isQNet = artifact.scheme === 'q-network'
  const layers = isQNet ? (artifact.layers as QLayer[]) : null
  const weights = !isQNet ? (artifact.weights as number[]) : null
  const scored = legal.map((col) => {
    if (layers) {
      return {
        col,
        val: forwardQNetwork(layers, tacticalFeatures(relBoard, col)),
      }
    }
    const feats = linearFeatures(relBoard, col)
    const val = (weights ?? []).reduce((s, w, idx) => s + w * feats[idx], 0)
    return { col, val }
  })
  const best = Math.max(...scored.map((entry) => entry.val))
  return scored
    .filter((entry) => Math.abs(entry.val - best) <= 1e-6)
    .map((entry) => entry.col)
}

export function verifyMatchWithPolicy(
  moves: readonly number[],
  humanSide: 1 | 2,
  artifact: Record<string, unknown>,
): { valid: true; outcome: MatchOutcome } | { valid: false; reason: string } {
  if (moves.length < 7 || moves.length > ROWS * COLS) {
    return { valid: false, reason: 'invalid_move_count' }
  }
  const board = new Array<number>(ROWS * COLS).fill(0)
  let winner: 1 | 2 | null = null
  for (let ply = 0; ply < moves.length; ply++) {
    if (winner !== null) return { valid: false, reason: 'moves_after_terminal' }
    const col = moves[ply]
    if (!Number.isInteger(col) || col < 0 || col >= COLS) {
      return { valid: false, reason: 'out_of_range_column' }
    }
    const mover: 1 | 2 = ply % 2 === 0 ? 1 : 2
    const legal = legalColumns(board)
    if (!legal.includes(col)) return { valid: false, reason: 'illegal_column' }
    if (mover !== humanSide) {
      const allowed = bestColumnsFor(
        artifact,
        relativeBoard(board, mover),
        legal,
      )
      if (!allowed.includes(col)) {
        return { valid: false, reason: 'ai_move_mismatch' }
      }
    }
    const cell = landingCell(board, col)
    board[cell] = mover
    if (isWinAtCell(board, cell, mover)) winner = mover
  }
  if (winner !== null) {
    return { valid: true, outcome: winner === humanSide ? 'win' : 'lose' }
  }
  if (legalColumns(board).length === 0) return { valid: true, outcome: 'draw' }
  return { valid: false, reason: 'match_not_terminal' }
}
