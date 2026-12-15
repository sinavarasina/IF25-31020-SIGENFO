import { COL_NAMES, COLS, ROWS } from '@/game/board'
import type { Board, Coord } from '@/game/board'
import { useI18n } from '@/i18n/context'
import type { Messages } from '@/i18n/types'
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
  t: Messages,
): string => {
  const colName = COL_NAMES[col]
  if (value === 0) return t.board.cellEmpty(row + 1, colName)
  const colorId = value === 1 ? appearance.p1Color : appearance.p2Color
  return t.board.cellOccupied(row + 1, colName, t.customize.colors[colorId])
}

export function BoardGrid({
  board,
  legal,
  winCells,
  lastMove,
  appearance,
  onPlay,
}: BoardGridProps) {
  const { t } = useI18n()
  const winners = new Set(winCells.map(([row, col]) => `${row}:${col}`))

  return (
    <article className="board-wrap" aria-label={t.app.boardLabel}>
      {appearance.showColumnHints && (
        <ol className="col-peek" aria-hidden="true">
          {Array.from({ length: COLS }, (_, col) => (
            <li key={col} className={legal.includes(col) ? 'peek on' : 'peek'}>
              &#9660;
            </li>
          ))}
        </ol>
      )}

      <ol className="board" aria-label={t.app.boardLabel}>
        {Array.from({ length: ROWS }, (_, row) =>
          Array.from({ length: COLS }, (_, col) => {
            const value = board[row][col]
            const playable = legal.includes(col)
            const isWin = winners.has(`${row}:${col}`)
            const isLast =
              lastMove !== null && lastMove[0] === row && lastMove[1] === col

            return (
              <li key={`${row}:${col}`}>
                <button
                  type="button"
                  className={playable ? 'cell playable' : 'cell'}
                  disabled={!playable}
                  aria-label={cellLabel(row, col, value, appearance, t)}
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
              </li>
            )
          }),
        )}
      </ol>
    </article>
  )
}
