import { useLayoutEffect, useState } from "react"
import { Send } from "lucide-react"

import { Button } from "@/components/ui/button"

type SelectionPreview = {
  cards: { id: string; preview: string }[]
  count: number
  rearSide: "left" | "right"
}

type SpellSelectionTrayProps = SelectionPreview & {
  onClear: () => void
  onSendToDeck: () => void
}

export function SpellSelectionTray({ cards, count, rearSide, onClear, onSendToDeck }: SpellSelectionTrayProps) {
  const [lastPreview, setLastPreview] = useState<SelectionPreview | null>(null)
  const open = cards.length > 0
  const preview = open ? { cards, count, rearSide } : lastPreview
  const label = `${count} ${count === 1 ? "card" : "cards"} selected`
  const fanSides = preview && [undefined, preview.rearSide, preview.rearSide === "left" ? "right" : "left"]

  useLayoutEffect(() => {
    if (open) setLastPreview({ cards, count, rearSide })
    else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setLastPreview(null)
  }, [open, cards, count, rearSide])

  return (
    <>
      <p className="sr-only" role="status">{count > 0 ? label : "No cards selected"}</p>
      {preview && (
        <section
          className="spells-selection-tray shadow-lg"
          aria-label="Card selection"
          data-state={open ? "open" : "closed"}
          inert={!open}
          onAnimationEnd={(event) => {
            if (!open && event.target === event.currentTarget && event.animationName === "spells-selection-tray-out") {
              setLastPreview(null)
            }
          }}
        >
          <div className="spells-selection-fan" aria-hidden="true">
            {preview.cards.map(({ id, preview }, index) => (
              <img
                key={id}
                className="shadow-md shadow-black/60"
                data-fan-position={index}
                data-fan-side={fanSides?.[index]}
                src={preview}
                alt=""
                width={630}
                height={880}
                draggable={false}
              />
            ))}
          </div>
          <p className="spells-selection-count">
            <span className="font-semibold text-foreground">{preview.count}</span>{" "}
            {preview.count === 1 ? "card" : "cards"} selected
          </p>
          <div className="spells-selection-actions">
            <Button type="button" variant="ghost" className="text-primary" onClick={onClear}>Clear</Button>
            <Button type="button" onClick={onSendToDeck}>
              <Send aria-hidden="true" />
              Send to Deck
            </Button>
          </div>
        </section>
      )}
    </>
  )
}
