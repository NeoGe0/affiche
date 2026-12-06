import type { BadgeOptions } from "../../types"
import { STAR } from "./badges"
import { fontBaseName } from "./fontName"

export const BADGE_FONT = "Oswald-Medium.ttf"
const REFERENCE_WIDTH = 400

const STAR_SIZE_RATIO = 0.62
const STAR_GAP_RATIO = 0.22

type Ctx = CanvasRenderingContext2D

interface Paint {
  unit: number
  textSize: number
  backgroundSize: number
  text: string
  background: string

  backgroundOutline: string

  textTint: (share: number) => string
}

function rgba(hex: string, opacity: number): string {
  const h = hex.replace("#", "")
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  return `rgba(${r}, ${g}, ${b}, ${opacity})`
}

function setBadgeFont(ctx: Ctx, size: number): number {
  const px = Math.max(1, Math.round(size))
  ctx.font = `${px}px "${fontBaseName(BADGE_FONT)}", "Oswald", "Arial Narrow", sans-serif`
  return px
}

function widthOf(ctx: Ctx, label: string, fontSize: number): number {
  if (!label.startsWith(STAR)) return ctx.measureText(label).width
  return (
    fontSize * (STAR_SIZE_RATIO + STAR_GAP_RATIO) +
    ctx.measureText(label.slice(STAR.length)).width
  )
}

