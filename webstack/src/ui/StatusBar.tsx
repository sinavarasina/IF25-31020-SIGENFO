import type { ReactNode } from 'react'
import type { Player } from '@/game/board'
import type { Status } from '@/game/session'

export type StatusBarProps = {
  status: Status
  turn: Player
  thinking: boolean
  opponentLabel: string
}

export function StatusBar({
  status,
  turn,
  thinking,
  opponentLabel,
}: StatusBarProps) {
  let text: ReactNode = (
    <>
      <span className="chip red" aria-hidden="true" /> Giliranmu
    </>
  )
  let note = 'Pilih kolom, lalu disc jatuh ke bawah.'

  if (status === 'win') {
    text = (
      <>
        <span className="chip red" aria-hidden="true" /> Kamu menang
      </>
    )
    note = 'Empat disc sejajar.'
  } else if (status === 'lose') {
    text = (
      <>
        <span className="chip yellow" aria-hidden="true" /> AI menang
      </>
    )
    note = 'Empat disc sejajar untuk AI.'
  } else if (status === 'draw') {
    text = <>Seri</>
    note = 'Papan penuh tanpa pemenang.'
  } else if (turn === 2) {
    text = (
      <>
        <span className="chip yellow" aria-hidden="true" /> AI sedang berpikir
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
