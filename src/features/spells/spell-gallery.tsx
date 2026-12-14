import { Fragment, useRef, useState, type PointerEvent } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import {
  Pagination, PaginationButton, PaginationContent, PaginationEllipsis,
  PaginationItem, PaginationNext, PaginationPrevious,
} from "@/components/ui/pagination"
import { cardAssetUrl } from "@/features/catalogue/asset-urls"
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
  if (pointerType !== "mouse") return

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

function pageNumbers(current: number, total: number) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  return [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b)
}

export function SpellGallery({ state, onSendToDeck }: {
  state: CatalogueState
  onSendToDeck: (cardIds: ReadonlySet<string>) => void
}) {
  const [page, setPage] = useState(1)
  const [{ cards: selectedCards, rearSide }, setSelection] = useState(emptySelection)
  const gallery = useRef<HTMLElement>(null)
  const spells = state.status === "ready" ? state.catalogue.cards.filter((card) => card.category === "spells") : []
  const totalPages = Math.ceil(spells.length / cardsPerPage)
  const currentPage = Math.min(page, Math.max(totalPages, 1))
  const start = (currentPage - 1) * cardsPerPage
  const recentCards = state.status === "ready" ? [...selectedCards].slice(-3).reverse().flatMap((id) => {
    const card = spells.find((spell) => spell.id === id)
    return card ? [{ id, preview: cardAssetUrl(card.assets.preview, state.assetBase) }] : []
  }) : []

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
      {state.status === "loading" && <p role="status">Loading spell cards…</p>}
      {state.status === "error" && <p role="alert">The spell catalogue could not be loaded.</p>}
      {state.status === "unconfigured" && <p>Card catalogue unavailable.</p>}
      {state.status === "ready" && (spells.length === 0 ? <p>No spell cards in this catalogue.</p> : (
        <>
          <ul className="spells-grid" aria-label="Spell card previews">
            {spells.slice(start, start + cardsPerPage).map((card) => (
              <li
                key={card.id}
                className="spells-card"
                onPointerMove={tiltCard}
                onPointerLeave={resetCardTilt}
                onPointerCancel={resetCardTilt}
              >
                <Checkbox
                  aria-label={`${card.name} spell card`}
                  className="spells-tile relative block w-full rounded-[6px]"
                  checked={selectedCards.has(card.id)}
                  onCheckedChange={(checked) => setCardSelected(card.id, checked === true)}
                >
                  <img
                    src={cardAssetUrl(card.assets.preview, state.assetBase)}
                    alt={`${card.name} spell card`}
                    width={630}
                    height={880}
                    loading="lazy"
                    draggable={false}
                  />
                </Checkbox>
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <Pagination className="mt-8" aria-label="Spell card pages">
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
}
