import type { Board, Coord } from '@/game/board'
import type { GameResult, Stats } from '@/game/session'
import type { Messages } from '@/i18n/types'
import type { DiscSkinId } from '@/theme/appearance'
import { paintFooter, paintPill } from './cardSections'
import { paintBoard } from './drawBoard'
import {
  CARD_FONT,
  CARD_HEIGHT,
  CARD_WIDTH,
  readCardPalette,
  resultColor,
} from './theme'
import type { CardPalette } from './theme'

export type CardInput = {
  board: Board
  result: GameResult
  name: string
  opponentLabel: string
  moveCount: number
  winCells: Coord[]
  stats: Stats
  p1Skin: DiscSkinId
  p2Skin: DiscSkinId
  messages: Messages
}

function paintHeader(
  ctx: CanvasRenderingContext2D,
  input: CardInput,
  palette: CardPalette,
): void {
  const { messages, result } = input
  ctx.textAlign = 'center'
  ctx.fillStyle = palette.accent
  ctx.fillRect(0, 0, CARD_WIDTH, 14)

  ctx.fillStyle = palette.muted
  ctx.font = `700 28px ${CARD_FONT}`
  ctx.fillText(messages.share.cardKicker, CARD_WIDTH / 2, 145)

  const meta = messages.share.cardMeta(input.opponentLabel, input.moveCount)
  paintPill(ctx, meta, 215, palette.surface, palette.text)

  ctx.fillStyle = resultColor(palette, result)
  ctx.font = `800 104px ${CARD_FONT}`
  ctx.fillText(messages.result.titles[result], CARD_WIDTH / 2, 365)

  ctx.fillStyle = palette.muted
  ctx.font = `500 34px ${CARD_FONT}`
  ctx.fillText(messages.share.cardNotes[result], CARD_WIDTH / 2, 430)

  const name = input.name.trim().slice(0, 24)
  if (name) paintPill(ctx, name, 515, palette.surfaceAlt, palette.text)
}

export function buildShareCard(input: CardInput): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return Promise.reject(new Error(input.messages.share.canvasUnsupported))
  }

  const palette = readCardPalette()
  ctx.fillStyle = palette.bg
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  paintHeader(ctx, input, palette)
  const boardBottom = paintBoard(
    ctx,
    input.board,
    input.winCells,
    palette,
    input.p1Skin,
    input.p2Skin,
  )
  paintFooter(ctx, input.stats, boardBottom, input.messages, palette)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error(input.messages.share.blobFailed))
    }, 'image/png')
  })
}
