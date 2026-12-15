import { COL_NAMES, COLS, ROWS } from '@/game/board'
import type { Board, Coord } from '@/game/board'
import { discColorLabel } from '@/theme/appearance'
import type { Appearance } from '@/theme/appearance'
import { DiscPiece } from './DiscPiece'

export type BoardGridProps = {
  board: Board
  legal: number[]
  winCells: Coord[]
  lastMove: Coord | null
  appearance: Appearance
  onPlay: (column: number) => void
}

const cellLabel = (
  row: number,
  col: number,
  value: number,
  appearance: Appearance,
): string => {
  const where = `Baris ${row + 1} kolom ${COL_NAMES[col]}`
  if (value === 0) return `${where}, kosong`
  const color =
    value === 1
      ? discColorLabel(appearance.p1Color)
      : discColorLabel(appearance.p2Color)
  return `${where}, kepingan ${color}`
}

export function BoardGrid({
  board,
  legal,
  winCells,
  lastMove,
  appearance,
  onPlay,
}: BoardGridProps) {
  const winners = new Set(winCells.map(([row, col]) => `${row}:${col}`))

  return (
    <div className="board-wrap">
      {appearance.showColumnHints && (
        <div className="col-peek" aria-hidden="true">
          {Array.from({ length: COLS }, (_, col) => (
            <div key={col} className={legal.includes(col) ? 'peek on' : 'peek'}>
              &#9660;
            </div>
          ))}
        </div>
      )}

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
                aria-label={cellLabel(row, col, value, appearance)}
                onClick={() => onPlay(col)}
              >
                {value !== 0 && (
                  <DiscPiece
                    player={value}
                    skin={value === 1 ? appearance.p1Skin : appearance.p2Skin}
                    win={isWin}
                    last={isLast}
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
