import { COLS, ROWS } from '@/game/board'
import type { Board, Coord } from '@/game/board'
import { CARD_WIDTH } from './theme'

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

export function paintBoard(
  ctx: CanvasRenderingContext2D,
  board: Board,
  winCells: Coord[],
): number {
  const padding = 90
  const gap = 14
  const boardWidth = CARD_WIDTH - padding * 2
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

  const winners = new Set(winCells.map(([row, col]) => `${row}:${col}`))

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cx = originX + col * (cell + gap) + cell / 2
      const cy = originY + row * (cell + gap) + cell / 2

      ctx.beginPath()
      ctx.arc(cx, cy, cell / 2, 0, Math.PI * 2)
      ctx.fillStyle = '#0a1024'
      ctx.fill()

      const value = board[row][col]
      if (value === 0) continue

      const disc = ctx.createRadialGradient(
        cx - cell * 0.15,
        cy - cell * 0.18,
        cell * 0.05,
        cx,
        cy,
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
      ctx.arc(cx, cy, cell / 2 - 2, 0, Math.PI * 2)
      ctx.fillStyle = disc
      ctx.fill()

      if (!winners.has(`${row}:${col}`)) continue
      ctx.beginPath()
      ctx.arc(cx, cy, cell / 2 - 2, 0, Math.PI * 2)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 7
      ctx.stroke()
      ctx.save()
      ctx.shadowColor = 'rgba(255,255,255,0.85)'
      ctx.shadowBlur = 28
      ctx.stroke()
      ctx.restore()
      ctx.beginPath()
      ctx.arc(cx, cy, cell * 0.14, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.92)'
      ctx.fill()
    }
  }

  return originY + boardHeight
}
