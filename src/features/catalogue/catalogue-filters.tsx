import { useState, type Ref } from "react"
import { SlidersHorizontal, X } from "lucide-react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

import { filterKey, type CardFilter } from "./card-filters"

type Props = {
  category: string
  filters: CardFilter[]
  applied: ReadonlySet<string>
  triggerRef?: Ref<HTMLButtonElement>
  onApply: (selection: ReadonlySet<string>) => void
}

export function CatalogueFilters({ category, filters, applied, triggerRef, onApply }: Props) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(applied)
  const primary = filters.filter((filter) => !filter.advanced)
  const advanced = filters.filter((filter) => filter.advanced)

  function changeOpen(nextOpen: boolean) {
    if (nextOpen) setDraft(applied)
    setOpen(nextOpen)
  }

  function renderOption(id: string, label: string) {
    const key = filterKey(id, label)
    return (
      <Checkbox
        key={key}
        className="spells-filter-option w-full"
        checked={draft.has(key)}
        onCheckedChange={(checked) => setDraft((current) => {
          const next = new Set(current)
          if (checked === true) next.add(key)
          else next.delete(key)
          return next
        })}
      >
        {label}
      </Checkbox>
    )
  }

  function renderGroups(groups: CardFilter[], defaultValue: string[] = []) {
    const flags = groups.filter((group) => group.flag)
    return (
      <Accordion type="multiple" defaultValue={defaultValue}>
        {groups.filter((group) => !group.flag).map(({ id, label, options }) => (
          <AccordionItem key={id} value={id}>
            <AccordionTrigger className="spells-filter-trigger">{label}</AccordionTrigger>
            <AccordionContent className="spells-filter-options">
              {options.map((option) => renderOption(id, option))}
            </AccordionContent>
          </AccordionItem>
        ))}
        {flags.length > 0 && (
          <div className="spells-filter-options spells-filter-flags">
            {flags.flatMap(({ id, options }) => options.map((option) => renderOption(id, option)))}
          </div>
        )}
      </Accordion>
    )
  }

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <SheetTrigger asChild>
        <Button ref={triggerRef} type="button" variant="ghost" size="icon" aria-label="Filters" className="spells-chrome-button size-8 text-primary">
          <SlidersHorizontal aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent className="spells-filter-panel">
        <header className="spells-filter-header">
          <SheetTitle className="text-xl/7">Filters</SheetTitle>
          <SheetDescription className="sr-only">Filter the cards in {category}.</SheetDescription>
          <SheetClose asChild>
            <Button type="button" variant="ghost" size="icon" className="spells-chrome-button spells-drawer-close size-8 text-primary" aria-label="Close filters">
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        </header>

        <div className="spells-filter-scroll">
          {primary.length > 0 && (
            <section aria-labelledby="primary-filters">
              <h2 id="primary-filters" className="text-base/6 font-semibold">Primary</h2>
              {renderGroups(primary, [primary[0].id])}
            </section>
          )}
          {advanced.length > 0 && (
            <section aria-labelledby="advanced-filters">
              <h2 id="advanced-filters" className="text-base/6 font-semibold">Advanced</h2>
              {renderGroups(advanced)}
            </section>
          )}
        </div>

        <footer className="spells-filter-footer">
          <Button type="button" variant="ghost" className="shrink-0 text-primary" disabled={draft.size === 0} onClick={() => setDraft(new Set())}>Clear</Button>
          <Button type="button" className="h-9 min-w-0 flex-1 rounded-[10px]" onClick={() => {
            onApply(draft)
            setOpen(false)
          }}>Apply filters</Button>
        </footer>
      </SheetContent>
    </Sheet>
  )
}
