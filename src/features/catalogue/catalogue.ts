import { z } from "zod"

import { catalogueFile, isCardAssetPath } from "./asset-urls"
import { categories } from "./categories"

const categoryId = z.enum(categories.map((category) => category.id))
const bleed = z.object({
  left: z.number().nonnegative(),
  top: z.number().nonnegative(),
  right: z.number().nonnegative(),
  bottom: z.number().nonnegative(),
})
const side = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  trim_mm: z.tuple([z.literal(63), z.literal(88)]),
  bleed_mm: bleed,
  print_profile: z.string().min(1),
  assets: z.object({
    print: z.string().refine((path) => isCardAssetPath(path) && path.endsWith("/print.pdf")),
    preview: z.string().refine((path) => isCardAssetPath(path) && path.endsWith("/preview.webp")),
  }),
})

const catalogueSchema = z.object({
  schema_version: z.literal(1),
  trim_mm: side.shape.trim_mm,
  bleed_mm: bleed.nullable(),
  print_profile: side.shape.print_profile,
  categories: z.array(z.object({
    id: categoryId,
    name: z.string(),
    status: z.enum(["available", "coming-soon"]),
    card_count: z.number().int().nonnegative(),
  })),
  default_back_id: side.shape.id,
  card_backs: z.array(side),
  cards: z.array(side.extend({
    category: categoryId,
    subtitle: z.string().trim().min(1).optional().catch(undefined),
    groups: z.array(z.string()),
    default_back_id: side.shape.id,
    alternate_back_ids: z.array(side.shape.id),
    source: z.unknown().optional(),
    spell: z.unknown().optional(),
    class_feature: z.object({
      level: z.number().int().min(1).max(20).nullable(),
      subclass: z.string().trim().min(1).optional(),
    }).optional().catch(undefined),
    species_card_type: z.enum(["species", "trait"]).optional().catch(undefined),
  })),
}).refine(({ default_back_id, card_backs, cards }) => {
  const backIds = new Set(card_backs.map(({ id }) => id))
  const frontIds = new Set(cards.map(({ id }) => id))
  return backIds.size === card_backs.length && frontIds.size === cards.length &&
    backIds.has(default_back_id) && cards.every((card) =>
      backIds.has(card.default_back_id) && card.alternate_back_ids.every((id) => backIds.has(id)),
    )
}, "Catalogue IDs and card back references must resolve uniquely.")

export type Catalogue = z.infer<typeof catalogueSchema>
export type CatalogueSide = Catalogue["cards"][number] | Catalogue["card_backs"][number]

export function parseCatalogue(data: unknown): Catalogue {
  return catalogueSchema.parse(data)
}

export async function fetchCatalogue(base: URL, signal: AbortSignal) {
  const response = await fetch(new URL(catalogueFile, base), { signal })
  if (!response.ok) throw new Error(`Catalogue request failed (${response.status}).`)
  return parseCatalogue(await response.json())
}
