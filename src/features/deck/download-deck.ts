const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  return value
})

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255]
  return (crc ^ 0xffffffff) >>> 0
}

// Store already compressed PDFs without recompressing them on the main thread.
export function zipPdfs(files: { name: string; bytes: ArrayBuffer }[]) {
  const local: BlobPart[] = [], directory: BlobPart[] = []
  let offset = 0, size = 0
  if (files.length >= 0xffff) throw new Error("Too many PDFs for one ZIP.")
  const encoder = new TextEncoder()
  for (const file of files) {
    const name = encoder.encode(file.name)
    const length = file.bytes.byteLength
    const checksum = crc32(new Uint8Array(file.bytes))
    const entry = new DataView(new ArrayBuffer(30))
    const central = new DataView(new ArrayBuffer(46))
    const nextOffset = offset + 30 + name.length + length
    size += 46 + name.length
    if (name.length > 0xffff || nextOffset + size + 22 >= 0xffffffff) {
      throw new Error("This deck is too large for one ZIP. Try a smaller deck.")
    }
    entry.setUint32(0, 0x04034b50, true)
    central.setUint32(0, 0x02014b50, true)
    central.setUint16(4, 20, true)
    for (const [view, start] of [[entry, 4], [central, 6]] as const) {
      view.setUint16(start, 20, true)
      view.setUint16(start + 2, 0x800, true)
      view.setUint16(start + 8, 0x21, true)
      view.setUint32(start + 10, checksum, true)
      view.setUint32(start + 14, length, true)
      view.setUint32(start + 18, length, true)
      view.setUint16(start + 22, name.length, true)
    }
    central.setUint32(42, offset, true)
    local.push(entry.buffer, name, file.bytes)
    directory.push(central.buffer, name)
    offset = nextOffset
  }
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, size, true)
  end.setUint32(16, offset, true)
  return new Blob([...local, ...directory, end.buffer], { type: "application/zip" })
}

export function saveDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
  }
}

export async function downloadDeck(cards: { name: string; url: string }[], signal: AbortSignal) {
  const files: { name: string; bytes: ArrayBuffer }[] = []
  const digits = String(cards.length).length
  for (const [i, card] of cards.entries()) {
    signal.throwIfAborted()
    const stem = card.name.replace(/[^\p{L}\p{N}-]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "card"
    const name = cards.length > 1 ? `${String(i + 1).padStart(digits, "0")}-${stem}.pdf` : `${stem}.pdf`
    try {
      const response = await fetch(card.url, { signal })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const bytes = await response.arrayBuffer()
      if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") throw new Error("Invalid PDF")
      files.push({ name, bytes })
    } catch (error) {
      signal.throwIfAborted()
      throw new Error(`Could not download the PDF for ${card.name}. Please try again.`, { cause: error })
    }
  }
  signal.throwIfAborted()
  const first = files[0]
  if (!first) return
  if (files.length === 1) saveDownload(new Blob([first.bytes], { type: "application/pdf" }), first.name)
  else saveDownload(zipPdfs(files), "dnd-cards-deck.zip")
}
