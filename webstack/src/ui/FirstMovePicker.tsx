import { FIRST_MOVE_ORDER } from '@/game/first-move'
import type { FirstMove } from '@/game/first-move'
import { useI18n } from '@/i18n/context'

export type FirstMovePickerProps = {
  value: FirstMove
  onChange: (mode: FirstMove) => void
}

export function FirstMovePicker({ value, onChange }: FirstMovePickerProps) {
  const { t } = useI18n()

  return (
    <fieldset className="control-group">
      <legend className="label">{t.setup.firstMove}</legend>
      <menu className="seg">
        {FIRST_MOVE_ORDER.map((mode) => (
          <li key={mode}>
            <button
              type="button"
              className={value === mode ? 'active' : ''}
              aria-pressed={value === mode}
              title={t.firstMoves.hints[mode]}
              onClick={() => onChange(mode)}
            >
              {t.firstMoves.labels[mode]}
            </button>
          </li>
        ))}
      </menu>
    </fieldset>
  )
}
