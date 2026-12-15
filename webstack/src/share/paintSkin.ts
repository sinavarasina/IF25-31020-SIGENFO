import type { DiscSkinId } from '@/theme/appearance'

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  points: readonly [number, number][],
): void {
  ctx.beginPath()
  points.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
}

export function paintDiscSkin(
  ctx: CanvasRenderingContext2D,
  skin: DiscSkinId,
  cx: number,
  cy: number,
  radius: number,
  ink: string,
): void {
  if (skin === 'flat') return
  const scale = (radius * 1.44) / 24
  const ox = cx - 12 * scale
  const oy = cy - 12 * scale
  const pt = (x: number, y: number): [number, number] => [
    ox + x * scale,
    oy + y * scale,
  ]

  ctx.save()
  ctx.strokeStyle = ink
  ctx.fillStyle = ink

  if (skin === 'ring') {
    ctx.globalAlpha = 0.45
    ctx.lineWidth = 2.4 * scale
    ctx.beginPath()
    ctx.arc(cx, cy, 7.5 * scale, 0, Math.PI * 2)
    ctx.stroke()
  } else if (skin === 'star') {
    ctx.globalAlpha = 0.72
    drawPolygon(ctx, [
      pt(12, 4.5),
      pt(14.3, 9.2),
      pt(19.5, 10),
      pt(15.7, 13.6),
      pt(16.6, 18.8),
      pt(12, 16.3),
      pt(7.4, 18.8),
      pt(8.3, 13.6),
      pt(4.5, 10),
      pt(9.7, 9.2),
    ])
    ctx.fill()
  } else if (skin === 'diamond') {
    ctx.globalAlpha = 0.65
    ctx.lineWidth = 2.4 * scale
    drawPolygon(ctx, [pt(12, 4.5), pt(19.5, 12), pt(12, 19.5), pt(4.5, 12)])
    ctx.stroke()
  } else if (skin === 'target') {
    ctx.globalAlpha = 0.55
    ctx.lineWidth = 2 * scale
    ctx.beginPath()
    ctx.arc(cx, cy, 8 * scale, 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = 0.7
    ctx.beginPath()
    ctx.arc(cx, cy, 3 * scale, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.globalAlpha = 0.75
    drawPolygon(ctx, [
      pt(13, 3.5),
      pt(6.5, 13),
      pt(11.5, 13),
      pt(11, 20.5),
      pt(17.5, 11),
      pt(12.5, 11),
    ])
    ctx.fill()
  }

  ctx.restore()
}
