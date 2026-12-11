import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

import { cardAssetUrl, resolveAssetBase } from "./asset-urls"
import { parseCatalogue } from "./catalogue"

const fixture = new URL("../../../fixtures/synthetic/", import.meta.url)

function fixtureData() {
  return JSON.parse(readFileSync(new URL("catalogue.json", fixture), "utf8"))
}

describe("the publishing catalogue", () => {
  it("resolves the front and universal back and keeps their geometry", () => {
    const catalogue = parseCatalogue(fixtureData())
    const front = catalogue.cards[0]
    const back = catalogue.card_backs.find(({ id }) => id === front.default_back_id)

    expect(front.trim_mm).toEqual([63, 88])
    expect(front.bleed_mm).toEqual({ left: 0, top: 0, right: 0, bottom: 0 })
    expect(back?.id).toBe(catalogue.default_back_id)

    for (const side of [...catalogue.cards, ...catalogue.card_backs]) {
      expect(readFileSync(new URL(side.assets.print, fixture)).subarray(0, 5).toString()).toBe("%PDF-")
      expect(readFileSync(new URL(side.assets.preview, fixture)).subarray(8, 12).toString()).toBe("WEBP")
    }
  })

  it("preserves a previous export's print profile and permits side-specific bleed", () => {
    const input = fixtureData()
    input.bleed_mm = null
    input.print_profile = "zip-300"
    input.cards[0].print_profile = "zip-300"
    input.cards[0].bleed_mm.left = 1

    expect(parseCatalogue(input)).toMatchObject({
      print_profile: "zip-300",
      bleed_mm: null,
      cards: [{ print_profile: "zip-300", bleed_mm: { left: 1 } }],
    })
  })

  it("rejects missing back references and invalid physical trim", () => {
    const input = fixtureData()
    expect(() => parseCatalogue({ ...input, card_backs: [] })).toThrow()
    expect(() => parseCatalogue({ ...input, trim_mm: [88, 63] })).toThrow()
  })
})

describe("asset URLs", () => {
  const app = new URL("https://dnd-cards.github.io/test/")

  it("resolves app-relative, same-origin and remote directory bases", () => {
    expect(resolveAssetBase("assets", app).href).toBe("https://dnd-cards.github.io/test/assets/")
    expect(resolveAssetBase("/assets", app).href).toBe("https://dnd-cards.github.io/assets/")
    const remote = resolveAssetBase("https://assets.example.org/deck", app)
    expect(cardAssetUrl("spells/cantrips/card-001/print.pdf", remote)).toBe(
      "https://assets.example.org/deck/spells/cantrips/card-001/print.pdf",
    )
  })

  it("rejects asset paths that can escape the configured directory", () => {
    expect(() => cardAssetUrl("../print.pdf", app)).toThrow()
    expect(() => cardAssetUrl("/cards/preview.webp", app)).toThrow()
    expect(() => cardAssetUrl("https://example.org/cards/print.pdf", app)).toThrow()
    expect(() => resolveAssetBase("file:///cards/", app)).toThrow()
  })
})
