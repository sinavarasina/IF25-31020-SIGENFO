import { useEffect, useMemo, useState } from 'react'
import { MODEL_CATALOG, loadModelCatalog } from '@/model/catalog'
import type { LoadedModelMap, ModelCatalogEntry } from '@/model/catalog'

export type TrainedModels = {
  models: LoadedModelMap
  available: readonly ModelCatalogEntry[]
  hasError: boolean
  loading: boolean
}

/**
 * Memuat daftar artefak model terlatih (`q-network` dan `linear-q`) dari
 * `public/models/`. Bila belum ada, UI tetap berjalan dengan heuristik/acak.
 */
export function useTrainedModel(): TrainedModels {
  const [models, setModels] = useState<LoadedModelMap>({})
  const [hasError, setHasError] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const result = await loadModelCatalog()
        if (cancelled) return
        setModels(result.models)
        setHasError(result.hasError)
        setLoading(false)
      } catch {
        if (cancelled) return
        setModels({})
        setHasError(true)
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

  return { models, available, hasError, loading }
}
