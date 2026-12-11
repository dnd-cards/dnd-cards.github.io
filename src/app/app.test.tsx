import { renderToStaticMarkup } from "react-dom/server"
import { MemoryRouter } from "react-router"
import { expect, it } from "vitest"

import { App } from "./app"

function renderRoute(path: string) {
  return renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
}

it("keeps V1 category navigation in order with Print Builder separate", () => {
  const html = renderRoute("/")
  const categoryNav = html.split('<nav aria-label="Card categories">')[1].split("</nav>")[0]
  const categoryLabels = Array.from(categoryNav.matchAll(/<a [^>]+>([^<]+)/g), ([, label]) => label)
  expect(categoryLabels).toEqual([
    "Classes", "Backgrounds", "Species", "Feats", "Equipment", "Spells", "Magic Items", "Conditions", "Monsters",
  ])
  expect(categoryNav.match(/\(Coming soon\)/g)).toHaveLength(3)
  expect(html).toContain('<nav aria-label="Print tools">')
  expect(html).toContain('href="/print-builder"')
  expect(html).toContain("<h1>Overview</h1>")
})

it("renders category, planned category, Print Builder and unknown routes", () => {
  expect(renderRoute("/spells")).toContain("<h1>Spells</h1>")
  expect(renderRoute("/magic-items")).toContain("<h1>Magic Items</h1><p>Coming soon</p>")
  expect(renderRoute("/print-builder")).toContain("<h1>Print Builder</h1>")
  expect(renderRoute("/unknown")).toContain("<h1>Page unavailable</h1>")
})
