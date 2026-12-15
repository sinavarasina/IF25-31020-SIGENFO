import type { QNetworkLayer } from '@/game/qNetworkPolicy'

export function parseLayer(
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
