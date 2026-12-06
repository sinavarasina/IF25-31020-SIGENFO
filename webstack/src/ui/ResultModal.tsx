import { RESULT_TITLE } from '@/share/card'
import type { GameResult } from '@/share/card'
import type { Stats } from '@/app/storage'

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
  const { result, name, stats, sharing, message } = props

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) props.onClose()
      }}
    >
      <div className={`modal ${result}`}>
        <div className="modal-emblem">{EMBLEM[result]}</div>
        <h2 id="result-title" className={`modal-title ${result}`}>
          {RESULT_TITLE[result]}
        </h2>
        <p className="modal-sub">{subtitle(result, name)}</p>

        <div className="modal-stats">
          <div>
            <b style={{ color: '#22c55e' }}>{stats.win}</b>
            <span>Menang</span>
          </div>
          <div>
            <b style={{ color: '#ef4444' }}>{stats.lose}</b>
            <span>Kalah</span>
          </div>
          <div>
            <b style={{ color: '#8b97b5' }}>{stats.draw}</b>
            <span>Seri</span>
          </div>
        </div>

        <div className="modal-actions">
          <button className="primary" onClick={props.onReplay} autoFocus>
            Main lagi
          </button>
          <button onClick={props.onShare} disabled={sharing}>
            {sharing ? 'Menyiapkan...' : 'Bagikan ke IG Story'}
          </button>
        </div>

        {message && <p className="share-msg">{message}</p>}

        <button className="modal-close" onClick={props.onClose}>
          Tutup
        </button>
      </div>
    </div>
  )
}
