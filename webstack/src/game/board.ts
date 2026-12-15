export const ROWS = 6
export const COLS = 7

export type Cell = 0 | 1 | 2
export type Board = Cell[][]
export type Coord = [number, number]
export type Player = 1 | 2

export const COL_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const

/** Sisi lawan dari `player`; dipakai untuk giliran dan penentuan warna. */
export const otherSide = (player: Player): Player => (player === 1 ? 2 : 1)

const DIRECTIONS: Coord[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
]

export function createBoard(): Board {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(0))
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.slice() as Cell[])
}

export function landingRow(board: Board, col: number): number {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row][col] === 0) return row
  }
  return -1
}

export function applyMove(
  board: Board,
  col: number,
  player: Player,
): { board: Board; row: number } | null {
  const row = landingRow(board, col)
  if (row < 0) return null
  const next = cloneBoard(board)
  next[row][col] = player
  return { board: next, row }
}

export function legalColumns(board: Board): number[] {
  const columns: number[] = []
  for (let col = 0; col < COLS; col++) {
    if (board[0][col] === 0) columns.push(col)
  }
  return columns
}

export function isFull(board: Board): boolean {
  return board.every((row) => row.every((cell) => cell !== 0))
}

export function findWin(
  board: Board,
): { player: Player; cells: Coord[] } | null {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const player = board[row][col]
      if (player === 0) continue
      for (const [dRow, dCol] of DIRECTIONS) {
        const cells: Coord[] = [[row, col]]
        for (let step = 1; step < 4; step++) {
          const nextRow = row + dRow * step
          const nextCol = col + dCol * step
          if (nextRow < 0 || nextRow >= ROWS) break
          if (nextCol < 0 || nextCol >= COLS) break
          if (board[nextRow][nextCol] !== player) break
          cells.push([nextRow, nextCol])
        }
        if (cells.length === 4) return { player, cells }
      }
    }
  }
  return null
}
