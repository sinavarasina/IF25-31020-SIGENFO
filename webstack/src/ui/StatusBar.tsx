import { otherSide } from '@/game/board'
import type { Player } from '@/game/board'
import type { Status } from '@/game/session'
import { useI18n } from '@/i18n/context'
import type { Appearance } from '@/theme/appearance'
import { DiscPiece } from './DiscPiece'

export type StatusBarProps = {
  status: Status
  turn: Player
  human: Player
  thinking: boolean
  appearance: Appearance
}

export function StatusBar({
  status,
  turn,
  human,
  thinking,
  appearance,
}: StatusBarProps) {
  const { t } = useI18n()
  const agent = otherSide(human)
  const skinOf = (player: Player) =>
    player === 1 ? appearance.p1Skin : appearance.p2Skin

  let activePlayer: Player | null = human
  let label = t.status.yourTurn

  if (status === 'win') {
    activePlayer = human
    label = t.status.youWin
  } else if (status === 'lose') {
    activePlayer = agent
    label = t.status.aiWin
  } else if (status === 'draw') {
    activePlayer = null
    label = t.status.draw
  } else if (turn === agent) {
    activePlayer = agent
    label = t.status.aiThinking
  }

  return (
    <output className="status-text" aria-live="polite">
      {activePlayer !== null && (
        <DiscPiece
          player={activePlayer}
          skin={skinOf(activePlayer)}
          variant="chip"
        />
      )}
      <span>{label}</span>
      {thinking && <span className="spinner" aria-hidden="true" />}
    </output>
  )
}
