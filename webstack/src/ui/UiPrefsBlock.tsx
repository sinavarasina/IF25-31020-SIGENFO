import type { Appearance } from '@/theme/appearance'

export type UiPrefsBlockProps = {
  appearance: Appearance
  onUpdate: (patch: Partial<Appearance>) => void
}

export function UiPrefsBlock({ appearance, onUpdate }: UiPrefsBlockProps) {
  return (
    <div>
      <p className="label">Tampilan UI</p>
      <div className="toggle-list">
        <label className="toggle-row">
          <span>Riwayat langkah di layar utama</span>
          <input
            type="checkbox"
            checked={appearance.showMoveLog}
            onChange={(event) =>
              onUpdate({ showMoveLog: event.target.checked })
            }
          />
        </label>
        <label className="toggle-row">
          <span>Skor di layar utama</span>
          <input
            type="checkbox"
            checked={appearance.showScore}
            onChange={(event) => onUpdate({ showScore: event.target.checked })}
          />
        </label>
        <label className="toggle-row">
          <span>Panah indikator kolom</span>
          <input
            type="checkbox"
            checked={appearance.showColumnHints}
            onChange={(event) =>
              onUpdate({ showColumnHints: event.target.checked })
            }
          />
        </label>
      </div>
    </div>
  )
}
