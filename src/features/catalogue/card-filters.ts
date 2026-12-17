import { z } from "zod"

import type { Catalogue } from "./catalogue"
import type { Category } from "./categories"
import { releasedCardFilters } from "./released-card-filters"

type Card = Catalogue["cards"][number]
type Values = (card: Card) => readonly string[]
type Facet = { id: string; label: string; values: Values; advanced?: boolean; flag?: boolean }
export type CardFilter = Facet & { options: string[] }

const spellFields = z.object({
  classes: z.array(z.string()).catch([]),
  level: z.number().int().min(0).max(9).optional().catch(undefined),
  school: z.string().catch(""),
  casting: z.string().catch(""),
  duration: z.string().catch(""),
  range: z.string().catch(""),
  components: z.array(z.string()).catch([]),
})
type Spell = z.infer<typeof spellFields>
const sourceFields = z.object({ book: z.string().trim().min(1), year: z.number().optional() })
const title = (slug: string) => slug.replace(/(^|-)([a-z])/g, (_, separator, letter) => (separator ? " " : "") + letter.toUpperCase())
const featTypes: Record<string, string> = { "epic-boons": "Epic Boon", "fighting-styles": "Fighting Style" }
const componentNames: Record<string, string> = { V: "Verbal (V)", S: "Somatic (S)", M: "Material (M)" }
const timingAliases: Record<string, string> = {
  "act.": "1 Action", "b. act.": "1 Bonus Action", bonus: "1 Bonus Action", "reac.": "1 Reaction",
  "react.": "1 Reaction", "rit.": "Ritual", "inst.": "Instantaneous", dispel: "Until Dispelled",
}
const timeUnits: Record<string, string> = { rnd: "Round", m: "Minute", h: "Hour", d: "Day" }
const concentration = /^c\s*-\s*/i
const ritual = /(?:\britual\b|\brit\.)/i

function timing(raw: string) {
  const value = raw.trim()
  const short = /^(\d+)\s*(rnd|m|h|d)$/i.exec(value)
  if (!short) return timingAliases[value.toLowerCase()] ?? value
  const unit = timeUnits[short[2].toLowerCase()]
  return `${short[1]} ${unit}${short[1] === "1" ? "" : "s"}`
}

function range(raw: string) {
  if (/^self\b/i.test(raw)) return "Self"
  const distance = /^(\d+)\s*ft\b/i.exec(raw)
  return distance ? `${distance[1]} ft.` : raw.trim()
}

const source: Facet = {
  id: "source", label: "Source book",
  values: (card) => {
    const result = sourceFields.safeParse(card.source)
    if (!result.success) return []
    return [result.data.year ? `${result.data.book} ${result.data.year}` : result.data.book]
  },
}

function classFeature(card: Card) {
  if (card.category !== "classes") return undefined
  if (card.class_feature) return card.class_feature

  const release = releasedCardFilters.get(card.id)
  if (!release || typeof release === "string") return undefined
  const [level, subclass] = release
  return { level, subclass }
}

function speciesType(card: Card) {
  if (card.category !== "species") return []
  const release = releasedCardFilters.get(card.id)
  const type = card.species_card_type ?? release
  return type === "species" ? ["Species Card"] : type === "trait" ? ["Species Trait"] : []
}

const categoryFacets: Partial<Record<Category["id"], Facet[]>> = {
  classes: [
    { id: "class", label: "Class", values: (card) => card.groups.map(title) },
    { id: "subclass", label: "Subclass", values: (card) => {
      const feature = classFeature(card)
      return feature ? [feature.subclass ?? "Base class"] : []
    } },
    { id: "level", label: "Level", values: (card) => {
      const level = classFeature(card)?.level
      return level == null ? [] : [`Level ${level}`]
    } },
  ],
  species: [{ id: "species-type", label: "Card type", values: speciesType }],
  feats: [{ id: "feat-type", label: "Feat type", values: (card) => card.groups.map((group) => featTypes[group] ?? title(group)) }],
}

function spellFacet(id: string, label: string, values: (spell: Spell) => readonly string[], options?: { advanced: true; flag?: true }): Facet {
  return {
    id, label, ...options,
    values: (card) => {
      const result = spellFields.safeParse(card.spell)
      return result.success ? values(result.data) : []
    },
  }
}

const spellFacets = [
  spellFacet("class", "Class", (spell) => spell.classes),
  spellFacet("level", "Level", ({ level }) => level === undefined ? [] : [level === 0 ? "Cantrips" : `Level ${level}`]),
  spellFacet("school", "School", ({ school }) => [school]),
  spellFacet("casting", "Casting time", ({ casting }) => [timing(casting.replace(/\/rit\.?$/i, ""))], { advanced: true }),
  spellFacet("range", "Range", (spell) => [range(spell.range)], { advanced: true }),
  spellFacet("duration", "Duration", ({ duration }) => [timing(duration.replace(concentration, ""))], { advanced: true }),
  spellFacet("components", "Components", (spell) => spell.components.flatMap((code) => componentNames[code] ?? []), { advanced: true }),
  spellFacet("concentration", "Concentration", ({ duration }) => concentration.test(duration) ? ["Concentration"] : [], { advanced: true, flag: true }),
  spellFacet("ritual", "Ritual", ({ casting }) => ritual.test(casting) ? ["Ritual"] : [], { advanced: true, flag: true }),
]

export function getCardFilters(category: Category["id"], cards: readonly Card[]): CardFilter[] {
  const facets = category === "spells" ? spellFacets : (categoryFacets[category] ?? [])
  const sourceFacet = { ...source, advanced: category === "spells" }
  return [...facets, sourceFacet].flatMap((facet) => {
    const counts = new Map<string, number>()
    for (const card of cards) {
      for (const value of new Set(facet.values(card))) {
        if (value) counts.set(value, (counts.get(value) ?? 0) + 1)
      }
    }
    const options = [...counts].flatMap(([value, count]) => count < cards.length ? [value] : [])
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    const minimumOptions = facet.id === source.id ? 2 : 1
    return options.length >= minimumOptions ? [{ ...facet, options }] : []
  })
}

export function filterKey(id: string, option: string) {
  return `${id}:${option}`
}

export type AppliedCardFilter = { key: string; label: string; option: string }

export function getAppliedCardFilters(facets: readonly CardFilter[], selected: ReadonlySet<string>): AppliedCardFilter[] {
  if (selected.size === 0) return []
  return facets.flatMap(({ id, label, options }) => options.flatMap((option) => {
    const key = filterKey(id, option)
    return selected.has(key) ? [{ key, label, option }] : []
  }))
}

export function filterCards(cards: readonly Card[], facets: readonly CardFilter[], selected: ReadonlySet<string>) {
  if (selected.size === 0) return cards
  const active = facets.flatMap((facet) => {
    const choices = new Set(facet.options.filter((option) => selected.has(filterKey(facet.id, option))))
    return choices.size > 0 ? [{ facet, choices }] : []
  })
  return cards.filter((card) => active.every(({ facet, choices }) => facet.values(card).some((value) => choices.has(value))))
}
