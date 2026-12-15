import { otherSide } from '@/game/board'
import type { Player } from '@/game/board'
import type { Status } from '@/game/session'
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
  const agent = otherSide(human)
  const skinOf = (player: Player) =>
    player === 1 ? appearance.p1Skin : appearance.p2Skin

  let activePlayer: Player | null = human
  let label = 'Giliranmu'

  if (status === 'win') {
    activePlayer = human
    label = 'Kamu menang'
  } else if (status === 'lose') {
    activePlayer = agent
    label = 'AI menang'
  } else if (status === 'draw') {
    activePlayer = null
    label = 'Seri'
  } else if (turn === agent) {
    activePlayer = agent
    label = 'AI berpikir'
  }

  return (
    <div className="status-text" role="status" aria-live="polite">
      {activePlayer !== null && (
        <DiscPiece
          player={activePlayer}
          skin={skinOf(activePlayer)}
          variant="chip"
        />
      )}
      <span>{label}</span>
      {thinking && <span className="spinner" aria-hidden="true" />}
    </div>
  )
}
