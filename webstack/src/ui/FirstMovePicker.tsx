import {
  FIRST_MOVE_HINTS,
  FIRST_MOVE_LABELS,
  FIRST_MOVE_ORDER,
} from '@/game/first-move'
import type { FirstMove } from '@/game/first-move'

export type FirstMovePickerProps = {
  value: FirstMove
  onChange: (mode: FirstMove) => void
}

export function FirstMovePicker({ value, onChange }: FirstMovePickerProps) {
  return (
    <>
      <p className="label field-gap">Jalan dulu</p>
      <div className="seg" role="group" aria-label="Pilih yang melangkah dulu">
        {FIRST_MOVE_ORDER.map((mode) => (
          <button
            key={mode}
            type="button"
            className={value === mode ? 'active' : ''}
            aria-pressed={value === mode}
            title={FIRST_MOVE_HINTS[mode]}
            onClick={() => onChange(mode)}
          >
            {FIRST_MOVE_LABELS[mode]}
          </button>
        ))}
      </div>
    </>
  )
}
