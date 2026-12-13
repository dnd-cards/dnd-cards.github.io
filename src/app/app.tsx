import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import { Inbox, PanelLeft, Search, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { SpellFilters } from "@/features/spells/spell-filters"
import { SpellGallery } from "@/features/spells/spell-gallery"
import { MobileSidebarToggle, SidebarNavigation } from "@/features/spells/spells-sidebar"

const narrowScreenQuery = "(width < 768px)"

function subscribeToViewport(onChange: () => void) {
  const narrowScreen = window.matchMedia(narrowScreenQuery)
  narrowScreen.addEventListener("change", onChange)
  return () => narrowScreen.removeEventListener("change", onChange)
}

export function App() {
  const isNarrow = useSyncExternalStore(subscribeToViewport, () => window.matchMedia(narrowScreenQuery).matches, () => false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [deckDraft, setDeckDraft] = useState<ReadonlySet<string>>(() => new Set())
  const searchTrigger = useRef<HTMLButtonElement>(null)
  const restoreSearchFocus = useRef(false)
  const showDesktopSidebar = !isNarrow && sidebarOpen
  const showMobileSearch = isNarrow && mobileSearchOpen
  const draftCount = deckDraft.size
  const draftLabel = `${draftCount} ${draftCount === 1 ? "card" : "cards"} in draft`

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
          <SidebarNavigation />
        </div>
      </aside>

      <div className="spells-content">
        <header className="spells-toolbar">
          {isNarrow && !showMobileSearch && <MobileSidebarToggle />}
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
          <h1 id="spells-heading" className={showMobileSearch ? "sr-only" : "text-xl/7 font-semibold"}>Spells</h1>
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
          <div hidden={showMobileSearch}><SpellFilters /></div>
          <div className="relative" hidden={showMobileSearch}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={draftCount > 0 ? `Deck, ${draftLabel}` : "Deck"}
              className="spells-chrome-button relative size-8 text-primary disabled:opacity-100"
              disabled
            >
              <Inbox aria-hidden="true" />
              {draftCount > 0 && (
                <Badge aria-hidden="true" className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 py-0 text-[10px] leading-none tabular-nums">
                  {draftCount}
                </Badge>
              )}
            </Button>
            <p className="sr-only" role="status">{draftCount > 0 ? draftLabel : ""}</p>
          </div>
        </header>

        <SpellGallery onSendToDeck={(cardIds) => setDeckDraft((current) => new Set([...current, ...cardIds]))} />
      </div>
    </div>
  )
}
