import {
  OPPONENT_HINTS,
  OPPONENT_LABELS,
  OPPONENT_ORDER,
} from '@/agent/opponent'
import type { OpponentKind } from '@/agent/opponent'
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
  return (
    <>
      <p className="label">Lawan</p>
      <div className="seg" role="group" aria-label="Pilih lawan">
        {OPPONENT_ORDER.map((kind) => {
          const unavailable = kind === 'trained' && !trained
          return (
            <button
              key={kind}
              type="button"
              className={value === kind ? 'active' : ''}
              aria-pressed={value === kind}
              disabled={unavailable}
              title={
                unavailable
                  ? 'Belum ada artefak model di public/models/'
                  : OPPONENT_HINTS[kind]
              }
              onClick={() => onChange(kind)}
            >
              {OPPONENT_LABELS[kind]}
            </button>
          )
        })}
      </div>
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
