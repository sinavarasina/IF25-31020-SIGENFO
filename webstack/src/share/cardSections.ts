import type { Stats } from '@/game/session'
import type { Messages } from '@/i18n/types'
import { roundedRect } from './drawBoard'
import { CARD_FONT, CARD_HEIGHT, CARD_WIDTH } from './theme'
import type { CardPalette } from './theme'

export function paintPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  bg: string,
  fg: string,
): void {
  ctx.font = `700 30px ${CARD_FONT}`
  const width = ctx.measureText(text).width + 56
  ctx.fillStyle = bg
  roundedRect(ctx, (CARD_WIDTH - width) / 2, y - 34, width, 52, 26)
  ctx.fill()
  ctx.fillStyle = fg
  ctx.fillText(text, CARD_WIDTH / 2, y + 2)
}

export function paintFooter(
  ctx: CanvasRenderingContext2D,
  stats: Stats,
  boardBottom: number,
  messages: Messages,
  palette: CardPalette,
): void {
  const boxY = boardBottom + 96
  const boxW = 264
  const boxH = 148
  const gap = 28
  const startX = (CARD_WIDTH - (boxW * 3 + gap * 2)) / 2
  const columns = [
    { label: messages.share.cardWin, value: stats.win, color: palette.win },
    { label: messages.share.cardLose, value: stats.lose, color: palette.lose },
    { label: messages.share.cardDraw, value: stats.draw, color: palette.draw },
  ]
  columns.forEach((entry, index) => {
    const x = startX + index * (boxW + gap)
    const cx = x + boxW / 2
    ctx.fillStyle = palette.surface
    roundedRect(ctx, x, boxY, boxW, boxH, 24)
    ctx.fill()
    ctx.fillStyle = entry.color
    ctx.font = `800 62px ${CARD_FONT}`
    ctx.fillText(String(entry.value), cx, boxY + 80)
    ctx.fillStyle = palette.muted
    ctx.font = `700 24px ${CARD_FONT}`
    ctx.fillText(entry.label, cx, boxY + 122)
  })

  ctx.fillStyle = palette.faint
  ctx.font = `600 28px ${CARD_FONT}`
  ctx.fillText(messages.share.cardCta, CARD_WIDTH / 2, CARD_HEIGHT - 148)
  ctx.fillStyle = palette.accent
  ctx.font = `700 30px ${CARD_FONT}`
  ctx.fillText(messages.share.cardFooter, CARD_WIDTH / 2, CARD_HEIGHT - 100)
}
