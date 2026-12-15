import { useI18n } from '@/i18n/context'
import type { Appearance } from '@/theme/appearance'

export type UiPrefsBlockProps = {
  appearance: Appearance
  onUpdate: (patch: Partial<Appearance>) => void
}

export function UiPrefsBlock({ appearance, onUpdate }: UiPrefsBlockProps) {
  const { t } = useI18n()

  return (
    <fieldset className="control-group">
      <legend className="label">{t.customize.uiPrefs}</legend>
      <ul className="toggle-list">
        <li>
          <label className="toggle-row">
            <span>{t.customize.showMoveLog}</span>
            <input
              type="checkbox"
              checked={appearance.showMoveLog}
              onChange={(event) =>
                onUpdate({ showMoveLog: event.target.checked })
              }
            />
          </label>
        </li>
        <li>
          <label className="toggle-row">
            <span>{t.customize.showScore}</span>
            <input
              type="checkbox"
              checked={appearance.showScore}
              onChange={(event) =>
                onUpdate({ showScore: event.target.checked })
              }
            />
          </label>
        </li>
        <li>
          <label className="toggle-row">
            <span>{t.customize.showColumnHints}</span>
            <input
              type="checkbox"
              checked={appearance.showColumnHints}
              onChange={(event) =>
                onUpdate({ showColumnHints: event.target.checked })
              }
            />
          </label>
        </li>
      </ul>
    </fieldset>
  )
}
