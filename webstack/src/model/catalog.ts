import { fetchJson, parseArtifact } from './artifact'
import type { ModelArtifact } from './artifact'

export type TrainedModelId = 'q-network' | 'linear-q'

export type ModelCatalogEntry = {
  id: TrainedModelId
  urls: readonly string[]
}

export type LoadedModelMap = Partial<Record<TrainedModelId, ModelArtifact>>

export type CatalogResult = {
  models: LoadedModelMap
  hasError: boolean
}

const BASE = `${import.meta.env.BASE_URL}models/`
const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(
    /\/$/,
    '',
  ) ?? ''

export const MODEL_CATALOG: readonly ModelCatalogEntry[] = [
  {
    id: 'q-network',
    urls: [
      `${API_BASE}/api/models?id=q-network`,
      `${BASE}q-network.json`,
      `${BASE}model.json`,
    ],
  },
  {
    id: 'linear-q',
    urls: [
      `${API_BASE}/api/models?id=linear-q`,
      `${BASE}linear-q.json`,
      `${BASE}model_weights.json`,
      `${BASE}model.json`,
    ],
  },
]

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
  let hasError = false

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
        } catch {
          if (url.endsWith(`/${entry.id}.json`)) hasError = true
        }
      }
    }),
  )

  return { models, hasError }
}
