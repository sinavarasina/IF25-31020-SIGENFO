import { useId } from 'react'
import { useI18n } from '@/i18n/context'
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
  const { t } = useI18n()
  const id = useId()
  if (available.length === 0) return null

  return (
    <p className="model-field">
      <label className="label" htmlFor={id}>
        {t.setup.model}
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
          const suffix = episode ? t.models.episodeShort(episode) : ''
          return (
            <option key={entry.id} value={entry.id}>
              {t.models.labels[entry.id]}
              {suffix}
            </option>
          )
        })}
      </select>
    </p>
  )
}
