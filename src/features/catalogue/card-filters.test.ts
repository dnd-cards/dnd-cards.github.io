import { readFileSync } from "node:fs"
import { expect, it } from "vitest"

import { filterCards, filterKey, getCardFilters } from "./card-filters"
import { parseCatalogue } from "./catalogue"
import { categories } from "./categories"

const fixture = parseCatalogue(JSON.parse(readFileSync(new URL("../../../fixtures/synthetic/catalogue.json", import.meta.url), "utf8"))).cards[0]

it("offers category-specific choices and skips filters that do not narrow the catalogue", () => {
  const classes = [{ ...fixture, groups: ["fighter"] }, { ...fixture, groups: ["wizard"] }]
  const feats = [{ ...fixture, groups: ["general"] }, { ...fixture, groups: ["epic-boons"] }]

  expect(getCardFilters("classes", classes)[0].options).toEqual(["Fighter", "Wizard"])
  expect(getCardFilters("feats", feats)[0].options).toEqual(["Epic Boon", "General"])
})

it("offers Source book across categories when at least two known sources are present", () => {
  const phb = { ...fixture, groups: ["wizard"], source: { book: "PHB", year: 2024 } }
  const mpmm = { ...fixture, groups: ["fighter"], source: { book: "MPMM" } }
  const unknown = { ...fixture, source: undefined }

  for (const { id } of categories) {
    const filters = getCardFilters(id, [phb, mpmm, unknown])
    expect(filters.at(-1)).toMatchObject({ label: "Source book", options: ["MPMM", "PHB 2024"] })
    expect(filterCards([phb, mpmm, unknown], filters, new Set([filterKey("source", "PHB 2024")]))).toEqual([phb])
    expect(getCardFilters(id, [phb, unknown]).some((filter) => filter.id === "source")).toBe(false)
  }

  expect(getCardFilters("backgrounds", [phb, phb])).toEqual([])
  expect(getCardFilters("species", [phb, mpmm])[0].advanced).toBe(false)
  expect(getCardFilters("spells", [phb, mpmm]).at(-1)?.advanced).toBe(true)
})

it("combines picks within a group and narrows results across groups", () => {
  const spell = (name: string, level: number, classes: string[], duration: string) => ({
    ...fixture, name, spell: { level, classes, duration, casting: "Act." },
  })
  const cards = [
    spell("Acid Splash", 0, ["Wizard"], "Inst."),
    spell("Produce Flame", 0, ["Druid"], "C - 1m"),
    spell("Bless", 1, ["Cleric"], "C-1m"),
    spell("Mage Armor", 1, ["Wizard"], "8h"),
  ]
  const filters = getCardFilters("spells", cards)
  expect(filters.find(({ id }) => id === "casting")).toBeUndefined()
  expect(filters.find(({ id }) => id === "duration")?.options).toContain("1 Minute")

  const picks = new Set([filterKey("class", "Wizard"), filterKey("class", "Druid"), filterKey("level", "Cantrips")])
  expect(filterCards(cards, filters, picks).map(({ name }) => name)).toEqual(["Acid Splash", "Produce Flame"])
  picks.add(filterKey("concentration", "Concentration"))
  expect(filterCards(cards, filters, picks).map(({ name }) => name)).toEqual(["Produce Flame"])
})
