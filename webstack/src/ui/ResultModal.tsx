import type { GameResult, Stats } from '@/game/session'
import { useI18n } from '@/i18n/context'
import type { Messages } from '@/i18n/types'
import { SheetDialog } from './SheetDialog'
import { StatsSummary } from './StatsSummary'

export type ResultModalProps = {
  open: boolean
  result: GameResult
  name: string
  stats: Stats
  sharing: boolean
  message: string
  onReplay: () => void
  onShare: () => void
  onCopy: () => void
  onDownload: () => void
  onClose: () => void
}

const subtitle = (result: GameResult, name: string, t: Messages): string => {
  const who = name.trim()
  if (result === 'win') {
    return who ? t.result.winSubNamed(who) : t.result.winSub
  }
  if (result === 'lose') return t.result.loseSub
  return t.result.drawSub
}

export function ResultModal(props: ResultModalProps) {
  const { open, result, name, stats, sharing, message, onClose } = props
  const { t } = useI18n()

  return (
    <SheetDialog open={open} title={t.result.title} onClose={onClose}>
      <header className="result-head">
        <h3 className={`result-title ${result}`}>{t.result.titles[result]}</h3>
        <p className="result-sub">{subtitle(result, name, t)}</p>
      </header>

      <StatsSummary stats={stats} />

      <menu className="sheet-actions">
        <li>
          <button
            type="button"
            className="primary"
            onClick={props.onReplay}
            autoFocus
          >
            {t.result.playAgain}
          </button>
        </li>
        <li>
          <button type="button" onClick={props.onShare} disabled={sharing}>
            {sharing ? t.result.preparing : t.result.share}
          </button>
        </li>
        <li className="share-row">
          <button type="button" onClick={props.onCopy} disabled={sharing}>
            {t.result.copy}
          </button>
          <button type="button" onClick={props.onDownload} disabled={sharing}>
            {t.result.download}
          </button>
        </li>
      </menu>

      {message && (
        <output className="share-msg" aria-live="polite">
          {message}
        </output>
      )}
    </SheetDialog>
  )
}