function drawLabel(ctx: Ctx, x: number, centreY: number, label: string, fontSize: number) {
  if (label.startsWith(STAR)) {
    const radius = (fontSize * STAR_SIZE_RATIO) / 2
    ctx.beginPath()
    for (let point = 0; point < 10; point++) {
      const reach = point % 2 === 0 ? radius : radius * 0.45
      const angle = -Math.PI / 2 + (point * Math.PI) / 5
      ctx.lineTo(x + radius + reach * Math.cos(angle), centreY + reach * Math.sin(angle))
    }
    ctx.closePath()
    ctx.fill()
    x += fontSize * (STAR_SIZE_RATIO + STAR_GAP_RATIO)
    label = label.slice(STAR.length)
  }
  ctx.fillText(label, x, centreY)
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

function row(
  ctx: Ctx, labels: string[], fontSize: number, pad: number, gap: number, inset: number,
  corner: BadgeOptions["corner"]
) {
  const widths = labels.map((label) => widthOf(ctx, label, fontSize) + 2 * pad)
  const total = sum(widths) + gap * (labels.length - 1)
  const x = corner === "left" ? inset : ctx.canvas.width - inset - total
  return { widths, total, x }
}

function drawPills(ctx: Ctx, labels: string[], p: Paint, corner: BadgeOptions["corner"]) {
  const { unit } = p
  const fontSize = setBadgeFont(ctx, 15 * unit * p.textSize)
  const pad = 9 * unit * p.backgroundSize
  const height = fontSize + 2 * 5.5 * unit * p.backgroundSize
  const top = 16 * unit
  const gap = 6 * unit
  const layout = row(ctx, labels, fontSize, pad, gap, 16 * unit, corner)
  let { x } = layout

  labels.forEach((label, index) => {
    const width = layout.widths[index]
    ctx.beginPath()
    ctx.roundRect(x, top, width, height, Math.min(6 * unit, height / 2))
    ctx.fillStyle = p.background
    ctx.fill()
    ctx.lineWidth = Math.max(1, Math.round(unit))
    ctx.strokeStyle = p.backgroundOutline
    ctx.stroke()
    ctx.fillStyle = p.text
    drawLabel(ctx, x + pad, top + height / 2, label, fontSize)
    x += width + gap
  })
}

function drawGhost(ctx: Ctx, labels: string[], p: Paint, corner: BadgeOptions["corner"]) {
  const { unit } = p
  const fontSize = setBadgeFont(ctx, 15 * unit * p.textSize)
  const gap = 13 * unit * p.textSize
  const centreY = 14 * unit + fontSize / 2 + 5.5 * unit
  const layout = row(ctx, labels, fontSize, 0, gap, 18 * unit, corner)
  let { x } = layout

  const reachX = 8 * unit * p.backgroundSize
  const reachY = fontSize / 2 + 3.5 * unit * p.backgroundSize
  ctx.beginPath()
  ctx.roundRect(x - reachX, centreY - reachY, layout.total + 2 * reachX, 2 * reachY,
    Math.min(6 * unit, reachY))
  ctx.fillStyle = p.background
  ctx.fill()

  ctx.fillStyle = p.text
  labels.forEach((label, index) => {
    drawLabel(ctx, x, centreY, label, fontSize)
    x += layout.widths[index] + gap
  })
}

function drawTabs(ctx: Ctx, labels: string[], p: Paint, corner: BadgeOptions["corner"]) {
  const { unit } = p
  const fontSize = setBadgeFont(ctx, 17 * unit * p.textSize)
  const pad = 9 * unit * p.backgroundSize
  const height = fontSize + 2 * 8.5 * unit * p.backgroundSize
  const gap = 4 * unit
  const layout = row(ctx, labels, fontSize, pad, gap, 22 * unit, corner)
  let { x } = layout
  const radius = Math.min(6 * unit, height / 2)

  labels.forEach((label, index) => {
    const width = layout.widths[index]
    ctx.beginPath()
    ctx.roundRect(x, 0, width, height, [0, 0, radius, radius])
    ctx.fillStyle = p.background
    ctx.fill()
    ctx.fillStyle = p.text
    drawLabel(ctx, x + pad, height / 2, label, fontSize)
    x += width + gap
  })
}

function drawBand(ctx: Ctx, labels: string[], p: Paint) {
  const { unit } = p
  const fontSize = setBadgeFont(ctx, 14 * unit * p.textSize)
  const gap = 12 * unit * p.textSize
  const rule = Math.max(1, Math.round(unit))
  const height = fontSize + 2 * 10 * unit * p.backgroundSize
  const centreY = height / 2
  const tick = 6 * unit * p.textSize

  ctx.fillStyle = p.background
  ctx.fillRect(0, 0, ctx.canvas.width, height)

  const widths = labels.map((label) => widthOf(ctx, label, fontSize))
  const total = sum(widths) + (2 * gap + rule) * (labels.length - 1)
  let x = (ctx.canvas.width - total) / 2

  labels.forEach((label, index) => {
    if (index) {
      ctx.fillStyle = p.textTint(0.4)
      ctx.fillRect(x + gap, centreY - tick, rule, 2 * tick)
      x += 2 * gap + rule
    }
    ctx.fillStyle = p.text
    drawLabel(ctx, x, centreY, label, fontSize)
    x += widths[index]
  })
}

function drawTitleLine(ctx: Ctx, labels: string[], p: Paint, titleBottom: number | null) {
  const { unit } = p
  const fontSize = setBadgeFont(ctx, 14 * unit * p.textSize)
  const separator = "·"
  const gap = 9 * unit * p.textSize
  const separatorWidth = ctx.measureText(separator).width
  const { width: canvasWidth, height: canvasHeight } = ctx.canvas

  const widths = labels.map((label) => widthOf(ctx, label, fontSize))
  const total = sum(widths) + (2 * gap + separatorWidth) * (labels.length - 1)

  const centreY = Math.min(
    titleBottom !== null ? titleBottom + 15 * unit + fontSize / 2 : canvasHeight - 60 * unit,
    canvasHeight - 16 * unit
  )

  ctx.fillStyle = p.text
  let x = (canvasWidth - total) / 2
  labels.forEach((label, index) => {
    if (index) {
      ctx.fillText(separator, x + gap, centreY)
      x += 2 * gap + separatorWidth
    }
    drawLabel(ctx, x, centreY, label, fontSize)
    x += widths[index]
  })

  const margin = 24 * unit
  const clearance = 10 * unit
  const rule = Math.max(1, Math.round(unit))
  const leftEnd = (canvasWidth - total) / 2 - clearance
  const rightStart = (canvasWidth + total) / 2 + clearance
  if (leftEnd > margin) {
    ctx.fillStyle = p.textTint(0.35)
    ctx.fillRect(margin, centreY, leftEnd - margin, rule)
    ctx.fillRect(rightStart, centreY, canvasWidth - margin - rightStart, rule)
  }
}

export function drawBadges(
  ctx: Ctx,
  labels: string[],
  o: BadgeOptions,
  titleBottom: number | null
) {
  if (labels.length === 0) return

  const paint: Paint = {
    unit: ctx.canvas.width / REFERENCE_WIDTH,
    textSize: o.text_size,
    backgroundSize: o.background_size,
    text: rgba(o.text_color, o.text_opacity),
    background: rgba(o.background_color, o.background_opacity),
    backgroundOutline: `rgba(255, 255, 255, ${0.4 * o.background_opacity})`,
    textTint: (share) => rgba(o.text_color, o.text_opacity * share),
  }

  ctx.save()
  ctx.textBaseline = "middle"
  ctx.textAlign = "left"

  if (o.layout === "band") drawBand(ctx, labels, paint)
  else if (o.layout === "title") drawTitleLine(ctx, labels, paint, titleBottom)
  else if (o.layout === "tabs") drawTabs(ctx, labels, paint, o.corner)
  else if (o.layout === "ghost") drawGhost(ctx, labels, paint, o.corner)
  else drawPills(ctx, labels, paint, o.corner)

  ctx.restore()
}
