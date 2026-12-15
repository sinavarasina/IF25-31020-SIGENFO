import { COLS, ROWS } from './board'
import type { Board, Player } from './board'
import { relativeBoard } from './perspective'
import {
  Q_NETWORK_FEATURE_MODE_RAW,
  tacticalActionFeatures,
} from './qNetworkFeatures'

export type QNetworkLayer = {
  weight: number[][]
  bias: number[]
}

export type QNetworkOutputActivation = 'linear' | 'tanh'
export type QNetworkFeatureMode = 'tactical-v1' | 'raw-board'

/**
 * Encode papan ke vektor 84 fitur dengan tata letak [2, 6, 7] (mode raw-board):
 * channel 0 = token pelangkah aktif, channel 1 = token lawan.
 */
export function encodeObservation(board: Board, mover: Player): number[] {
  const opponent: Player = mover === 1 ? 2 : 1
  const planeSize = ROWS * COLS
  const input = new Array<number>(2 * planeSize).fill(0)
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = board[row][col]
      const idx = row * COLS + col
      if (cell === mover) input[idx] = 1
      else if (cell === opponent) input[planeSize + idx] = 1
    }
  }
  return input
}

export function forwardQValues(
  layers: readonly QNetworkLayer[],
  input: readonly number[],
  outputActivation: QNetworkOutputActivation = 'linear',
): number[] {
  let activation: readonly number[] = input
  const lastIndex = layers.length - 1
  for (let i = 0; i < layers.length; i++) {
    const { weight, bias } = layers[i]
    const next = new Array<number>(bias.length)
    for (let out = 0; out < bias.length; out++) {
      const row = weight[out]
      let sum = bias[out]
      for (let j = 0; j < activation.length; j++) {
        sum += row[j] * activation[j]
      }
      if (i === lastIndex) {
        next[out] = outputActivation === 'tanh' ? Math.tanh(sum) : sum
      } else {
        next[out] = Math.max(0, sum)
      }
    }
    activation = next
  }
  return [...activation]
}

export function chooseQNetworkColumn(
  layers: readonly QNetworkLayer[],
  featureMode: QNetworkFeatureMode,
  outputActivation: QNetworkOutputActivation,
  board: Board,
  mover: Player,
  legal: number[],
  random: () => number,
): number {
  if (legal.length === 0) return -1
  let scored: { column: number; value: number }[]
  if (featureMode === Q_NETWORK_FEATURE_MODE_RAW) {
    const qValues = forwardQValues(
      layers,
      encodeObservation(board, mover),
      outputActivation,
    )
    scored = legal.map((column) => ({ column, value: qValues[column] }))
  } else {
    const rel = relativeBoard(board, mover)
    scored = legal.map((column) => ({
      column,
      value: forwardQValues(
        layers,
        tacticalActionFeatures(rel, column),
        outputActivation,
      )[0],
    }))
  }
  const best = Math.max(...scored.map((entry) => entry.value))
  const winners = scored.filter((entry) => entry.value === best)
  const pick = winners[Math.floor(random() * winners.length)]
  return pick.column
}
