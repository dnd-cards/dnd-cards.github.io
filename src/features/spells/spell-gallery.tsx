import { Fragment, useRef, useState, type PointerEvent } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import {
  Pagination, PaginationButton, PaginationContent, PaginationEllipsis,
  PaginationItem, PaginationNext, PaginationPrevious,
} from "@/components/ui/pagination"
import { cardAssetUrl } from "@/features/catalogue/asset-urls"
import { useCatalogue } from "@/features/catalogue/use-catalogue"

const cardsPerPage = 50
const maxCardTilt = 7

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

export function SpellGallery() {
  const state = useCatalogue()
  const [page, setPage] = useState(1)
  const [selectedCards, setSelectedCards] = useState<ReadonlySet<string>>(() => new Set())
  const gallery = useRef<HTMLElement>(null)
  const spells = state.status === "ready" ? state.catalogue.cards.filter((card) => card.category === "spells") : []
  const totalPages = Math.ceil(spells.length / cardsPerPage)
  const currentPage = Math.min(page, Math.max(totalPages, 1))
  const start = (currentPage - 1) * cardsPerPage

  function setCardSelected(id: string, selected: boolean) {
    setSelectedCards((current) => {
      const next = new Set(current)
      if (selected) next.add(id)
      else next.delete(id)
      return next
    })
  }

  function goToPage(nextPage: number) {
    if (nextPage === currentPage || nextPage < 1 || nextPage > totalPages) return

    setPage(nextPage)
    gallery.current?.scrollTo({ top: 0 })
    gallery.current?.focus({ preventScroll: true })
  }

  return (
    <main ref={gallery} className="spells-gallery focus:outline-none" aria-labelledby="spells-heading" tabIndex={-1}>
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
    </main>
  )
}
