import { FEATURE_NAMES, FEATURE_VERSION } from '@/game/features'
import type { Features } from '@/game/features'

export type ModelArtifact = {
  episode: number
  weights: Features
}

const MODEL_URL = `${import.meta.env.BASE_URL}models/model_weights.json`

/**
 * Validasi sama ketatnya dengan `load_model` di `train/src/sigenfo/artifacts.py`:
 * tolak versi fitur atau urutan nama fitur yang berbeda, dan tolak bobot
 * non-finit. Bobot tidak pernah diurutkan ulang secara diam-diam.
 */
export function parseArtifact(raw: unknown): ModelArtifact {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Artefak model bukan objek JSON.')
  }
  const data = raw as Record<string, unknown>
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

/**
 * Mengembalikan `null` bila artefak belum ada, tanpa melempar galat.
 * Dev server Vite menjawab `index.html` (200) untuk berkas yang tidak ada,
 * jadi selain 404 tipe konten juga diperiksa.
 */
export async function loadArtifact(): Promise<ModelArtifact | null> {
  const response = await fetch(MODEL_URL, { cache: 'no-cache' })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Gagal memuat model (${response.status}).`)

  const type = response.headers.get('content-type') ?? ''
  if (!type.includes('json')) return null

  const raw: unknown = await response.json()
  return parseArtifact(raw)
}
