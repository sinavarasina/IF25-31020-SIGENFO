import type { ReactNode } from 'react'
import { otherSide } from '@/game/board'
import type { Player } from '@/game/board'
import type { Status } from '@/game/session'

export type StatusBarProps = {
  status: Status
  turn: Player
  human: Player
  thinking: boolean
  opponentLabel: string
}

/** Warna chip mengikuti sisi papan: player 1 merah, player 2 kuning. */
const chipClass = (player: Player): string =>
  player === 1 ? 'chip red' : 'chip yellow'

export function StatusBar({
  status,
  turn,
  human,
  thinking,
  opponentLabel,
}: StatusBarProps) {
  const agent = otherSide(human)
  let text: ReactNode = (
    <>
      <span className={chipClass(human)} aria-hidden="true" /> Giliranmu
    </>
  )
  let note = 'Pilih kolom, lalu disc jatuh ke bawah.'

  if (status === 'win') {
    text = (
      <>
        <span className={chipClass(human)} aria-hidden="true" /> Kamu menang
      </>
    )
    note = 'Empat disc sejajar.'
  } else if (status === 'lose') {
    text = (
      <>
        <span className={chipClass(agent)} aria-hidden="true" /> AI menang
      </>
    )
    note = 'Empat disc sejajar untuk AI.'
  } else if (status === 'draw') {
    text = <>Seri</>
    note = 'Papan penuh tanpa pemenang.'
  } else if (turn === agent) {
    text = (
      <>
        <span className={chipClass(agent)} aria-hidden="true" /> AI sedang
        berpikir
      </>
    )
    note = `Lawan: ${opponentLabel}`
  }

  return (
    <div className="status" role="status" aria-live="polite">
      <div className="status-text">
        {text}
        {thinking && <span className="spinner" aria-hidden="true" />}
      </div>
      <div className="status-note">{note}</div>
    </div>
  )
}
