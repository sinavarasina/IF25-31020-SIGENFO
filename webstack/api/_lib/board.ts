export const ROWS = 6
export const COLS = 7

const DIRECTIONS: readonly [number, number][] = [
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
      if (endRow < 0 || endRow >= ROWS || endCol < 0 || endCol >= COLS) continue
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
  (_, idx) => WINDOWS.filter((window) => window.includes(idx)),
)

export function landingCell(board: readonly number[], col: number): number {
  for (let idx = col + (ROWS - 1) * COLS; idx >= col; idx -= COLS) {
    if (board[idx] === 0) return idx
  }
  return -1
}

export function legalColumns(board: readonly number[]): number[] {
  const cols: number[] = []
  for (let col = 0; col < COLS; col++) {
    if (board[col] === 0) cols.push(col)
  }
  return cols
}

export function relativeBoard(
  board: readonly number[],
  mover: 1 | 2,
): number[] {
  return board.map((cell) => (cell === 0 ? 0 : cell === mover ? 1 : -1))
}

export function isWinAtCell(
  board: readonly number[],
  cell: number,
  player: number,
): boolean {
  return WINDOWS_AT[cell].some((w) => w.every((idx) => board[idx] === player))
}

export function linearFeatures(
  board: readonly number[],
  action: number,
): number[] {
  const cell = landingCell(board, action)
  if (cell < 0) return [0, 0, 0, 0, 0]
  const after = board.slice()
  after[cell] = 1
  const win = isWinAtCell(after, cell, 1)
  let threats = 0
  if (!win) {
    for (let col = 0; col < COLS; col++) {
      if (after[col] !== 0) continue
      const reply = landingCell(after, col)
      if (reply < 0) continue
      const blocks = WINDOWS_AT[reply].some((w) =>
        w.every((idx) => idx === reply || after[idx] === -1),
      )
      if (blocks) threats += 1
    }
  }
  let pairs = 0
  let triples = 0
  for (const [a, b, c, d] of WINDOWS) {
    const cells = [after[a], after[b], after[c], after[d]]
    if (cells.includes(-1)) continue
    const total = cells[0] + cells[1] + cells[2] + cells[3]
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
