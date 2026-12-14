import { decodePDFRawStream, Duplex, PDFArray, PDFDocument, type PDFPage, PDFRawStream, PrintScaling } from "pdf-lib"
import { afterEach, expect, it, vi } from "vitest"

import { createPrintPdf } from "./create-print-pdf"
import { paperSizes } from "./print-paper-sizes"

const mm = (value: number) => value * 72 / 25.4

function sheetClips(page: PDFPage) {
  const contents = page.node.Contents()
  if (!(contents instanceof PDFArray)) throw new Error("Expected a sheet content stream.")

  const stream = contents.lookup(0, PDFRawStream)
  const operators = new TextDecoder().decode(decodePDFRawStream(stream).decode())
  return [...operators.matchAll(/^([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) re\nW\nn$/gm)]
    .map(([, x, y, width, height]) => [x, y, width, height].map(Number))
}

afterEach(() => vi.restoreAllMocks())

it.each([
  { paper: paperSizes[0], width: 210, height: 297, columns: 3, capacity: 9 },
  { paper: paperSizes[1], width: 297, height: 420, columns: 4, capacity: 16 },
  { paper: paperSizes[2], width: 215.9, height: 279.4, columns: 3, capacity: 9 },
])("keeps true-size shared cuts and long-edge alignment on $paper.name", async ({ paper, width, height, columns, capacity }) => {
  const source = await PDFDocument.create()
  source.addPage([mm(63), mm(88)]).drawText("Sample card")
  const cardBytes = new Uint8Array(await source.save())
  const fetchCard = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(cardBytes))
  const cards = Array.from({ length: capacity + 1 }, (_, index) => ({ name: `Card ${index}`, url: `/card-${index}.pdf` }))
  const back = { name: "Astral", url: "/back.pdf" }
  const signal = new AbortController().signal
  const duplex = await PDFDocument.load(await createPrintPdf(paper, cards, back, signal))
  const pages = duplex.getPages()
  const cardTrims = (page: PDFPage) => sheetClips(page).slice(1)

  expect(pages).toHaveLength(4)
  expect(pages.map((page) => cardTrims(page).length)).toEqual([capacity, capacity, 1, 1])
  expect(pages[0].getWidth()).toBeCloseTo(mm(width))
  expect(pages[0].getHeight()).toBeCloseTo(mm(height))
  const [[inkX, inkY, inkWidth, inkHeight]] = sheetClips(pages[0])
  expect(inkX).toBeCloseTo(mm(5))
  expect(inkY).toBeCloseTo(mm(5))
  expect(inkWidth).toBeCloseTo(mm(width - 10))
  expect(inkHeight).toBeCloseTo(mm(height - 10))
  const [first, second] = cardTrims(pages[0])
  expect(first[2]).toBeCloseTo(mm(63))
  expect(first[3]).toBeCloseTo(mm(88))
  expect(second[0] - first[0]).toBeCloseTo(first[2])

  const [[frontX, frontY]] = cardTrims(pages[2])
  const [[backX, backY]] = cardTrims(pages[3])
  expect(frontX).toBeCloseTo(mm((width - columns * 63) / 2))
  expect(backX - frontX).toBeCloseTo(mm((columns - 1) * 63))
  expect(backY).toBeCloseTo(frontY)
  expect(duplex.catalog.getOrCreateViewerPreferences().getDuplex()).toBe(Duplex.DuplexFlipLongEdge)
  expect(duplex.catalog.getOrCreateViewerPreferences().getPrintScaling()).toBe(PrintScaling.None)
  expect(fetchCard.mock.calls.filter(([url]) => url === back.url)).toHaveLength(1)

  const frontOnly = await PDFDocument.load(await createPrintPdf(paper, cards, undefined, signal))
  expect(frontOnly.getPages().map((page) => cardTrims(page).length)).toEqual([capacity, 1])
})
