import { OPPONENT_ORDER } from '@/agent/opponent'
import type { OpponentKind } from '@/agent/opponent'
import { useI18n } from '@/i18n/context'
import type {
  LoadedModelMap,
  ModelCatalogEntry,
  TrainedModelId,
} from '@/model/catalog'
import { ModelSelect } from './ModelSelect'

export { OpponentNote } from './OpponentNote'
export type { OpponentNoteProps } from './OpponentNote'

export type OpponentPickerProps = {
  value: OpponentKind
  trained: boolean
  selectedModel: TrainedModelId | null
  availableModels: readonly ModelCatalogEntry[]
  models: LoadedModelMap
  onChange: (kind: OpponentKind) => void
  onModelChange: (id: TrainedModelId) => void
}

export function OpponentPicker({
  value,
  trained,
  selectedModel,
  availableModels,
  models,
  onChange,
  onModelChange,
}: OpponentPickerProps) {
  const { t } = useI18n()

  return (
    <>
      <fieldset className="control-group">
        <legend className="label">{t.setup.opponent}</legend>
        <menu className="seg">
          {OPPONENT_ORDER.map((kind) => {
            const unavailable = kind === 'trained' && !trained
            return (
              <li key={kind}>
                <button
                  type="button"
                  className={value === kind ? 'active' : ''}
                  aria-pressed={value === kind}
                  disabled={unavailable}
                  title={
                    unavailable
                      ? t.setup.modelUnavailable
                      : t.opponents.hints[kind]
                  }
                  onClick={() => onChange(kind)}
                >
                  {t.opponents.labels[kind]}
                </button>
              </li>
            )
          })}
        </menu>
      </fieldset>
      {value === 'trained' && trained && (
        <ModelSelect
          value={selectedModel}
          available={availableModels}
          models={models}
          onChange={onModelChange}
        />
      )}
    </>
  )
}
