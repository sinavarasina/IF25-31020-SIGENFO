import { RESULT_TITLE } from '@/game/session'
import type { GameResult, Stats } from '@/game/session'
import { SheetDialog } from './SheetDialog'

export type ResultModalProps = {
  open: boolean
  result: GameResult
  name: string
  stats: Stats
  sharing: boolean
  message: string
  onReplay: () => void
  onShare: () => void
  onClose: () => void
}

const subtitle = (result: GameResult, name: string): string => {
  const who = name.trim()
  if (result === 'win') {
    return who ? `${who} menyusun 4 sejajar.` : 'Empat kepingan sejajar.'
  }
  if (result === 'lose') return 'AI menyusun 4 sejajar.'
  return 'Papan penuh tanpa pemenang.'
}

export function ResultModal(props: ResultModalProps) {
  const { open, result, name, stats, sharing, message, onClose } = props

  return (
    <SheetDialog open={open} title="Hasil Pertandingan" onClose={onClose}>
      <div className="result-head">
        <p className={`result-title ${result}`}>{RESULT_TITLE[result]}</p>
        <p className="result-sub">{subtitle(result, name)}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-box win">
          <b>{stats.win}</b>
          <span>Menang</span>
        </div>
        <div className="stat-box lose">
          <b>{stats.lose}</b>
          <span>Kalah</span>
        </div>
        <div className="stat-box">
          <b>{stats.draw}</b>
          <span>Seri</span>
        </div>
      </div>

      <div className="sheet-actions">
        <button
          type="button"
          className="primary"
          onClick={props.onReplay}
          autoFocus
        >
          Main lagi
        </button>
        <button type="button" onClick={props.onShare} disabled={sharing}>
          {sharing ? 'Menyiapkan...' : 'Bagikan hasil'}
        </button>
      </div>

      {message && <p className="share-msg">{message}</p>}
    </SheetDialog>
  )
}
