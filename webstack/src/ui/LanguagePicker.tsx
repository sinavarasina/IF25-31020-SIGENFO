import { useI18n } from '@/i18n/context'
import { LOCALE_ORDER } from '@/i18n/types'

export function LanguagePicker() {
  const { preference, setPreference, t } = useI18n()

  return (
    <fieldset className="control-group">
      <legend className="label">{t.setup.language}</legend>
      <menu className="seg">
        {LOCALE_ORDER.map((item) => (
          <li key={item}>
            <button
              type="button"
              className={preference === item ? 'active' : ''}
              aria-pressed={preference === item}
              title={t.locales.hints[item]}
              onClick={() => setPreference(item)}
            >
              {t.locales.labels[item]}
            </button>
          </li>
        ))}
      </menu>
    </fieldset>
  )
}
