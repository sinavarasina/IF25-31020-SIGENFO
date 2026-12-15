import { fetchJson, parseArtifact } from './artifact'
import type { ModelArtifact } from './artifact'

export type TrainedModelId = 'q-network' | 'linear-q'

export type ModelCatalogEntry = {
  id: TrainedModelId
  label: string
  urls: readonly string[]
}

export type LoadedModelMap = Partial<Record<TrainedModelId, ModelArtifact>>

export type CatalogResult = {
  models: LoadedModelMap
  errors: string[]
}

const BASE = `${import.meta.env.BASE_URL}models/`

export const MODEL_CATALOG: readonly ModelCatalogEntry[] = [
  {
    id: 'q-network',
    label: 'Q-Network',
    urls: [`${BASE}q-network.json`, `${BASE}model.json`],
  },
  {
    id: 'linear-q',
    label: 'Q-Learning',
    urls: [
      `${BASE}linear-q.json`,
      `${BASE}model_weights.json`,
      `${BASE}model.json`,
    ],
  },
]

export function modelLabel(id: TrainedModelId): string {
  return MODEL_CATALOG.find((entry) => entry.id === id)?.label ?? id
}

export async function loadModelCatalog(): Promise<CatalogResult> {
  const cache = new Map<string, Promise<unknown | null>>()
  const getCached = (url: string): Promise<unknown | null> => {
    const existing = cache.get(url)
    if (existing) return existing
    const pending = fetchJson(url)
    cache.set(url, pending)
    return pending
  }

  const models: LoadedModelMap = {}
  const errors: string[] = []

  await Promise.all(
    MODEL_CATALOG.map(async (entry) => {
      for (const url of entry.urls) {
        try {
          const raw = await getCached(url)
          if (raw === null) continue
          const artifact = parseArtifact(raw)
          if (artifact.scheme !== entry.id) continue
          models[entry.id] = artifact
          return
        } catch (error) {
          if (url.endsWith(`/${entry.id}.json`)) {
            errors.push(`${entry.label}: ${(error as Error).message}`)
          }
        }
      }
    }),
  )

  return { models, errors }
}
