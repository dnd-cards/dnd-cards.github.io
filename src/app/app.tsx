import { useState, useSyncExternalStore } from "react"
import { PanelLeft, Search } from "lucide-react"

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
  const showDesktopSidebar = !isNarrow && sidebarOpen

  return (
    <div className="spells-preview" data-sidebar-open={showDesktopSidebar}>
      <aside className="spells-sidebar-rail" id="spells-sidebar" inert={!showDesktopSidebar}>
        <div className="spells-sidebar spells-sidebar-desktop">
          <SidebarNavigation />
        </div>
      </aside>

      <div className="spells-content">
        <header className="spells-toolbar">
          {isNarrow ? <MobileSidebarToggle /> : (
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
          <h1 id="spells-heading" className="text-xl/7 font-semibold">Spells</h1>
          <InputGroup className="spells-search h-8 rounded-[10px] shadow-none">
            <InputGroupInput type="text" placeholder="Type to search..." aria-label="Search cards" className="px-2.5" readOnly />
            <InputGroupAddon className="pr-2.5 text-primary" aria-hidden="true">
              <Search />
            </InputGroupAddon>
          </InputGroup>
          <SpellFilters />
        </header>

        <SpellGallery />
      </div>
    </div>
  )
}
