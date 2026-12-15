import { COLS, ROWS } from './board'
import type { Board, Player } from './board'

export type QNetworkLayer = {
  weight: number[][]
  bias: number[]
}

/**
 * Encode papan ke vektor 84 fitur dengan tata letak [2, 6, 7]:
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
      next[out] = i === lastIndex ? Math.tanh(sum) : Math.max(0, sum)
    }
    activation = next
  }
  return [...activation]
}

export function chooseQNetworkColumn(
  layers: readonly QNetworkLayer[],
  board: Board,
  mover: Player,
  legal: number[],
  random: () => number,
): number {
  if (legal.length === 0) return -1
  const qValues = forwardQValues(layers, encodeObservation(board, mover))
  const scored = legal.map((column) => ({ column, value: qValues[column] }))
  const best = Math.max(...scored.map((entry) => entry.value))
  const winners = scored.filter((entry) => entry.value === best)
  const pick = winners[Math.floor(random() * winners.length)]
  return pick.column
}
