import { useId, useState } from "react"
import { SlidersHorizontal, X } from "lucide-react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

import { advancedFilters, primaryFilters, type FilterGroup } from "./spell-filter-options"

type Selection = ReadonlySet<string>
type OptionProps = {
  selection: Selection
  onChange: (value: string, checked: boolean) => void
}

function FilterOption({ label, value, selection, onChange }: OptionProps & { label: string; value: string }) {
  const id = useId()

  return (
    <div className="spells-filter-option">
      <Checkbox id={id} checked={selection.has(value)} onCheckedChange={(checked) => onChange(value, checked === true)} />
      <label htmlFor={id}>{label}</label>
    </div>
  )
}

function FilterOptions({ group, ...props }: OptionProps & { group: FilterGroup }) {
  return (
    <AccordionItem value={group.id}>
      <AccordionTrigger className="spells-filter-trigger">{group.label}</AccordionTrigger>
      <AccordionContent className="spells-filter-options">
        {"options" in group ? group.options.map((label) => (
          <FilterOption key={label} label={label} value={`${group.id}:${label}`} {...props} />
        )) : group.sections.map(([className, subclasses]) => (
          <div className="spells-filter-subclasses" key={className} role="group" aria-label={`${className} subclasses`}>
            <p>{className}</p>
            {subclasses.map((label) => (
              <FilterOption key={label} label={label} value={`${group.id}:${className}:${label}`} {...props} />
            ))}
          </div>
        ))}
      </AccordionContent>
    </AccordionItem>
  )
}

export function SpellFilters() {
  const [open, setOpen] = useState(false)
  const [applied, setApplied] = useState<Selection>(() => new Set())
  const [draft, setDraft] = useState<Selection>(() => new Set())

  function changeOpen(nextOpen: boolean) {
    if (nextOpen) setDraft(applied)
    setOpen(nextOpen)
  }

  function changeOption(value: string, checked: boolean) {
    setDraft((current) => {
      const next = new Set(current)
      if (checked) next.add(value)
      else next.delete(value)
      return next
    })
  }

  function applyFilters() {
    setApplied(draft)
    setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <SheetTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label="Filters" className="spells-chrome-button size-8 text-primary">
          <SlidersHorizontal aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent className="spells-filter-panel">
        <header className="spells-filter-header">
          <SheetTitle className="text-xl/7">Filters</SheetTitle>
          <SheetDescription className="sr-only">Choose which spell filters to preview.</SheetDescription>
          <SheetClose asChild>
            <Button type="button" variant="ghost" size="icon" className="spells-chrome-button size-8 text-primary" aria-label="Close filters">
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        </header>

        <div className="spells-filter-scroll">
          <section aria-labelledby="spells-primary-filters">
            <h2 id="spells-primary-filters" className="text-base/6 font-semibold">Primary</h2>
            <Accordion type="multiple" defaultValue={["class"]}>
              {primaryFilters.map((group) => <FilterOptions key={group.id} group={group} selection={draft} onChange={changeOption} />)}
            </Accordion>
          </section>
          <section aria-labelledby="spells-advanced-filters">
            <h2 id="spells-advanced-filters" className="text-base/6 font-semibold">Advanced</h2>
            <Accordion type="multiple">
              {advancedFilters.map((group) => <FilterOptions key={group.id} group={group} selection={draft} onChange={changeOption} />)}
            </Accordion>
            <div className="spells-filter-options spells-filter-flags">
              <FilterOption label="Concentration" value="concentration" selection={draft} onChange={changeOption} />
              <FilterOption label="Ritual" value="ritual" selection={draft} onChange={changeOption} />
            </div>
          </section>
        </div>

        <footer className="spells-filter-footer">
          <Button type="button" className="h-9 w-full rounded-[10px]" onClick={applyFilters}>Apply filters</Button>
        </footer>
      </SheetContent>
    </Sheet>
  )
}
