import { COLS, ROWS } from '@/game/board'
import type { Board, Coord } from '@/game/board'
import type { DiscSkinId } from '@/theme/appearance'
import { paintDiscSkin } from './paintSkin'
import { CARD_WIDTH } from './theme'
import type { CardPalette } from './theme'

export function roundedRect(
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
  palette: CardPalette,
  p1Skin: DiscSkinId,
  p2Skin: DiscSkinId,
): number {
  const padding = 90
  const gap = 16
  const boardWidth = CARD_WIDTH - padding * 2
  const cell = (boardWidth - gap * (COLS - 1)) / COLS
  const boardHeight = cell * ROWS + gap * (ROWS - 1)
  const originX = padding
  const originY = 630

  ctx.fillStyle = palette.boardBg
  roundedRect(
    ctx,
    originX - 28,
    originY - 28,
    boardWidth + 56,
    boardHeight + 56,
    36,
  )
  ctx.fill()

  const winners = new Set(winCells.map(([row, col]) => `${row}:${col}`))
  const radius = cell / 2

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cx = originX + col * (cell + gap) + radius
      const cy = originY + row * (cell + gap) + radius

      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fillStyle = palette.cellBg
      ctx.fill()

      const value = board[row][col]
      if (value === 0) continue

      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fillStyle = value === 1 ? palette.p1Color : palette.p2Color
      ctx.fill()

      paintDiscSkin(
        ctx,
        value === 1 ? p1Skin : p2Skin,
        cx,
        cy,
        radius,
        palette.discInk,
      )

      if (!winners.has(`${row}:${col}`)) continue
      ctx.beginPath()
      ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2)
      ctx.strokeStyle = palette.winRing
      ctx.lineWidth = 8
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy, radius - 10, 0, Math.PI * 2)
      ctx.strokeStyle = palette.bg
      ctx.lineWidth = 4
      ctx.stroke()
    }
  }

  return originY + boardHeight
}
