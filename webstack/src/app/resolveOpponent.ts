import type { OpponentKind } from '@/agent/opponent'
import { OPPONENT_LABELS } from '@/agent/opponent'
import type { ModelArtifact } from '@/model/artifact'
import { modelLabel } from '@/model/catalog'
import type {
  LoadedModelMap,
  ModelCatalogEntry,
  TrainedModelId,
} from '@/model/catalog'

export type ActiveOpponentState = {
  selectedModel: TrainedModelId | null
  artifact: ModelArtifact | null
  preferred: OpponentKind
  active: OpponentKind
  label: string
}

export function resolveActiveOpponent(
  savedOpponent: OpponentKind | null,
  savedModel: TrainedModelId | null,
  models: LoadedModelMap,
  available: readonly ModelCatalogEntry[],
): ActiveOpponentState {
  const selectedModel =
    savedModel && models[savedModel] ? savedModel : (available[0]?.id ?? null)
  const artifact = selectedModel ? (models[selectedModel] ?? null) : null
  const preferred: OpponentKind =
    savedOpponent ?? (artifact ? 'trained' : 'heuristic')
  const active: OpponentKind =
    preferred === 'trained' && !artifact ? 'heuristic' : preferred
  const label =
    active === 'trained' && selectedModel
      ? modelLabel(selectedModel)
      : OPPONENT_LABELS[active]
  return { selectedModel, artifact, preferred, active, label }
}
