import { useEffect, useState } from 'react'
import { loadArtifact } from '@/model/artifact'
import type { ModelArtifact } from '@/model/artifact'

export type TrainedModel = {
  artifact: ModelArtifact | null
  episode: number | null
  error: string
  loading: boolean
}

/**
 * Artefak model diambil sekali dari `public/models/model.json` (atau fallback).
 * Bila belum ada, UI tetap jalan dengan lawan heuristik/acak.
 */
export function useTrainedModel(): TrainedModel {
  const [state, setState] = useState<TrainedModel>({
    artifact: null,
    episode: null,
    error: '',
    loading: true,
  })

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const artifact = await loadArtifact()
        if (cancelled) return
        setState({
          artifact,
          episode: artifact?.episode ?? null,
          error: '',
          loading: false,
        })
      } catch (error) {
        if (cancelled) return
        setState({
          artifact: null,
          episode: null,
          error: (error as Error).message,
          loading: false,
        })
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
