import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { PanelLeft, Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { filterCards, getCardFilters } from "@/features/catalogue/card-filters"
import { CatalogueFilters } from "@/features/catalogue/catalogue-filters"
import { categories, type Category } from "@/features/catalogue/categories"
import { searchCards } from "@/features/catalogue/search-cards"
import { useCatalogue } from "@/features/catalogue/use-catalogue"
import { DeckPanel } from "@/features/deck/deck-panel"
import { CardGallery } from "@/features/spells/spell-gallery"
import { MobileSidebarToggle, SidebarNavigation } from "@/features/spells/spells-sidebar"

const narrowScreenQuery = "(width < 768px)"
const emptyFilters: ReadonlySet<string> = new Set()

function subscribeToViewport(onChange: () => void) {
  const narrowScreen = window.matchMedia(narrowScreenQuery)
  narrowScreen.addEventListener("change", onChange)
  return () => narrowScreen.removeEventListener("change", onChange)
}

export function App() {
  const catalogue = useCatalogue()
  const isNarrow = useSyncExternalStore(subscribeToViewport, () => window.matchMedia(narrowScreenQuery).matches, () => false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [galleryQuery, setGalleryQuery] = useState("")
  const [categoryId, setCategoryId] = useState<Category["id"]>("spells")
  const [deckDraft, setDeckDraft] = useState<ReadonlySet<string>>(() => new Set())
  const [categoryFilters, setCategoryFilters] = useState<Partial<Record<Category["id"], ReadonlySet<string>>>>({})
  const preview = useRef<HTMLDivElement>(null)
  const searchTrigger = useRef<HTMLButtonElement>(null)
  const desktopSearchInput = useRef<HTMLInputElement>(null)
  const restoreSearchFocus = useRef(false)
  const showMobileSearch = isNarrow && mobileSearchOpen
  const query = searchQuery.trim()
  const searching = query.length > 0
  const showDesktopSidebar = !isNarrow && sidebarOpen && !searching
  const category = categories.find(({ id }) => id === categoryId)!
  const browsableCategories = new Set<Category["id"]>(["spells"])
  if (catalogue.status === "ready") {
    for (const card of catalogue.catalogue.cards) browsableCategories.add(card.category)
  }
  const navigation = {
    categoryId,
    browsableCategories,
    onSelect: (id: Category["id"]) => {
      setSearchQuery("")
      setCategoryId(id)
    },
  }
  const cards = useMemo(() => catalogue.status === "ready"
    ? catalogue.catalogue.cards.filter((card) => card.category === categoryId)
    : [], [catalogue, categoryId])
  const filters = useMemo(() => getCardFilters(categoryId, cards), [categoryId, cards])
  const applied = categoryFilters[categoryId] ?? emptyFilters
  const filteredCards = useMemo(() => filterCards(cards, filters, applied), [cards, filters, applied])
  const searchResults = useMemo(() => catalogue.status === "ready" && galleryQuery
    ? searchCards(catalogue.catalogue.cards, galleryQuery)
    : [], [catalogue, galleryQuery])
  const hasFilters = !searching && filters.length > 0

  useEffect(() => {
    // Let the sidebar finish resizing before replacing the cards in the grid.
    const transition = preview.current?.getAnimations().find((animation) =>
      "transitionProperty" in animation && animation.transitionProperty === "grid-template-columns",
    )
    if (!transition) {
      setGalleryQuery(query)
      return
    }

    let active = true
    const updateGallery = () => {
      if (active) setGalleryQuery(query)
    }
    void transition.finished.then(updateGallery, updateGallery)
    return () => { active = false }
  }, [query, showDesktopSidebar])

  useLayoutEffect(() => {
    if (!showMobileSearch && restoreSearchFocus.current) {
      searchTrigger.current?.focus()
      restoreSearchFocus.current = false
    }
  }, [showMobileSearch])

  function closeMobileSearch() {
    restoreSearchFocus.current = true
    setMobileSearchOpen(false)
  }

  function clearDesktopSearch() {
    setSearchQuery("")
    desktopSearchInput.current?.focus()
  }

  const sendToDeck = useCallback((cardIds: ReadonlySet<string>) => {
    setDeckDraft((current) => new Set([...current, ...cardIds]))
  }, [])

  return (
    <div ref={preview} className="spells-preview" data-sidebar-open={showDesktopSidebar}>
      <aside className="spells-sidebar-rail" id="spells-sidebar" inert={!showDesktopSidebar}>
        <div className="spells-sidebar spells-sidebar-desktop">
          <SidebarNavigation {...navigation} />
        </div>
      </aside>

      <div className="spells-content">
        <header className="spells-toolbar" data-has-filters={hasFilters} data-searching={searching}>
          <div className="spells-toolbar-heading">
            {isNarrow && !showMobileSearch && !searching && <MobileSidebarToggle {...navigation} />}
            {!isNarrow && (
              <div className="spells-toolbar-sidebar-toggle" inert={searching}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Toggle navigation"
                  aria-controls="spells-sidebar"
                  aria-expanded={showDesktopSidebar}
                  className="spells-chrome-button size-8 text-primary"
                  onClick={() => setSidebarOpen((open) => !open)}
                >
                  <PanelLeft aria-hidden="true" />
                </Button>
              </div>
            )}
            <h1 id="spells-heading" className={showMobileSearch ? "sr-only" : "text-xl/7 font-semibold md:truncate"}>{searching ? "Search results" : category.name}</h1>
          </div>
          {isNarrow && !showMobileSearch && (
            <Button
              ref={searchTrigger}
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Open search"
              className="spells-chrome-button size-8 text-primary"
              onClick={() => setMobileSearchOpen(true)}
            >
              <Search aria-hidden="true" />
            </Button>
          )}
          {showMobileSearch && (
            <InputGroup
              className="spells-search col-span-full h-auto rounded-[10px] shadow-none"
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || (event.key !== "Escape" && event.key !== "Enter")) return
                event.preventDefault()
                if (event.key === "Escape") setSearchQuery("")
                closeMobileSearch()
              }}
            >
              <InputGroupAddon data-align="inline-start" className="order-first pl-2.5 pr-0 text-primary" aria-hidden="true">
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                type="text"
                inputMode="search"
                enterKeyHint="search"
                placeholder="Type to search..."
                aria-label="Search cards"
                className="px-2 text-base"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                autoFocus
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close search"
                className="spells-chrome-button mr-0.5 shrink-0 text-primary"
                onClick={() => {
                  setSearchQuery("")
                  closeMobileSearch()
                }}
              >
                <X aria-hidden="true" />
              </Button>
            </InputGroup>
          )}
          {!isNarrow && (
            <InputGroup className="spells-search h-8 rounded-[10px] shadow-none">
              <InputGroupInput
                ref={desktopSearchInput}
                type="text"
                placeholder="Type to search..."
                aria-label="Search cards"
                className="px-2.5"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && !event.nativeEvent.isComposing && searchQuery) {
                    event.preventDefault()
                    clearDesktopSearch()
                  }
                }}
              />
              {searchQuery ? (
                <Button type="button" variant="ghost" size="icon" aria-label="Clear search" className="spells-chrome-button size-[30px] shrink-0 text-primary" onClick={clearDesktopSearch}>
                  <X aria-hidden="true" />
                </Button>
              ) : (
                <InputGroupAddon className="pr-2.5 text-primary" aria-hidden="true">
                  <Search />
                </InputGroupAddon>
              )}
            </InputGroup>
          )}
          <div className="spells-toolbar-actions">
            {hasFilters && (
              <div hidden={showMobileSearch}>
                <CatalogueFilters
                  key={categoryId}
                  category={category.name}
                  filters={filters}
                  applied={applied}
                  onApply={(selection) => setCategoryFilters((current) => ({ ...current, [categoryId]: selection }))}
                />
              </div>
            )}
            <DeckPanel
              catalogue={catalogue}
              draft={deckDraft}
              hidden={showMobileSearch}
              onRemove={(id) => setDeckDraft((current) => {
                const next = new Set(current)
                next.delete(id)
                return next
              })}
              onClear={() => setDeckDraft(new Set())}
            />
          </div>
        </header>

        <CardGallery
          state={catalogue}
          category={category}
          visibleCards={galleryQuery ? searchResults : filteredCards}
          filtered={applied.size > 0}
          searchQuery={galleryQuery}
          onSendToDeck={sendToDeck}
        />
      </div>
    </div>
  )
}
