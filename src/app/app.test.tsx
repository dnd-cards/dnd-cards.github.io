import { readFileSync } from "node:fs"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"

import { parseCatalogue } from "@/features/catalogue/catalogue"
import { categories } from "@/features/catalogue/categories"
import { useCatalogue } from "@/features/catalogue/use-catalogue"
import { CardGallery } from "@/features/spells/spell-gallery"

import { App } from "./app"

vi.mock("@/features/catalogue/use-catalogue")

it("renders the dark Spells frontend and keeps the category navigation in order", () => {
  vi.mocked(useCatalogue).mockReturnValue({ status: "unconfigured" })
  const html = renderToStaticMarkup(<App />)
  const categoryNav = html.match(/<nav[^>]*aria-label="Card categories"[^>]*>(.*?)<\/nav>/)?.[1] ?? ""
  const labels = Array.from(categoryNav.matchAll(/<span class="min-w-0 flex-1 truncate">([^<]+)/g), ([, label]) => label)

  expect(labels).toEqual([
    "Classes", "Backgrounds", "Species", "Feats", "Equipment", "Spells", "Magic items", "Conditions", "Monsters",
  ])
  expect(categoryNav).toMatch(/>Equipment<\/span><span[^>]*>Coming soon<\/span>/)
  expect(categoryNav).toMatch(/>Magic items<\/span><span[^>]*>Not coming soon<\/span>/)
  expect(categoryNav).toMatch(/>Monsters<\/span><span[^>]*>Not coming soon<\/span>/)
  expect(html).toContain('class="spells-preview"')
  expect(html).toContain('id="spells-heading"')
  expect(html).toContain('placeholder="Search spells…"')
  expect(html).toContain('aria-label="Search scope"')
  expect(html).toMatch(/<input[^>]*type="radio"[^>]*checked[^>]*value="category"/)
  expect(html).toContain('aria-label="This page"')
  expect(html).toContain(">This page</span>")
  expect(html).toContain('aria-label="All pages"')
  expect(html).toContain(">All pages</span>")
  expect(html).not.toContain('aria-label="Filters"')
})

it("renders hosted card previews without exposing print controls", () => {
  const fixture = readFileSync(new URL("../../fixtures/synthetic/catalogue.json", import.meta.url), "utf8")
  vi.mocked(useCatalogue).mockReturnValue({
    status: "ready",
    catalogue: parseCatalogue(JSON.parse(fixture)),
    assetBase: new URL("https://assets.example.test/"),
  })

  const html = renderToStaticMarkup(<App />)
  expect(html).toContain('aria-label="Spell card previews"')
  expect(html).toContain('src="https://assets.example.test/spells/samples/fixture-001/preview.webp"')
  expect(html).not.toContain("print.pdf")
  expect(html).not.toContain("Print Builder")
})

it("enables categories with published cards and displays only the selected category", () => {
  const fixture = readFileSync(new URL("../../fixtures/synthetic/catalogue.json", import.meta.url), "utf8")
  const catalogue = parseCatalogue(JSON.parse(fixture))
  catalogue.cards.push({ ...catalogue.cards[0], id: "background-1", category: "backgrounds", name: "Synthetic background" })
  const state = { status: "ready", catalogue, assetBase: new URL("https://assets.example.test/") } as const
  vi.mocked(useCatalogue).mockReturnValue(state)

  const html = renderToStaticMarkup(<App />)
  expect(html).toMatch(/<button(?![^>]* disabled)[^>]*><svg[^>]*>.*?<\/svg><span[^>]*>Backgrounds<\/span>/)
  expect(html).toMatch(/<button[^>]* disabled[^>]*><svg[^>]*>.*?<\/svg><span[^>]*>Equipment<\/span>/)

  const backgroundCategory = categories.find(({ id }) => id === "backgrounds")!
  const gallery = renderToStaticMarkup(<CardGallery
    category={backgroundCategory}
    filtered={false}
    state={state}
    visibleCards={catalogue.cards.filter((card) => card.category === backgroundCategory.id)}
    onSendToDeck={() => {}}
  />)
  expect(gallery).toContain('aria-label="Synthetic background card"')
  expect(gallery).not.toContain("Synthetic card spell card")
})
