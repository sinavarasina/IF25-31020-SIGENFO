import { useEffect } from 'react'
import { RESULT_TITLE } from '@/game/session'
import type { GameResult, Stats } from '@/game/session'

export type ResultModalProps = {
  result: GameResult
  name: string
  stats: Stats
  sharing: boolean
  message: string
  onReplay: () => void
  onShare: () => void
  onClose: () => void
}

const EMBLEM: Record<GameResult, string> = {
  win: '🏆',
  lose: '🤖',
  draw: '🤝',
}

const subtitle = (result: GameResult, name: string): string => {
  const who = name.trim()
  if (result === 'win') {
    return who
      ? `Hebat, ${who}! Kamu menyusun empat disc lebih dulu.`
      : 'Kamu menyusun empat disc lebih dulu.'
  }
  if (result === 'lose') return 'AI menyusun empat disc lebih dulu. Coba lagi?'
  return 'Papan penuh tanpa pemenang.'
}

export function ResultModal(props: ResultModalProps) {
  const { result, name, stats, sharing, message, onClose } = props

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={`modal ${result}`}>
        <div className="modal-emblem" aria-hidden="true">
          {EMBLEM[result]}
        </div>
        <h2 id="result-title" className={`modal-title ${result}`}>
          {RESULT_TITLE[result]}
        </h2>
        <p className="modal-sub">{subtitle(result, name)}</p>

        <div className="modal-stats">
          <div className="win">
            <b>{stats.win}</b>
            <span>Menang</span>
          </div>
          <div className="lose">
            <b>{stats.lose}</b>
            <span>Kalah</span>
          </div>
          <div className="draw">
            <b>{stats.draw}</b>
            <span>Seri</span>
          </div>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="primary"
            onClick={props.onReplay}
            autoFocus
          >
            Main lagi
          </button>
          <button type="button" onClick={props.onShare} disabled={sharing}>
            {sharing ? 'Menyiapkan...' : 'Bagikan ke IG Story'}
          </button>
        </div>

        {message && <p className="share-msg">{message}</p>}

        <button type="button" className="modal-close" onClick={onClose}>
          Tutup
        </button>
      </div>
    </div>
  )
}
