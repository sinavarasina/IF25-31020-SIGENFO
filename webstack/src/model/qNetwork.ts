import { COLS, ROWS } from '@/game/board'
import {
  Q_NETWORK_FEATURE_MODE_RAW,
  Q_NETWORK_FEATURE_MODE_TACTICAL,
  TACTICAL_FEATURE_NAMES,
} from '@/game/qNetworkFeatures'
import type {
  QNetworkFeatureMode,
  QNetworkLayer,
  QNetworkOutputActivation,
} from '@/game/qNetworkPolicy'
import { parseLayer } from './qNetworkLayer'

export type QNetworkArtifact = {
  scheme: 'q-network'
  featureMode: QNetworkFeatureMode
  outputActivation: QNetworkOutputActivation
  episode: number
  layers: QNetworkLayer[]
}

const RAW_INPUT_DIM = 2 * ROWS * COLS

function resolveLayout(data: Record<string, unknown>): {
  featureMode: QNetworkFeatureMode
  outputActivation: QNetworkOutputActivation
  expectedIn: number
  expectedOut: number
} {
  if (data.hidden_activation !== 'relu') {
    throw new Error('Aktivasi hidden layer q-network tidak didukung di web.')
  }
  const mode =
    data.feature_mode === undefined
      ? Q_NETWORK_FEATURE_MODE_RAW
      : String(data.feature_mode)
  if (mode === Q_NETWORK_FEATURE_MODE_TACTICAL) {
    const outAct = data.output_activation
    if (outAct !== 'linear' && outAct !== 'tanh') {
      throw new Error('Aktivasi output q-network tidak didukung di web.')
    }
    const names = data.feature_names
    if (
      !Array.isArray(names) ||
      names.length !== TACTICAL_FEATURE_NAMES.length ||
      names.some((name, index) => name !== TACTICAL_FEATURE_NAMES[index])
    ) {
      throw new Error('Urutan feature_names q-network tidak cocok dengan web.')
    }
    return {
      featureMode: Q_NETWORK_FEATURE_MODE_TACTICAL,
      outputActivation: outAct,
      expectedIn: TACTICAL_FEATURE_NAMES.length,
      expectedOut: 1,
    }
  }
  if (mode === Q_NETWORK_FEATURE_MODE_RAW) {
    if (data.output_activation !== 'tanh') {
      throw new Error('Aktivasi output q-network raw-board harus tanh.')
    }
    const shape = data.input_shape
    if (
      !Array.isArray(shape) ||
      shape.length !== 3 ||
      shape[0] !== 2 ||
      shape[1] !== ROWS ||
      shape[2] !== COLS
    ) {
      throw new Error('input_shape model q-network harus [2, 6, 7].')
    }
    return {
      featureMode: Q_NETWORK_FEATURE_MODE_RAW,
      outputActivation: 'tanh',
      expectedIn: RAW_INPUT_DIM,
      expectedOut: COLS,
    }
  }
  throw new Error(`feature_mode q-network (${mode}) tidak didukung di web.`)
}

/**
 * Validasi artefak model q-network setara dengan `schemes/q_network/storage.py`.
 */
export function parseQNetworkArtifact(
  data: Record<string, unknown>,
): QNetworkArtifact {
  const layout = resolveLayout(data)
  const rawLayers = data.layers
  if (
    !Array.isArray(rawLayers) ||
    rawLayers.length < 2 ||
    rawLayers.length > 4
  ) {
    throw new Error('Model q-network harus memiliki 1, 2, atau 3 hidden layer.')
  }
  const layers: QNetworkLayer[] = []
  let expectedIn = layout.expectedIn
  for (const rawLayer of rawLayers) {
    const parsed = parseLayer(rawLayer, expectedIn)
    layers.push(parsed.layer)
    expectedIn = parsed.outDim
  }
  if (expectedIn !== layout.expectedOut) {
    throw new Error(
      `Output layer q-network harus berjumlah ${layout.expectedOut}.`,
    )
  }
  const episode = Number(data.episode)
  return {
    scheme: 'q-network',
    featureMode: layout.featureMode,
    outputActivation: layout.outputActivation,
    episode: Number.isFinite(episode) ? episode : 0,
    layers,
  }
}
