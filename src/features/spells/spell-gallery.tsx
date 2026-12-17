import { Fragment, memo, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode, type SyntheticEvent } from "react"
import { SearchX } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Pagination, PaginationButton, PaginationContent, PaginationEllipsis,
  PaginationItem, PaginationNext, PaginationPrevious,
} from "@/components/ui/pagination"
import { cardAssetUrl } from "@/features/catalogue/asset-urls"
import type { Catalogue } from "@/features/catalogue/catalogue"
import type { Category } from "@/features/catalogue/categories"
import type { CatalogueState } from "@/features/catalogue/use-catalogue"
import { SpellSelectionTray } from "./spell-selection-tray"

const cardsPerPage = 50
const maxCardTilt = 7

type Selection = {
  cards: ReadonlySet<string>
  rearSide: "left" | "right"
}

const emptySelection: Selection = { cards: new Set(), rearSide: "right" }

function tiltCard({ currentTarget, clientX, clientY, pointerType }: PointerEvent<HTMLLIElement>) {
  if (pointerType !== "mouse" || !currentTarget.hasAttribute("data-preview-loaded")) return

  const { left, top, width, height } = currentTarget.getBoundingClientRect()
  const horizontal = Math.min(1, Math.max(-1, 2 * (clientX - left) / width - 1))
  const vertical = Math.min(1, Math.max(-1, 2 * (clientY - top) / height - 1))

  currentTarget.style.setProperty("--card-tilt-x", `${vertical * maxCardTilt}deg`)
  currentTarget.style.setProperty("--card-tilt-y", `${-horizontal * maxCardTilt}deg`)
  currentTarget.toggleAttribute("data-tilting", true)
}

function resetCardTilt({ currentTarget }: PointerEvent<HTMLLIElement>) {
  currentTarget.style.removeProperty("--card-tilt-x")
  currentTarget.style.removeProperty("--card-tilt-y")
  currentTarget.removeAttribute("data-tilting")
}

function syncPreviewLoaded(image: HTMLImageElement | null) {
  image?.closest(".spells-card")?.toggleAttribute("data-preview-loaded", image.complete && image.naturalWidth > 0)
}

function handlePreviewStatus({ currentTarget }: SyntheticEvent<HTMLImageElement>) {
  syncPreviewLoaded(currentTarget)
}

function pageNumbers(current: number, total: number) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  return [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b)
}

