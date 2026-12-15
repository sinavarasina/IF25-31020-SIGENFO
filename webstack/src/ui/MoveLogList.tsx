import { COL_NAMES } from '@/game/board'
import type { Player } from '@/game/board'
import type { MoveRecord } from '@/game/session'
import { useI18n } from '@/i18n/context'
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
  const { t } = useI18n()

  if (moves.length === 0) {
    return <p className="empty">{t.stats.emptyLog}</p>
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
            <span>
              {move.player === human ? name.trim() || t.app.you : t.app.ai}
            </span>
            <span className="spacer">
              {t.stats.columnPrefix}{' '}
              <span className="col">{COL_NAMES[move.column]}</span>
            </span>
          </li>
        ))}
    </ol>
  )
}
