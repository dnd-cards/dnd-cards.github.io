import { FileDown } from "lucide-react"

import { Button } from "@/components/ui/button"

import { cardAssetUrl } from "./asset-urls"
import type { Category } from "./categories"
import type { CatalogueState } from "./use-catalogue"

export function CataloguePage({ category, state }: { category: Category; state: CatalogueState }) {
  if (category.status === "coming-soon") {
    return <><h1>{category.name}</h1><p>Coming soon</p></>
  }

  return (
    <>
      <h1>{category.name}</h1>
      {state.status === "loading" && <p role="status">Loading catalogue…</p>}
      {state.status === "error" && <p role="alert">The catalogue could not be loaded.</p>}
      {state.status === "unconfigured" && <p>Card catalogue unavailable.</p>}
      {state.status === "ready" && <CardList category={category} state={state} />}
    </>
  )
}

function CardList({ category, state }: { category: Category; state: Extract<CatalogueState, { status: "ready" }> }) {
  const cards = state.catalogue.cards.filter((card) => card.category === category.id)
  if (!cards.length) return <p>No cards in this catalogue for {category.name}.</p>

  return (
    <ul className="space-y-4">
      {cards.map((card) => (
        <li key={card.id} className="flex items-start gap-4">
          <img
            src={cardAssetUrl(card.assets.preview, state.assetBase)}
            alt={`${card.name} card preview`}
            width={63}
            height={88}
            loading="lazy"
          />
          <div>
            <h2>{card.name}</h2>
            <Button asChild size="sm" variant="outline">
              <a href={cardAssetUrl(card.assets.print, state.assetBase)} aria-label={`${card.name} print PDF`}>
                <FileDown aria-hidden="true" /> Print PDF
              </a>
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
}
