import { COLS, ROWS } from '@/game/board'
import type { Board } from '@/game/board'

export type GameResult = 'win' | 'lose' | 'draw'

export type CardInput = {
  board: Board
  result: GameResult
  name: string
  winCells: [number, number][]
  stats: { win: number; lose: number; draw: number }
}

const WIDTH = 1080
const HEIGHT = 1920

export const RESULT_TITLE: Record<GameResult, string> = {
  win: 'KAMU MENANG',
  lose: 'AI MENANG',
  draw: 'SERI',
}

const RESULT_COLOR: Record<GameResult, string> = {
  win: '#22c55e',
  lose: '#ef4444',
  draw: '#8b97b5',
}

const RESULT_NOTE: Record<GameResult, string> = {
  win: 'Empat disc sejajar sebelum AI.',
  lose: 'AI menyusun empat lebih dulu. Coba lagi!',
  draw: 'Papan penuh, tidak ada yang menang.',
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function paintBackground(ctx: CanvasRenderingContext2D): void {
  const base = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
  base.addColorStop(0, '#141c3a')
  base.addColorStop(0.5, '#0b1020')
  base.addColorStop(1, '#070a14')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const glow = ctx.createRadialGradient(WIDTH / 2, 240, 0, WIDTH / 2, 240, 780)
  glow.addColorStop(0, 'rgba(59,130,246,0.30)')
  glow.addColorStop(1, 'rgba(59,130,246,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
}

function paintHeader(ctx: CanvasRenderingContext2D, input: CardInput): void {
  ctx.textAlign = 'center'
  ctx.fillStyle = '#8b97b5'
  ctx.font = `600 30px ${FONT}`
  ctx.fillText('CONNECT 4  ·  REINFORCEMENT LEARNING', WIDTH / 2, 190)

  ctx.fillStyle = RESULT_COLOR[input.result]
  ctx.font = `800 104px ${FONT}`
  ctx.fillText(RESULT_TITLE[input.result], WIDTH / 2, 350)

  ctx.fillStyle = '#c3cce0'
  ctx.font = `400 34px ${FONT}`
  ctx.fillText(RESULT_NOTE[input.result], WIDTH / 2, 415)

  const name = input.name.trim().slice(0, 24)
  if (name) {
    ctx.fillStyle = '#e8edf9'
    ctx.font = `700 46px ${FONT}`
    ctx.fillText(name, WIDTH / 2, 510)
  }
}

function paintBoard(ctx: CanvasRenderingContext2D, input: CardInput): void {
  const padding = 90
  const gap = 14
  const boardWidth = WIDTH - padding * 2
  const cell = (boardWidth - gap * (COLS - 1)) / COLS
  const boardHeight = cell * ROWS + gap * (ROWS - 1)
  const originX = padding
  const originY = 610

  const panel = ctx.createLinearGradient(
    0,
    originY - 30,
    0,
    originY + boardHeight + 30,
  )
  panel.addColorStop(0, '#1e3a8a')
  panel.addColorStop(1, '#172a63')
  ctx.fillStyle = panel
  roundedRect(
    ctx,
    originX - 26,
    originY - 26,
    boardWidth + 52,
    boardHeight + 52,
    34,
  )
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'
  ctx.lineWidth = 3
  ctx.stroke()

  const winners = new Set(input.winCells.map(([row, col]) => `${row}:${col}`))

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const centerX = originX + col * (cell + gap) + cell / 2
      const centerY = originY + row * (cell + gap) + cell / 2

      ctx.beginPath()
      ctx.arc(centerX, centerY, cell / 2, 0, Math.PI * 2)
      ctx.fillStyle = '#0a1024'
      ctx.fill()

      const value = input.board[row][col]
      if (value === 0) continue

      const disc = ctx.createRadialGradient(
        centerX - cell * 0.15,
        centerY - cell * 0.18,
        cell * 0.05,
        centerX,
        centerY,
        cell * 0.62,
      )
      if (value === 1) {
        disc.addColorStop(0, '#fda4a4')
        disc.addColorStop(0.55, '#ef4444')
        disc.addColorStop(1, '#9f1239')
      } else {
        disc.addColorStop(0, '#fef3c7')
        disc.addColorStop(0.55, '#fbbf24')
        disc.addColorStop(1, '#b45309')
      }
      ctx.beginPath()
      ctx.arc(centerX, centerY, cell / 2 - 2, 0, Math.PI * 2)
      ctx.fillStyle = disc
      ctx.fill()

      if (!winners.has(`${row}:${col}`)) continue
      ctx.beginPath()
      ctx.arc(centerX, centerY, cell / 2 - 2, 0, Math.PI * 2)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 7
      ctx.stroke()
      ctx.save()
      ctx.shadowColor = 'rgba(255,255,255,0.85)'
      ctx.shadowBlur = 28
      ctx.stroke()
      ctx.restore()
      ctx.beginPath()
      ctx.arc(centerX, centerY, cell * 0.14, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.92)'
      ctx.fill()
    }
  }

  const statsY = originY + boardHeight + 150
  const columns = [
    { label: 'MENANG', value: input.stats.win, color: '#22c55e' },
    { label: 'KALAH', value: input.stats.lose, color: '#ef4444' },
    { label: 'SERI', value: input.stats.draw, color: '#8b97b5' },
  ]
  columns.forEach((entry, index) => {
    const centerX = WIDTH / 2 + (index - 1) * 250
    ctx.fillStyle = entry.color
    ctx.font = `800 64px ${FONT}`
    ctx.fillText(String(entry.value), centerX, statsY)
    ctx.fillStyle = '#8b97b5'
    ctx.font = `600 24px ${FONT}`
    ctx.fillText(entry.label, centerX, statsY + 38)
  })

  ctx.fillStyle = '#5c688a'
  ctx.font = `500 26px ${FONT}`
  ctx.fillText('Kalahkan AI-nya?', WIDTH / 2, HEIGHT - 150)
  ctx.fillStyle = '#3b82f6'
  ctx.font = `700 30px ${FONT}`
  ctx.fillText(
    'Tugas Besar Machine Learning · Teknik Informatika ITERA',
    WIDTH / 2,
    HEIGHT - 105,
  )
}

/** Kartu 1080x1920 (9:16) supaya pas dipilih di lembar berbagi Instagram. */
export function buildShareCard(input: CardInput): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx)
    return Promise.reject(new Error('Canvas tidak didukung browser ini.'))

  paintBackground(ctx)
  paintHeader(ctx, input)
  paintBoard(ctx, input)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Gagal membuat gambar hasil.'))
    }, 'image/png')
  })
}
