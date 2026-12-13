import { Send } from "lucide-react"

import { Button } from "@/components/ui/button"

type SpellSelectionTrayProps = {
  cards: { id: string; preview: string }[]
  count: number
  rearSide: "left" | "right"
  onClear: () => void
  onSendToDeck: () => void
}

export function SpellSelectionTray({ cards, count, rearSide, onClear, onSendToDeck }: SpellSelectionTrayProps) {
  const label = `${count} ${count === 1 ? "card" : "cards"} selected`
  const fanSides = [undefined, rearSide, rearSide === "left" ? "right" : "left"]

  return (
    <>
      <p className="sr-only" role="status">{count > 0 ? label : "No cards selected"}</p>
      {cards.length > 0 && (
        <section className="spells-selection-tray shadow-lg" aria-label="Card selection">
          <div className="spells-selection-fan" aria-hidden="true">
            {cards.map(({ id, preview }, index) => (
              <img
                key={id}
                className="shadow-md shadow-black/60"
                data-fan-position={index}
                data-fan-side={fanSides[index]}
                src={preview}
                alt=""
                width={630}
                height={880}
                draggable={false}
              />
            ))}
          </div>
          <p className="spells-selection-count">
            <span className="font-semibold text-foreground">{count}</span>{" "}
            {count === 1 ? "card" : "cards"} selected
          </p>
          <div className="spells-selection-actions">
            <Button type="button" variant="ghost" onClick={onClear}>Clear</Button>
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
