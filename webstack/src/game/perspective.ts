import { COLS, ROWS } from './board'
import type { Board, Player } from './board'

/**
 * Papan rata 42 sel (indeks `row * 7 + col`) dari sudut pandang pelangkah:
 * 1 token sendiri, -1 token lawan, 0 kosong. Sama dengan `relative_board`
 * pada kontrak environment, sehingga fitur dapat dihitung tanpa orientasi ganda.
 */
export function relativeBoard(board: Board, mover: Player): number[] {
  const opponent: Player = mover === 1 ? 2 : 1
  const flat: number[] = []
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = board[row][col]
      flat.push(cell === mover ? 1 : cell === opponent ? -1 : 0)
    }
  }
  return flat
}
