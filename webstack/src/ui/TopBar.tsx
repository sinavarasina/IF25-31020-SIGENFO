import type { OpponentKind } from '@/agent/opponent'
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
  const themeLabel =
    scheme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'

  return (
    <header className="topbar">
      <div className="brand">
        <h1>
          Connect <span>4</span>
        </h1>
        <button
          type="button"
          className="pill"
          title="Ubah lawan dan model"
          onClick={onOpenSetup}
        >
          <span className={`dot ${activeOpponent}`} aria-hidden="true" />
          <span className="pill-text">
            {loadingModel ? 'Memuat...' : opponentLabel}
          </span>
        </button>
      </div>

      <div className="toolbar" role="toolbar" aria-label="Kontrol permainan">
        <button
          type="button"
          className="icon-btn primary"
          aria-label="Mulai ulang"
          title="Mulai ulang"
          onClick={onRestart}
        >
          <RestartIcon />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Pengaturan permainan"
          title="Pengaturan"
          onClick={onOpenSetup}
        >
          <SlidersIcon />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Kustomisasi tema dan kepingan"
          title="Tema & Skin"
          onClick={onOpenCustomize}
        >
          <PaletteIcon />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Statistik dan riwayat"
          title="Statistik & Riwayat"
          onClick={onOpenStats}
        >
          <HistoryIcon />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={themeLabel}
          title={themeLabel}
          onClick={onToggleScheme}
        >
          {scheme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </header>
  )
}
