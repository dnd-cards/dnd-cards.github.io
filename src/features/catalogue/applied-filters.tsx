import { X } from "lucide-react"

import { Button } from "@/components/ui/button"

import type { AppliedCardFilter } from "./card-filters"

export function AppliedFilters({ choices, onRemove, onClear, focusTrigger }: {
  choices: readonly AppliedCardFilter[]
  onRemove: (key: string) => void
  onClear: () => void
  focusTrigger: () => void
}) {
  if (choices.length === 0) return null

  return (
    <div role="group" aria-label="Applied filters" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
      <ul className="flex min-w-0 flex-wrap gap-2" aria-label="Selected filter values">
        {choices.map(({ key, label, option }) => (
          <li key={key} className="min-w-0 max-w-full">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={label === option ? "Remove " + option + " filter" : "Remove " + label + ": " + option + " filter"}
              className="h-11 max-w-full gap-1.5 rounded-full bg-accent px-3 text-xs text-accent-foreground hover:border-primary/60 md:h-8 [&_svg]:size-3.5"
              onClick={(event) => {
                if (document.activeElement === event.currentTarget) {
                  const item = event.currentTarget.closest("li")
                  const neighbor = item?.nextElementSibling ?? item?.previousElementSibling
                  const button = neighbor?.querySelector("button")
                  if (button) button.focus({ preventScroll: true })
                  else focusTrigger()
                }
                onRemove(key)
              }}
            >
              <span className="min-w-0 truncate">{option}</span>
              <X aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <Button type="button" variant="ghost" size="sm" className="h-11 shrink-0 rounded-full px-3 text-xs text-primary md:h-8" onClick={() => {
        focusTrigger()
        onClear()
      }}>Clear filters</Button>
    </div>
  )
}
