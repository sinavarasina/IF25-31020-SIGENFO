import { COL_NAMES, COLS, ROWS } from '@/game/board'
import type { Board, Coord } from '@/game/board'

export type BoardGridProps = {
  board: Board
  legal: number[]
  winCells: Coord[]
  lastMove: Coord | null
  onPlay: (column: number) => void
}

const cellLabel = (row: number, col: number, value: number): string => {
  const where = `Baris ${row + 1} kolom ${COL_NAMES[col]}`
  if (value === 0) return `${where}, kosong`
  return `${where}, disc ${value === 1 ? 'merah' : 'kuning'}`
}

export function BoardGrid({
  board,
  legal,
  winCells,
  lastMove,
  onPlay,
}: BoardGridProps) {
  const winners = new Set(winCells.map(([row, col]) => `${row}:${col}`))

  return (
    <div className="board-wrap">
      <div className="col-peek" aria-hidden="true">
        {Array.from({ length: COLS }, (_, col) => (
          <div key={col} className={legal.includes(col) ? 'peek on' : 'peek'}>
            &#9660;
          </div>
        ))}
      </div>

      <div className="board" role="group" aria-label="Papan Connect 4">
        {Array.from({ length: ROWS }, (_, row) =>
          Array.from({ length: COLS }, (_, col) => {
            const value = board[row][col]
            const playable = legal.includes(col)
            const isWin = winners.has(`${row}:${col}`)
            const isLast =
              lastMove !== null && lastMove[0] === row && lastMove[1] === col

            return (
              <button
                key={`${row}:${col}`}
                type="button"
                className={playable ? 'cell playable' : 'cell'}
                disabled={!playable}
                aria-label={cellLabel(row, col, value)}
                onClick={() => onPlay(col)}
              >
                {value !== 0 && (
                  <span
                    aria-hidden="true"
                    className={[
                      'disc',
                      value === 1 ? 'red' : 'yellow',
                      isWin ? 'win' : '',
                      isLast && !isWin ? 'last' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  />
                )}
              </button>
            )
          }),
        )}
      </div>
    </div>
  )
}
