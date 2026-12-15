import {
  Q_NETWORK_FEATURE_MODE,
  TACTICAL_FEATURE_NAMES,
} from '@/game/qNetworkFeatures'
import type { QNetworkLayer } from '@/game/qNetworkPolicy'
import { parseLayer } from './qNetworkLayer'

export type QNetworkArtifact = {
  scheme: 'q-network'
  episode: number
  layers: QNetworkLayer[]
}

/**
 * Validasi artefak model q-network setara dengan `schemes/q_network/storage.py`.
 */
export function parseQNetworkArtifact(
  data: Record<string, unknown>,
): QNetworkArtifact {
  if (data.feature_mode !== Q_NETWORK_FEATURE_MODE) {
    throw new Error(
      `feature_mode q-network (${String(data.feature_mode)}) tidak didukung di web.`,
    )
  }
  if (
    data.hidden_activation !== 'relu' ||
    data.output_activation !== 'linear'
  ) {
    throw new Error('Aktivasi model q-network tidak didukung di web.')
  }
  const names = data.feature_names
  if (
    !Array.isArray(names) ||
    names.length !== TACTICAL_FEATURE_NAMES.length ||
    names.some((name, index) => name !== TACTICAL_FEATURE_NAMES[index])
  ) {
    throw new Error('Urutan feature_names q-network tidak cocok dengan web.')
  }
  const rawLayers = data.layers
  if (
    !Array.isArray(rawLayers) ||
    rawLayers.length < 2 ||
    rawLayers.length > 4
  ) {
    throw new Error('Model q-network harus memiliki 1, 2, atau 3 hidden layer.')
  }
  const layers: QNetworkLayer[] = []
  let expectedIn: number = TACTICAL_FEATURE_NAMES.length
  for (const rawLayer of rawLayers) {
    const parsed = parseLayer(rawLayer, expectedIn)
    layers.push(parsed.layer)
    expectedIn = parsed.outDim
  }
  if (expectedIn !== 1) {
    throw new Error('Output layer q-network harus berjumlah 1.')
  }
  const episode = Number(data.episode)
  return {
    scheme: 'q-network',
    episode: Number.isFinite(episode) ? episode : 0,
    layers,
  }
}
