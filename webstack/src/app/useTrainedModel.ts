import { useEffect, useMemo, useState } from 'react'
import { MODEL_CATALOG, loadModelCatalog } from '@/model/catalog'
import type { LoadedModelMap, ModelCatalogEntry } from '@/model/catalog'

export type TrainedModels = {
  models: LoadedModelMap
  available: readonly ModelCatalogEntry[]
  error: string
  loading: boolean
}

/**
 * Memuat daftar artefak model terlatih (`q-network` dan `linear-q`) dari
 * `public/models/`. Bila belum ada, UI tetap berjalan dengan heuristik/acak.
 */
export function useTrainedModel(): TrainedModels {
  const [models, setModels] = useState<LoadedModelMap>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const result = await loadModelCatalog()
        if (cancelled) return
        setModels(result.models)
        setError(result.errors.join(' '))
        setLoading(false)
      } catch (err) {
        if (cancelled) return
        setModels({})
        setError((err as Error).message)
        setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [])

  const available = useMemo(
    () => MODEL_CATALOG.filter((entry) => models[entry.id] !== undefined),
    [models],
  )

  return { models, available, error, loading }
}
