import {
  clip, closePath, Duplex, endPath, lineTo, moveTo, PDFDocument, type PDFEmbeddedPage,
  type PDFPage, popGraphicsState, PrintScaling, pushGraphicsState, rectangle, rgb,
} from "pdf-lib"

import type { PrintPaper } from "./print-paper-sizes"

const mm = (value: number) => value * 72 / 25.4
const cardWidth = mm(63)
const cardHeight = mm(88)
const paperEdgeMargin = mm(5)
const bleed = mm(5)
const bleedUnderlap = mm(0.25)
const markLength = mm(1.6)

type Point = [x: number, y: number]
type Slot = { column: number; row: number; art: PDFEmbeddedPage }
type PlacedSlot = Slot & { x: number; y: number }
type PrintAsset = { url: string; name: string }

async function embedCard(document: PDFDocument, asset: PrintAsset, signal: AbortSignal) {
  try {
    const response = await fetch(asset.url, { signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const source = await PDFDocument.load(await response.arrayBuffer())
    if (source.getPageCount() !== 1) throw new Error("Expected one card per PDF.")

    const page = source.getPage(0)
    const { x, y, width, height } = page.getTrimBox()
    if (page.getRotation().angle !== 0 || Math.abs(width - cardWidth) > mm(0.1) || Math.abs(height - cardHeight) > mm(0.1)) {
      throw new Error("Expected an upright 63 × 88 mm trim box.")
    }

    return await document.embedPage(page, { left: x, bottom: y, right: x + width, top: y + height })
  } catch (error) {
    signal.throwIfAborted()
    throw new Error(`Could not use the print PDF for ${asset.name}.`, { cause: error })
  }
}

function drawMirrored(
  page: PDFPage, slot: PlacedSlot, polygon: Point[],
  mirrorAtX: number | undefined, mirrorAtY: number | undefined,
) {
  const { x, y } = slot
  const overlapX = mirrorAtX === undefined ? 0 : mirrorAtX === x ? bleedUnderlap : -bleedUnderlap
  const overlapY = mirrorAtY === undefined ? 0 : mirrorAtY === y ? bleedUnderlap : -bleedUnderlap
  const reflection = {
    x: mirrorAtX === undefined ? x : 2 * mirrorAtX - x,
    y: mirrorAtY === undefined ? y : 2 * mirrorAtY - y,
    xScale: (mirrorAtX === undefined ? cardWidth : -cardWidth) / slot.art.width,
    yScale: (mirrorAtY === undefined ? cardHeight : -cardHeight) / slot.art.height,
  }
  const clipPoints = polygon.map(([px, py]): Point => [
    px === mirrorAtX ? px + overlapX : px,
    py === mirrorAtY ? py + overlapY : py,
  ])
  page.pushOperators(
    pushGraphicsState(), moveTo(...clipPoints[0]), ...clipPoints.slice(1).map((point) => lineTo(...point)),
    closePath(), clip(), endPath(),
  )
  // Underpaint the join, then draw the exact reflection so the underlap never shifts the visible artwork.
  page.drawPage(slot.art, { ...reflection, x: reflection.x + overlapX, y: reflection.y + overlapY })
  page.drawPage(slot.art, reflection)
  page.pushOperators(popGraphicsState())
}

function drawBleed(page: PDFPage, slot: PlacedSlot, occupied: (column: number, row: number) => boolean) {
  const { x, y, column, row } = slot
  const left = !occupied(column - 1, row)
  const right = !occupied(column + 1, row)
  const top = !occupied(column, row - 1)
  const bottom = !occupied(column, row + 1)
  const topLeft = occupied(column - 1, row - 1)
  const topRight = occupied(column + 1, row - 1)
  const bottomLeft = occupied(column - 1, row + 1)
  const bottomRight = occupied(column + 1, row + 1)
  const w = x + cardWidth
  const h = y + cardHeight

  // Where two exposed edges meet in the same empty slot, bevel their clips so neither covers the other.
  if (left) drawMirrored(page, slot, [[x, y], [x, h], [x - bleed, h - (topLeft ? bleed : 0)], [x - bleed, y + (bottomLeft ? bleed : 0)]], x, undefined)
  if (right) drawMirrored(page, slot, [[w, y], [w, h], [w + bleed, h - (topRight ? bleed : 0)], [w + bleed, y + (bottomRight ? bleed : 0)]], w, undefined)
  if (top) drawMirrored(page, slot, [[x, h], [w, h], [w - (topRight ? bleed : 0), h + bleed], [x + (topLeft ? bleed : 0), h + bleed]], undefined, h)
  if (bottom) drawMirrored(page, slot, [[x, y], [w, y], [w - (bottomRight ? bleed : 0), y - bleed], [x + (bottomLeft ? bleed : 0), y - bleed]], undefined, y)

  for (const [horizontal, vertical, diagonal, edgeX, edgeY, dx, dy] of [
    [left, top, topLeft, x, h, -bleed, bleed],
    [right, top, topRight, w, h, bleed, bleed],
    [left, bottom, bottomLeft, x, y, -bleed, -bleed],
    [right, bottom, bottomRight, w, y, bleed, -bleed],
  ] as const) {
    if (horizontal && vertical && !diagonal) {
      drawMirrored(page, slot, [[edgeX, edgeY], [edgeX + dx, edgeY], [edgeX + dx, edgeY + dy], [edgeX, edgeY + dy]], edgeX, edgeY)
    }
  }
}

function addSheet(document: PDFDocument, paper: PrintPaper, slots: Slot[]) {
  const { widthMm, heightMm, columns, rows } = paper
  const paperWidth = mm(widthMm)
  const paperHeight = mm(heightMm)
  const page = document.addPage([paperWidth, paperHeight])
  const leftMargin = (paperWidth - columns * cardWidth) / 2
  const topMargin = (paperHeight - rows * cardHeight) / 2
  const placements = slots.map((slot) => ({
    ...slot,
    x: leftMargin + slot.column * cardWidth,
    y: paperHeight - topMargin - (slot.row + 1) * cardHeight,
  }))
  const occupiedSlots = new Set(slots.map(({ column, row }) => row * columns + column))
  const occupied = (column: number, row: number) =>
    column >= 0 && column < columns && row >= 0 && row < rows && occupiedSlots.has(row * columns + column)

  // Trim only the bleed near the sheet edge. Card geometry and shared cut marks retain their full size.
  page.pushOperators(
    pushGraphicsState(),
    rectangle(paperEdgeMargin, paperEdgeMargin, paperWidth - 2 * paperEdgeMargin, paperHeight - 2 * paperEdgeMargin),
    clip(), endPath(),
  )
  for (const slot of placements) drawBleed(page, slot, occupied)
  page.pushOperators(popGraphicsState())

  const corners = new Map<number, Point>()
  for (const slot of placements) {
    const { x, y, column, row } = slot
    page.pushOperators(pushGraphicsState(), rectangle(x, y, cardWidth, cardHeight), clip(), endPath())
    page.drawPage(slot.art, { x, y, width: cardWidth, height: cardHeight })
    page.pushOperators(popGraphicsState())

    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const corner = (row + 1 - dy) * (columns + 1) + column + dx
      corners.set(corner, [x + dx * cardWidth, y + dy * cardHeight])
    }
  }

  const guide = { thickness: 0.4, color: rgb(0, 0, 0) }
  for (const [x, y] of corners.values()) {
    page.drawLine({ ...guide, start: { x: x - markLength, y }, end: { x: x + markLength, y } })
    page.drawLine({ ...guide, start: { x, y: y - markLength }, end: { x, y: y + markLength } })
  }
}

export async function createPrintPdf(paper: PrintPaper, cards: PrintAsset[], back: PrintAsset | undefined, signal: AbortSignal) {
  if (cards.length === 0) throw new Error("Add at least one card to the deck before printing.")

  const document = await PDFDocument.create()
  document.setTitle(`D&D Cards — ${paper.name} print sheets`)
  const preferences = document.catalog.getOrCreateViewerPreferences()
  preferences.setPrintScaling(PrintScaling.None)
  if (back) preferences.setDuplex(Duplex.DuplexFlipLongEdge)
  const backArt = back && await embedCard(document, back, signal)
  const { columns, rows } = paper
  const cardsPerSheet = columns * rows

  for (let start = 0; start < cards.length; start += cardsPerSheet) {
    signal.throwIfAborted()
    const fronts = await Promise.all(cards.slice(start, start + cardsPerSheet).map((card) => embedCard(document, card, signal)))
    const slots = fronts.map((art, index) => ({ column: index % columns, row: Math.floor(index / columns), art }))
    addSheet(document, paper, slots)

    // A portrait sheet flipped on its long edge reverses the slot columns.
    if (backArt) addSheet(document, paper, slots.map(({ column, row }) => ({ column: columns - 1 - column, row, art: backArt })))
  }

  signal.throwIfAborted()
  return document.save()
}
