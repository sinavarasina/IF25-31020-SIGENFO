import { COL_NAMES } from '@/game/board'
import type { Player } from '@/game/board'
import type { MoveRecord } from '@/game/session'
import type { Appearance } from '@/theme/appearance'
import { DiscPiece } from './DiscPiece'

export type MoveLogListProps = {
  moves: MoveRecord[]
  human: Player
  name: string
  appearance: Appearance
}

export function MoveLogList({
  moves,
  human,
  name,
  appearance,
}: MoveLogListProps) {
  if (moves.length === 0) {
    return <p className="empty">Belum ada langkah.</p>
  }

  return (
    <ol className="log">
      {moves
        .slice()
        .reverse()
        .map((move) => (
          <li key={move.id}>
            <DiscPiece
              player={move.player}
              skin={move.player === 1 ? appearance.p1Skin : appearance.p2Skin}
              variant="chip"
            />
            <span>{move.player === human ? name.trim() || 'Kamu' : 'AI'}</span>
            <span className="spacer">
              Kolom <span className="col">{COL_NAMES[move.column]}</span>
            </span>
          </li>
        ))}
    </ol>
  )
}
