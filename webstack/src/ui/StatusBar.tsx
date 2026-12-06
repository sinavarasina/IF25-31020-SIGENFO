import type { ReactNode } from 'react'
import type { Status } from '@/game/session'

export type StatusBarProps = {
  status: Status
  turn: number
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
      <span className="chip red" /> Giliranmu
    </>
  )
  let note = 'Pilih kolom, lalu disc jatuh ke bawah.'

  if (status === 'win') {
    text = (
      <>
        <span className="chip red" /> Kamu menang
      </>
    )
    note = 'Empat disc sejajar.'
  } else if (status === 'lose') {
    text = (
      <>
        <span className="chip yellow" /> AI menang
      </>
    )
    note = 'Empat disc sejajar untuk AI.'
  } else if (status === 'draw') {
    text = <>Seri</>
    note = 'Papan penuh tanpa pemenang.'
  } else if (turn === 2) {
    text = (
      <>
        <span className="chip yellow" /> AI sedang berpikir
      </>
    )
    note = `Lawan: ${opponentLabel}`
  }

  return (
    <div className="status">
      <div className="status-text">
        {text}
        {thinking && <span className="spinner" />}
      </div>
      <div className="status-note">{note}</div>
    </div>
  )
}
