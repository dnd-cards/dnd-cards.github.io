import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { PanelLeft, Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { filterCards, getCardFilters } from "@/features/catalogue/card-filters"
import { CatalogueFilters } from "@/features/catalogue/catalogue-filters"
import { categories, type Category } from "@/features/catalogue/categories"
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
  const [categoryId, setCategoryId] = useState<Category["id"]>("spells")
  const [deckDraft, setDeckDraft] = useState<ReadonlySet<string>>(() => new Set())
  const [categoryFilters, setCategoryFilters] = useState<Partial<Record<Category["id"], ReadonlySet<string>>>>({})
  const searchTrigger = useRef<HTMLButtonElement>(null)
  const restoreSearchFocus = useRef(false)
  const showDesktopSidebar = !isNarrow && sidebarOpen
  const showMobileSearch = isNarrow && mobileSearchOpen
  const category = categories.find(({ id }) => id === categoryId)!
  const browsableCategories = new Set<Category["id"]>(["spells"])
  if (catalogue.status === "ready") {
    for (const card of catalogue.catalogue.cards) browsableCategories.add(card.category)
  }
  const navigation = { categoryId, browsableCategories, onSelect: setCategoryId }
  const cards = useMemo(() => catalogue.status === "ready"
    ? catalogue.catalogue.cards.filter((card) => card.category === categoryId)
    : [], [catalogue, categoryId])
  const filters = useMemo(() => getCardFilters(categoryId, cards), [categoryId, cards])
  const applied = categoryFilters[categoryId] ?? emptyFilters
  const visibleCards = useMemo(() => filterCards(cards, filters, applied), [cards, filters, applied])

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

  return (
    <div className="spells-preview" data-sidebar-open={showDesktopSidebar}>
      <aside className="spells-sidebar-rail" id="spells-sidebar" inert={!showDesktopSidebar}>
        <div className="spells-sidebar spells-sidebar-desktop">
          <SidebarNavigation {...navigation} />
        </div>
      </aside>

      <div className="spells-content">
        <header className="spells-toolbar" data-has-filters={filters.length > 0}>
          {isNarrow && !showMobileSearch && <MobileSidebarToggle {...navigation} />}
          {!isNarrow && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Toggle navigation"
              aria-controls="spells-sidebar"
              aria-expanded={sidebarOpen}
              className="spells-chrome-button size-8 text-primary"
              onClick={() => setSidebarOpen((open) => !open)}
            >
              <PanelLeft aria-hidden="true" />
            </Button>
          )}
          <h1 id="spells-heading" className={showMobileSearch ? "sr-only" : "text-xl/7 font-semibold"}>{category.name}</h1>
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
                if (event.key === "Escape" && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  closeMobileSearch()
                }
              }}
            >
              <InputGroupAddon data-align="inline-start" className="order-first pl-2.5 pr-0 text-primary" aria-hidden="true">
                <Search />
              </InputGroupAddon>
              <InputGroupInput type="text" inputMode="search" placeholder="Type to search..." aria-label="Search cards" className="px-2 text-base" autoFocus />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close search"
                className="spells-chrome-button mr-0.5 shrink-0 text-primary"
                onClick={closeMobileSearch}
              >
                <X aria-hidden="true" />
              </Button>
            </InputGroup>
          )}
          {!isNarrow && (
            <InputGroup className="spells-search h-8 rounded-[10px] shadow-none">
              <InputGroupInput type="text" placeholder="Type to search..." aria-label="Search cards" className="px-2.5" readOnly />
              <InputGroupAddon className="pr-2.5 text-primary" aria-hidden="true">
                <Search />
              </InputGroupAddon>
            </InputGroup>
          )}
          {filters.length > 0 && (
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
        </header>

        <CardGallery
          state={catalogue}
          category={category}
          visibleCards={visibleCards}
          filtered={applied.size > 0}
          onSendToDeck={(cardIds) => setDeckDraft((current) => new Set([...current, ...cardIds]))}
        />
      </div>
    </div>
  )
}
