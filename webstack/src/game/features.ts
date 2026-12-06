import { COLS, ROWS } from './board'

export type Features = number[]

export const FEATURE_VERSION = 1

export const FEATURE_NAMES = [
  'win',
  'reply_wins',
  'open_two',
  'open_three',
  'center',
] as const

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
]

export const WINDOWS: number[][] = []

for (let row = 0; row < ROWS; row++) {
  for (let col = 0; col < COLS; col++) {
    for (const [dRow, dCol] of DIRECTIONS) {
      const endRow = row + 3 * dRow
      const endCol = col + 3 * dCol
      if (endRow < 0 || endRow >= ROWS) continue
      if (endCol < 0 || endCol >= COLS) continue
      const window: number[] = []
      for (let step = 0; step < 4; step++) {
        window.push((row + step * dRow) * COLS + col + step * dCol)
      }
      WINDOWS.push(window)
    }
  }
}

export const WINDOWS_AT: number[][][] = Array.from(
  { length: ROWS * COLS },
  (_, index) => WINDOWS.filter((window) => window.includes(index)),
)

export function landingCell(board: number[], column: number): number {
  for (let index = column + (ROWS - 1) * COLS; index >= column; index -= COLS) {
    if (board[index] === 0) return index
  }
  return -1
}

export function features(board: number[], action: number): Features {
  const cell = landingCell(board, action)
  if (cell < 0) return [0, 0, 0, 0, 0]
  const after = board.slice()
  after[cell] = 1
  const win = WINDOWS_AT[cell].some((window) =>
    window.every((index) => after[index] === 1),
  )
  let threats = 0
  if (!win) {
    for (let column = 0; column < COLS; column++) {
      if (after[column] !== 0) continue
      const reply = landingCell(after, column)
      if (reply < 0) continue
      const blocks = WINDOWS_AT[reply].some((window) =>
        window.every((index) => index === reply || after[index] === -1),
      )
      if (blocks) threats += 1
    }
  }
  let pairs = 0
  let triples = 0
  for (const [a, b, c, d] of WINDOWS) {
    const cells = [after[a], after[b], after[c], after[d]]
    if (cells.includes(-1)) continue
    const total = cells.reduce((sum, value) => sum + value, 0)
    if (total === 2) pairs += 1
    if (total === 3) triples += 1
  }
  return [
    win ? 1 : 0,
    threats / COLS,
    pairs / WINDOWS.length,
    triples / WINDOWS.length,
    1 - Math.abs(action - 3) / 3,
  ]
}