export const CardGallery = memo(function CardGallery({ state, category, visibleCards, filtered, filterSummary, searchQuery = "", searchAllCards = false, onSearchAllCards, onSendToDeck }: {
  state: CatalogueState
  category: Category
  visibleCards: readonly Catalogue["cards"][number][]
  filtered: boolean
  filterSummary?: ReactNode
  searchQuery?: string
  searchAllCards?: boolean
  onSearchAllCards?: () => void
  onSendToDeck: (cardIds: ReadonlySet<string>) => void
}) {
  const [page, setPage] = useState(1)
  const [{ cards: selectedCards, rearSide }, setSelection] = useState(emptySelection)
  const gallery = useRef<HTMLElement>(null)
  const cards = state.status === "ready" ? state.catalogue.cards : []
  const galleryLabel = searchQuery ? "Search result" : category.id === "spells" ? "Spell card" : category.name + " card"
  const totalPages = Math.ceil(visibleCards.length / cardsPerPage)
  const currentPage = Math.min(page, Math.max(totalPages, 1))
  const start = (currentPage - 1) * cardsPerPage
  const recentCards = state.status === "ready" ? [...selectedCards].slice(-3).reverse().flatMap((id) => {
    const card = cards.find((card) => card.id === id)
    return card ? [{ id, preview: cardAssetUrl(card.assets.preview, state.assetBase) }] : []
  }) : []

  useLayoutEffect(() => {
    setPage(1)
    gallery.current?.scrollTo({ top: 0 })
  }, [category.id, visibleCards])

  function setCardSelected(id: string, selected: boolean) {
    setSelection((current) => {
      if (current.cards.has(id) === selected) return current

      const cards = new Set(current.cards)
      const oppositeSide = current.rearSide === "left" ? "right" : "left"
      if (selected) {
        cards.add(id)
        return { cards, rearSide: current.cards.size === 0 ? emptySelection.rearSide : oppositeSide }
      }

      cards.delete(id)
      if (cards.size === 0) return emptySelection

      const removesFrontCard = [...current.cards].at(-1) === id
      return { cards, rearSide: removesFrontCard ? oppositeSide : current.rearSide }
    })
  }

  function goToPage(nextPage: number) {
    if (nextPage === currentPage || nextPage < 1 || nextPage > totalPages) return

    setPage(nextPage)
    gallery.current?.scrollTo({ top: 0 })
    gallery.current?.focus({ preventScroll: true })
  }

  function clearSelection() {
    gallery.current?.focus({ preventScroll: true })
    setSelection(emptySelection)
  }

  return (
    <main
      ref={gallery}
      className="spells-gallery focus:outline-none"
      aria-labelledby="spells-heading"
      data-has-selection={recentCards.length > 0}
      tabIndex={-1}
    >
      {filterSummary}
      {state.status === "loading" && <p role="status">Loading cards…</p>}
      {state.status === "error" && <p role="alert">The card catalogue could not be loaded.</p>}
      {state.status === "unconfigured" && <p>Card catalogue unavailable.</p>}
      {state.status === "ready" && (visibleCards.length === 0 ? (
        searchQuery ? (
          <Empty className="min-h-64">
            <EmptyHeader className="w-full min-w-0" role="status">
              <EmptyMedia variant="icon" className="text-primary"><SearchX aria-hidden="true" /></EmptyMedia>
              <EmptyTitle>No results found</EmptyTitle>
              <EmptyDescription className="max-w-full break-words text-white/60">
                No {searchAllCards ? "cards" : category.name.toLowerCase()} match “{searchQuery}”.
              </EmptyDescription>
            </EmptyHeader>
            {!searchAllCards && onSearchAllCards && (
              <Button type="button" variant="outline" onClick={onSearchAllCards}>Search all cards</Button>
            )}
          </Empty>
        ) : (
          <p role="status">{filtered ? "No cards match these filters." : "No cards in this category."}</p>
        )
      ) : (
        <>
          {searchQuery && (
            <p role="status" className="sr-only">
              {visibleCards.length} {visibleCards.length === 1 ? "card matches" : "cards match"} “{searchQuery}”.
            </p>
          )}
          <ul className="spells-grid" aria-label={galleryLabel + " previews"}>
            {visibleCards.slice(start, start + cardsPerPage).map((card) => {
              const previewUrl = cardAssetUrl(card.assets.preview, state.assetBase)
              return (
                <li
                  key={JSON.stringify([card.id, previewUrl])}
                  className="spells-card"
                  onPointerMove={tiltCard}
                  onPointerLeave={resetCardTilt}
                  onPointerCancel={resetCardTilt}
                >
                  <Checkbox
                    aria-label={card.name + (card.category === "spells" ? " spell card" : " card")}
                    className="spells-tile relative block w-full rounded-[6px]"
                    checked={selectedCards.has(card.id)}
                    onCheckedChange={(checked) => setCardSelected(card.id, checked === true)}
                  >
                    <img
                      ref={syncPreviewLoaded}
                      src={previewUrl}
                      onLoad={handlePreviewStatus}
                      onError={handlePreviewStatus}
                      alt={card.name + (card.category === "spells" ? " spell card" : " card")}
                      width={630}
                      height={880}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                  </Checkbox>
                </li>
              )
            })}
          </ul>
          {totalPages > 1 && (
            <Pagination className="mt-8" aria-label={galleryLabel + " pages"}>
              <p role="status" className="sr-only">Page {currentPage} of {totalPages}</p>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious disabled={currentPage === 1} onClick={() => goToPage(currentPage - 1)} />
                </PaginationItem>
                {pageNumbers(currentPage, totalPages).map((number, index, numbers) => (
                  <Fragment key={number}>
                    {index > 0 && number - numbers[index - 1] > 1 && (
                      <PaginationItem><PaginationEllipsis /></PaginationItem>
                    )}
                    <PaginationItem>
                      <PaginationButton isActive={number === currentPage} aria-label={`Page ${number}`} onClick={() => goToPage(number)}>
                        {number}
                      </PaginationButton>
                    </PaginationItem>
                  </Fragment>
                ))}
                <PaginationItem>
                  <PaginationNext disabled={currentPage === totalPages} onClick={() => goToPage(currentPage + 1)} />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      ))}
      <SpellSelectionTray
        cards={recentCards}
        count={selectedCards.size}
        rearSide={rearSide}
        onClear={clearSelection}
        onSendToDeck={() => {
          onSendToDeck(selectedCards)
          clearSelection()
        }}
      />
    </main>
  )
})
