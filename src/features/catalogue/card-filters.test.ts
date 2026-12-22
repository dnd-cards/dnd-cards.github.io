import { readFileSync } from "node:fs"
import { expect, it } from "vitest"

import { filterCards, filterKey, getAppliedCardFilters, getCardFilters } from "./card-filters"
import { parseCatalogue } from "./catalogue"
import { categories } from "./categories"

const fixture = parseCatalogue(JSON.parse(readFileSync(new URL("../../../fixtures/synthetic/catalogue.json", import.meta.url), "utf8"))).cards[0]

it("lists every applied choice with its unique facet key and excludes stale choices", () => {
  const values = () => []
  const facets = [
    { id: "class", label: "Class", values, options: ["Wizard", "Fighter"] },
    { id: "subclass", label: "Subclass", values, options: ["Wizard", "Abjurer"] },
    { id: "ritual", label: "Ritual", values, flag: true, options: ["Ritual"] },
  ]
  const selected = new Set(["class:Fighter", "class:Wizard", "subclass:Wizard", "ritual:Ritual", "level:Level 3"])
  expect(getAppliedCardFilters(facets, selected)).toEqual([
    { key: "class:Wizard", label: "Class", option: "Wizard" },
    { key: "class:Fighter", label: "Class", option: "Fighter" },
    { key: "subclass:Wizard", label: "Subclass", option: "Wizard" },
    { key: "ritual:Ritual", label: "Ritual", option: "Ritual" },
  ])
  expect(getAppliedCardFilters(facets, new Set())).toEqual([])
})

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


it("combines class, subclass, and exact level using published IDs without inventing maneuver levels", () => {
  const base = { ...fixture, id: "artificer-artificer-spellcasting", category: "classes" as const, groups: ["artificer"] }
  const reanimator = { ...base, id: "artificer-artificer-reanimator-refined-reanimation" }
  const ambush = { ...base, id: "fighter-battle-master-ambush", groups: ["fighter"] }
  const future = { ...base, id: "future-card", class_feature: { level: 2, subclass: "Reanimator" } }
  const unknown = { ...base, id: "unclassified-card" }
  const cards = [base, reanimator, ambush, future, unknown]
  const filters = getCardFilters("classes", cards)
  expect(filters.find(({ id }) => id === "level")?.options).toEqual(["Level 1", "Level 2", "Level 15"])
  expect(filterCards(cards, filters, new Set(["class:Artificer", "subclass:Reanimator", "level:Level 15"]))).toEqual([reanimator])
  expect(filterCards(cards, filters, new Set(["subclass:Battle Master"]))).toEqual([ambush])
  expect(filterCards(cards, filters, new Set(["subclass:Battle Master", "level:Level 1"]))).toEqual([])
  expect(filterCards(cards, filters, new Set(["subclass:Base class"]))).toEqual([base])
  expect(filterCards(cards, filters, new Set())).toEqual(cards)
})

it("distinguishes actual Species Cards and Species Traits without guessing unknown records", () => {
  const species = { ...fixture, category: "species" as const, id: "species-084", source: { book: "PHB", year: 2024 } }
  const trait = { ...species, id: "species-003" }
  const later = { ...species, id: "new-trait", species_card_type: "trait" as const, source: { book: "MPMM" } }
  const unknown = { ...species, id: "new-unknown" }
  const cards = [species, trait, later, unknown]
  const filters = getCardFilters("species", cards)
  expect(filters.find(({ id }) => id === "species-type")?.options).toEqual(["Species Card", "Species Trait"])
  expect(filterCards(cards, filters, new Set(["species-type:Species Card"]))).toEqual([species])
  expect(filterCards(cards, filters, new Set(["species-type:Species Trait", "source:PHB 2024"]))).toEqual([trait])
  expect(filterCards(cards, filters, new Set(["species-type:Species Trait", "species-type:Species Card"]))).toEqual([species, trait, later])
})

it("deduplicates source aliases and applies one selection to every matching card without merging editions", () => {
  const entry = (book: string, year: number, name = book) => ({ ...fixture, name, source: { book, year } })
  const cards = [
    entry("PHB", 2024), entry("Player’s Handbook", 2024), entry("phb", 2014),
    entry("FRHoF", 2025), entry("FRHOF", 2025),
    entry("WoW", 2026), entry("WOW", 2026),
    entry("SatO", 2023), entry("SATO", 2023),
    entry("EGW", 2020), entry("Explorer's Guide to Wildemount", 2020),
    entry("TCE", 2020), entry("Tasha's Cauldron of Everything", 2020),
    entry("XGE", 2017), entry("Xanathar's Guide to Everything", 2017),
    entry("GGR", 2018), entry("Guildmasters' Guide to Ravnica", 2018),
    entry("AI", 2019), entry("Acquisitions Inc.", 2019),
    entry("SCC", 2021), entry("Strixhaven", 2021),
    entry("DDB", 2026), entry("DROPS", 2026), entry("DDB Drops", 2026),
    entry("AAG", 2022), entry("SAiS", 2022, "Create Spelljamming Helm"),
    entry("SAiS", 2022, "Other boxed-set material"),
  ]
  for (const { id } of categories) {
    const filters = getCardFilters(id, cards)
    const source = filters.find((filter) => filter.id === "source")!
    expect(source.options).toEqual([
      "AAG 2022", "AI 2019", "DDB Drops 2026", "EGW 2020", "FRHoF 2025",
      "GGR 2018", "PHB 2014", "PHB 2024", "SAiS 2022", "SatO 2023",
      "SCC 2021", "TCE 2020", "WoW 2026", "XGE 2017",
    ].sort((a, b) => a.localeCompare(b, "en", { numeric: true })))
    const selected = new Set([filterKey("source", "PHB 2024")])
    expect(filterCards(cards, filters, selected)).toEqual(cards.slice(0, 2))
    expect(getAppliedCardFilters(filters, selected)).toEqual([{ key: "source:PHB 2024", label: "Source book", option: "PHB 2024" }])
    expect(filterCards(cards, filters, new Set(["source:PHB 2014"]))).toEqual([cards[2]])
    expect(filterCards(cards, filters, new Set(["source:DDB Drops 2026"]))).toEqual(cards.slice(21, 24))
    expect(filterCards(cards, filters, new Set(["source:AAG 2022"]))).toEqual(cards.slice(24, 26))
  }
})
