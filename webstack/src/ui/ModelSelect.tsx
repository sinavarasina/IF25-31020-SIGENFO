import { useId } from 'react'
import type {
  LoadedModelMap,
  ModelCatalogEntry,
  TrainedModelId,
} from '@/model/catalog'

export type ModelSelectProps = {
  value: TrainedModelId | null
  available: readonly ModelCatalogEntry[]
  models: LoadedModelMap
  onChange: (id: TrainedModelId) => void
}

export function ModelSelect({
  value,
  available,
  models,
  onChange,
}: ModelSelectProps) {
  const id = useId()
  if (available.length === 0) return null

  return (
    <div className="model-field">
      <label className="label" htmlFor={id}>
        Model
      </label>
      <select
        id={id}
        name="trained-model"
        className="model-select"
        value={value ?? available[0].id}
        onChange={(event) => onChange(event.target.value as TrainedModelId)}
      >
        {available.map((entry) => {
          const episode = models[entry.id]?.episode
          const suffix = episode ? ` (ep ${episode})` : ''
          return (
            <option key={entry.id} value={entry.id}>
              {entry.label}
              {suffix}
            </option>
          )
        })}
      </select>
    </div>
  )
}
