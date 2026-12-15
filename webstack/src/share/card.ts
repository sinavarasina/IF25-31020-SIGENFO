import type { Board, Coord } from '@/game/board'
import type { GameResult, Stats } from '@/game/session'
import type { Messages } from '@/i18n/types'
import { paintBoard } from './drawBoard'
import { CARD_FONT, CARD_HEIGHT, CARD_WIDTH, RESULT_COLOR } from './theme'

export type CardInput = {
  board: Board
  result: GameResult
  name: string
  winCells: Coord[]
  stats: Stats
  messages: Messages
}

function paintBackground(ctx: CanvasRenderingContext2D): void {
  const base = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT)
  base.addColorStop(0, '#141c3a')
  base.addColorStop(0.5, '#0b1020')
  base.addColorStop(1, '#070a14')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  const glow = ctx.createRadialGradient(
    CARD_WIDTH / 2,
    240,
    0,
    CARD_WIDTH / 2,
    240,
    780,
  )
  glow.addColorStop(0, 'rgba(59,130,246,0.30)')
  glow.addColorStop(1, 'rgba(59,130,246,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
}

function paintHeader(ctx: CanvasRenderingContext2D, input: CardInput): void {
  const { messages, result } = input
  ctx.textAlign = 'center'
  ctx.fillStyle = '#8b97b5'
  ctx.font = `600 30px ${CARD_FONT}`
  ctx.fillText(messages.share.cardKicker, CARD_WIDTH / 2, 190)

  ctx.fillStyle = RESULT_COLOR[result]
  ctx.font = `800 104px ${CARD_FONT}`
  ctx.fillText(messages.result.titles[result], CARD_WIDTH / 2, 350)

  ctx.fillStyle = '#c3cce0'
  ctx.font = `400 34px ${CARD_FONT}`
  ctx.fillText(messages.share.cardNotes[result], CARD_WIDTH / 2, 415)

  const name = input.name.trim().slice(0, 24)
  if (name) {
    ctx.fillStyle = '#e8edf9'
    ctx.font = `700 46px ${CARD_FONT}`
    ctx.fillText(name, CARD_WIDTH / 2, 510)
  }
}

function paintFooter(
  ctx: CanvasRenderingContext2D,
  stats: Stats,
  boardBottom: number,
  messages: Messages,
): void {
  const statsY = boardBottom + 150
  const columns = [
    { label: messages.share.cardWin, value: stats.win, color: '#22c55e' },
    { label: messages.share.cardLose, value: stats.lose, color: '#ef4444' },
    { label: messages.share.cardDraw, value: stats.draw, color: '#8b97b5' },
  ]
  columns.forEach((entry, index) => {
    const centerX = CARD_WIDTH / 2 + (index - 1) * 250
    ctx.fillStyle = entry.color
    ctx.font = `800 64px ${CARD_FONT}`
    ctx.fillText(String(entry.value), centerX, statsY)
    ctx.fillStyle = '#8b97b5'
    ctx.font = `600 24px ${CARD_FONT}`
    ctx.fillText(entry.label, centerX, statsY + 38)
  })

  ctx.fillStyle = '#5c688a'
  ctx.font = `500 26px ${CARD_FONT}`
  ctx.fillText(messages.share.cardCta, CARD_WIDTH / 2, CARD_HEIGHT - 150)
  ctx.fillStyle = '#3b82f6'
  ctx.font = `700 30px ${CARD_FONT}`
  ctx.fillText(messages.share.cardFooter, CARD_WIDTH / 2, CARD_HEIGHT - 105)
}

/** Kartu 1080x1920 (9:16) supaya pas dipilih di lembar berbagi Instagram. */
export function buildShareCard(input: CardInput): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return Promise.reject(new Error(input.messages.share.canvasUnsupported))
  }

  paintBackground(ctx)
  paintHeader(ctx, input)
  const boardBottom = paintBoard(ctx, input.board, input.winCells)
  paintFooter(ctx, input.stats, boardBottom, input.messages)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error(input.messages.share.blobFailed))
    }, 'image/png')
  })
}
