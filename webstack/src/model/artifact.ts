import { FEATURE_NAMES, FEATURE_VERSION } from '@/game/features'
import type { Features } from '@/game/features'

export type ModelArtifact = {
  episode: number
  weights: Features
}

const SUPPORTED_SCHEME = 'linear-q'

const MODEL_URLS = [
  `${import.meta.env.BASE_URL}models/model.json`,
  `${import.meta.env.BASE_URL}models/model_weights.json`,
] as const

/**
 * Validasi artefak model linear-q setara dengan `schemes/linear_q/storage.py`:
 * tolak skema tidak didukung, versi/urutan fitur berbeda, atau bobot non-finit.
 */
export function parseArtifact(raw: unknown): ModelArtifact {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Artefak model bukan objek JSON.')
  }
  const data = raw as Record<string, unknown>
  if (data.scheme !== undefined && data.scheme !== SUPPORTED_SCHEME) {
    throw new Error(
      `Skema model (${String(data.scheme)}) belum didukung di web.`,
    )
  }
  if (data.feature_version !== FEATURE_VERSION) {
    throw new Error(
      `Versi fitur model (${String(data.feature_version)}) tidak cocok dengan web (${FEATURE_VERSION}).`,
    )
  }
  const names = data.feature_names
  if (
    !Array.isArray(names) ||
    names.length !== FEATURE_NAMES.length ||
    names.some((name, index) => name !== FEATURE_NAMES[index])
  ) {
    throw new Error('Urutan nama fitur model berbeda dengan implementasi web.')
  }
  const rawWeights = data.weights
  if (
    !Array.isArray(rawWeights) ||
    rawWeights.length !== FEATURE_NAMES.length
  ) {
    throw new Error('Jumlah bobot model tidak sesuai daftar fitur.')
  }
  const weights = rawWeights.map((value) => Number(value))
  if (!weights.every((value) => Number.isFinite(value))) {
    throw new Error('Bobot model berisi nilai non-finit.')
  }
  const episode = Number(data.episode)
  return { episode: Number.isFinite(episode) ? episode : 0, weights }
}

async function fetchJson(url: string): Promise<unknown | null> {
  const response = await fetch(url, { cache: 'no-cache' })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Gagal memuat model (${response.status}).`)
  const type = response.headers.get('content-type') ?? ''
  if (!type.includes('json')) return null
  return response.json()
}

export async function loadArtifact(): Promise<ModelArtifact | null> {
  for (const url of MODEL_URLS) {
    const raw = await fetchJson(url)
    if (raw !== null) return parseArtifact(raw)
  }
  return null
}
