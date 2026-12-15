import type { OpponentKind } from '@/agent/opponent'
import { useI18n } from '@/i18n/context'
import type { ResolvedScheme } from '@/theme/colorScheme'
import {
  HistoryIcon,
  MoonIcon,
  PaletteIcon,
  RestartIcon,
  SlidersIcon,
  SunIcon,
} from './Icons'

export type TopBarProps = {
  activeOpponent: OpponentKind
  opponentLabel: string
  loadingModel: boolean
  scheme: ResolvedScheme
  onRestart: () => void
  onOpenSetup: () => void
  onOpenCustomize: () => void
  onOpenStats: () => void
  onToggleScheme: () => void
}

export function TopBar({
  activeOpponent,
  opponentLabel,
  loadingModel,
  scheme,
  onRestart,
  onOpenSetup,
  onOpenCustomize,
  onOpenStats,
  onToggleScheme,
}: TopBarProps) {
  const { t } = useI18n()
  const themeLabel = scheme === 'dark' ? t.topbar.toLight : t.topbar.toDark

  return (
    <header className="topbar">
      <section className="brand" aria-label={t.topbar.brandAria}>
        <h1>
          {t.app.brandMain} <span>{t.app.brandNum}</span>
        </h1>
        <button
          type="button"
          className="pill"
          title={t.topbar.changeOpponent}
          onClick={onOpenSetup}
        >
          <span className={`dot ${activeOpponent}`} aria-hidden="true" />
          <span className="pill-text">
            {loadingModel ? t.app.loading : opponentLabel}
          </span>
        </button>
      </section>

      <menu className="toolbar" aria-label={t.topbar.controls}>
        <li>
          <button
            type="button"
            className="icon-btn primary"
            aria-label={t.topbar.restart}
            title={t.topbar.restart}
            onClick={onRestart}
          >
            <RestartIcon />
          </button>
        </li>
        <li>
          <button
            type="button"
            className="icon-btn"
            aria-label={t.topbar.setupAria}
            title={t.topbar.setupTitle}
            onClick={onOpenSetup}
          >
            <SlidersIcon />
          </button>
        </li>
        <li>
          <button
            type="button"
            className="icon-btn"
            aria-label={t.topbar.customizeAria}
            title={t.topbar.customizeTitle}
            onClick={onOpenCustomize}
          >
            <PaletteIcon />
          </button>
        </li>
        <li>
          <button
            type="button"
            className="icon-btn"
            aria-label={t.topbar.statsAria}
            title={t.topbar.statsTitle}
            onClick={onOpenStats}
          >
            <HistoryIcon />
          </button>
        </li>
        <li>
          <button
            type="button"
            className="icon-btn"
            aria-label={themeLabel}
            title={themeLabel}
            onClick={onToggleScheme}
          >
            {scheme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </li>
      </menu>
    </header>
  )
}
