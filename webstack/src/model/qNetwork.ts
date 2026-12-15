import { COLS, ROWS } from '@/game/board'
import type { QNetworkLayer } from '@/game/qNetworkPolicy'

export type QNetworkArtifact = {
  scheme: 'q-network'
  episode: number
  layers: QNetworkLayer[]
}

const INPUT_DIM = 2 * ROWS * COLS

function parseLayer(
  raw: unknown,
  expectedIn: number,
): { layer: QNetworkLayer; outDim: number } {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Entri layer q-network tidak valid.')
  }
  const entry = raw as Record<string, unknown>
  if (!Array.isArray(entry.weight) || !Array.isArray(entry.bias)) {
    throw new Error('Layer q-network harus memiliki weight dan bias.')
  }
  const bias = entry.bias.map((value) => Number(value))
  if (bias.length === 0 || !bias.every((value) => Number.isFinite(value))) {
    throw new Error('Bias layer q-network tidak valid atau non-finit.')
  }
  const outDim = bias.length
  if (entry.weight.length !== outDim) {
    throw new Error('Dimensi baris weight tidak cocok dengan bias q-network.')
  }
  const weight: number[][] = []
  for (const rawRow of entry.weight) {
    if (!Array.isArray(rawRow) || rawRow.length !== expectedIn) {
      throw new Error('Dimensi kolom weight q-network tidak konsisten.')
    }
    const row = rawRow.map((value) => Number(value))
    if (!row.every((value) => Number.isFinite(value))) {
      throw new Error('Bobot layer q-network berisi nilai non-finit.')
    }
    weight.push(row)
  }
  return { layer: { weight, bias }, outDim }
}

/**
 * Validasi artefak model q-network setara dengan `schemes/q_network/storage.py`.
 */
export function parseQNetworkArtifact(
  data: Record<string, unknown>,
): QNetworkArtifact {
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
  if (data.hidden_activation !== 'relu' || data.output_activation !== 'tanh') {
    throw new Error('Aktivasi model q-network tidak didukung di web.')
  }
  const rawLayers = data.layers
  if (
    !Array.isArray(rawLayers) ||
    (rawLayers.length !== 3 && rawLayers.length !== 4)
  ) {
    throw new Error('Model q-network harus memiliki 2 atau 3 hidden layer.')
  }
  const layers: QNetworkLayer[] = []
  let expectedIn = INPUT_DIM
  for (const rawLayer of rawLayers) {
    const parsed = parseLayer(rawLayer, expectedIn)
    layers.push(parsed.layer)
    expectedIn = parsed.outDim
  }
  if (expectedIn !== COLS) {
    throw new Error('Output layer q-network harus berjumlah 7 kolom.')
  }
  const episode = Number(data.episode)
  return {
    scheme: 'q-network',
    episode: Number.isFinite(episode) ? episode : 0,
    layers,
  }
}
