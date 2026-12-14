export const paperSizes = [
  { id: "a4", name: "A4", dimensions: "210 × 297 mm", widthMm: 210, heightMm: 297, columns: 3, rows: 3 },
  { id: "a3", name: "A3", dimensions: "297 × 420 mm", widthMm: 297, heightMm: 420, columns: 4, rows: 4 },
  { id: "letter", name: "US Letter", dimensions: "8.5 × 11 in", widthMm: 215.9, heightMm: 279.4, columns: 3, rows: 3 },
] as const

export type PrintPaper = (typeof paperSizes)[number]
