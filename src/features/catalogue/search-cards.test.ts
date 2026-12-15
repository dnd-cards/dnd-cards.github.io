import { readFileSync } from "node:fs"
import { expect, it } from "vitest"

import { parseCatalogue } from "./catalogue"
import { searchCards } from "./search-cards"

const fixture = parseCatalogue(JSON.parse(readFileSync(new URL("../../../fixtures/synthetic/catalogue.json", import.meta.url), "utf8"))).cards[0]
const cards = [
  { ...fixture, name: "Tasha’s Mind Whip", subtitle: "Enchantment • Level 2" },
  { ...fixture, category: "feats" as const, name: "Fey-Touched", subtitle: "General Feat" },
  { ...fixture, category: "backgrounds" as const, name: "Féy Wanderer", subtitle: undefined },
]

it("matches titles and subtitles across categories without case, punctuation, or accent sensitivity", () => {
  expect(searchCards(cards, "fey")).toEqual(cards.slice(1))
  expect(searchCards(cards, "  GENERAL   fey touched ")).toEqual([cards[1]])
  expect(searchCards(cards, "tasha's level 2")).toEqual([cards[0]])
  expect(searchCards(cards, "fey wizard")).toEqual([])
  expect(searchCards(cards, "—")).toEqual([])
})
