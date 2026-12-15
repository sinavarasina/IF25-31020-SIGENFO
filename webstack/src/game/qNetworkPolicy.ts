import type { Board, Player } from './board'
import { relativeBoard } from './perspective'
import { tacticalActionFeatures } from './qNetworkFeatures'

export type QNetworkLayer = {
  weight: number[][]
  bias: number[]
}

export function forwardQValue(
  layers: readonly QNetworkLayer[],
  input: readonly number[],
): number {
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
      next[out] = i === lastIndex ? sum : Math.max(0, sum)
    }
    activation = next
  }
  return activation[0]
}

export function chooseQNetworkColumn(
  layers: readonly QNetworkLayer[],
  board: Board,
  mover: Player,
  legal: number[],
  random: () => number,
): number {
  if (legal.length === 0) return -1
  const rel = relativeBoard(board, mover)
  const scored = legal.map((column) => ({
    column,
    value: forwardQValue(layers, tacticalActionFeatures(rel, column)),
  }))
  const best = Math.max(...scored.map((entry) => entry.value))
  const winners = scored.filter((entry) => entry.value === best)
  const pick = winners[Math.floor(random() * winners.length)]
  return pick.column
}
