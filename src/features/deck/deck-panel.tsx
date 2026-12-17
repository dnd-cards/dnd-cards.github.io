import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Download, Inbox, Printer, Trash2, X } from "lucide-react"
import { z } from "zod"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cardAssetUrl } from "@/features/catalogue/asset-urls"
import type { Catalogue } from "@/features/catalogue/catalogue"
import type { CatalogueState } from "@/features/catalogue/use-catalogue"

import { PrintSetupDialog } from "./print-setup-dialog"

type DeckCard = Catalogue["cards"][number]

const secondaryDeckButtonClass = "deck-panel-control flex-1 border-white/60 text-primary"

const cardTypes: Record<DeckCard["category"], string> = {
  classes: "Class",
  backgrounds: "Background",
  species: "Species",
  feats: "Feat",
  equipment: "Equipment",
  spells: "Spell",
  "magic-items": "Magic Item",
  conditions: "Condition",
  monsters: "Monster",
}

const spellSubtitleFields = z.object({
  school: z.string().trim().min(1),
  level: z.number().int().min(0).max(9),
})

function cardSubtitle(card: DeckCard) {
  if (card.subtitle) return card.subtitle

  if (card.category === "spells") {
    const spell = spellSubtitleFields.safeParse(card.spell)
    if (spell.success) {
      const { school, level } = spell.data
      return `${school} • ${level === 0 ? "Cantrip" : `Level ${level}`}`
    }
  }

  return cardTypes[card.category]
}

type DeckPanelProps = {
  catalogue: CatalogueState
  draft: ReadonlySet<string>
  hidden: boolean
  onRemove: (id: string) => void
  onClear: () => void
}

export function DeckPanel({ catalogue, draft, hidden, onRemove, onClear }: DeckPanelProps) {
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState("")
  const downloadRequest = useRef<AbortController>(null)
  useEffect(() => () => downloadRequest.current?.abort(), [])

  const [confirming, setConfirming] = useState(false)
  const [printOpen, setPrintOpen] = useState(false)
  const printAfterClose = useRef(false)
  const deckTrigger = useRef<HTMLButtonElement>(null)
  const previousDraftSize = useRef(draft.size)
  const deckHighlight = useRef<HTMLSpanElement>(null)
  const deckPulseRing = useRef<HTMLSpanElement>(null)
  const deckIcon = useRef<SVGSVGElement>(null)
  const draftBadge = useRef<HTMLSpanElement>(null)
  const clearButton = useRef<HTMLButtonElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  const draftLabel = `${draft.size} ${draft.size === 1 ? "card" : "cards"} in draft`
  const cardsById = catalogue.status === "ready" && draft.size > 0
    ? new Map(catalogue.catalogue.cards.filter((card) => draft.has(card.id)).map((card) => [card.id, card]))
    : new Map<string, DeckCard>()

  useLayoutEffect(() => {
    const addedCards = draft.size > previousDraftSize.current
    previousDraftSize.current = draft.size
    if (!addedCards || hidden) return

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const timing = { duration: 620, delay: reduceMotion ? 0 : 100, easing: "ease-out" }
    const highlight = deckHighlight.current?.animate([
      { opacity: 1 },
      { opacity: 1, offset: 0.55 },
      { opacity: 0 },
    ], timing)
    const icon = deckIcon.current?.animate([
      { color: "var(--primary-foreground)" },
      { color: "var(--primary-foreground)", offset: 0.55 },
      { color: "var(--primary)" },
    ], timing)
    const ring = reduceMotion ? undefined : deckPulseRing.current?.animate([
      { scale: 1, opacity: 1 },
      { scale: 1.65, opacity: 0 },
    ], timing)
    const pop = reduceMotion ? undefined : draftBadge.current?.animate([
      { scale: 1, boxShadow: "0 0 0 2px var(--background)" },
      { scale: 1.4, boxShadow: "0 0 0 2px var(--background)", offset: 0.25 },
      { scale: 1, boxShadow: "0 0 0 2px var(--background)", offset: 0.7 },
      { scale: 1, boxShadow: "0 0 0 0 var(--background)" },
    ], timing)

    return () => {
      highlight?.cancel()
      icon?.cancel()
      ring?.cancel()
      pop?.cancel()
    }
  }, [draft.size, hidden])

  useLayoutEffect(() => {
    if (confirming) {
      cancelButton.current?.focus()
    } else if (restoreFocus.current) {
      restoreFocus.current = false
      const target = draft.size > 0 ? clearButton.current : closeButton.current
      target?.focus()
    }
  }, [confirming, draft.size])

  async function handleDownload() {
    if (catalogue.status !== "ready" || !draft.size || cardsById.size !== draft.size || downloadRequest.current) return

    const controller = new AbortController()
    downloadRequest.current = controller
    setDownloading(true)
    setDownloadError("")
    try {
      const { downloadDeck } = await import("./download-deck")
      const cards = [...draft].flatMap((id) => {
        const card = cardsById.get(id)
        return card ? [{ name: card.name, url: cardAssetUrl(card.assets.print, catalogue.assetBase) }] : []
      })
      await downloadDeck(cards, controller.signal)
    } catch (error) {
      if (!controller.signal.aborted) setDownloadError(error instanceof Error ? error.message : "The deck could not be downloaded.")
    } finally {
      if (downloadRequest.current === controller) {
        downloadRequest.current = null
        if (!controller.signal.aborted) setDownloading(false)
      }
    }
  }

  function returnToDeck() {
    restoreFocus.current = true
    setConfirming(false)
  }

  function removeCard(id: string, button: HTMLButtonElement) {
    const row = button.closest("li")
    if (!row || row.inert) return

    const adjacentRow = [row.nextElementSibling, row.previousElementSibling]
      .find((sibling) => sibling?.matches("li:not([inert])"))
    const nextFocus = adjacentRow?.querySelector("button") ?? closeButton.current
    nextFocus?.focus()

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onRemove(id)
      return
    }

    row.inert = true
    const height = `${row.getBoundingClientRect().height}px`
    const marginBlockEnd = getComputedStyle(row).marginBlockEnd
    row.style.overflow = "clip"
    const exit = row.animate([
      { opacity: 1, height, marginBlockEnd },
      { opacity: 0, height: "0px", marginBlockEnd: "0px" },
    ], {
      duration: 220,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "forwards",
    })
    const remove = () => onRemove(id)
    void exit.finished.then(remove, remove)
  }

  return (
    <Sheet onOpenChange={(open) => {
      if (open) setConfirming(false)
    }}>
      <div className="relative" hidden={hidden}>
        <SheetTrigger asChild>
          <Button
            ref={deckTrigger}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={draft.size > 0 ? `Deck, ${draftLabel}` : "Deck"}
            className="spells-chrome-button relative size-8 text-primary"
          >
            <span ref={deckHighlight} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-primary opacity-0" />
            <span ref={deckPulseRing} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-primary opacity-0" />
            <Inbox ref={deckIcon} className="relative" aria-hidden="true" />
            {draft.size > 0 && (
              <Badge ref={draftBadge} aria-hidden="true" className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 py-0 text-[10px] leading-none tabular-nums">
                {draft.size}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <p className="sr-only" role="status">{draft.size > 0 ? draftLabel : "No cards in draft"}</p>
      </div>
      <SheetContent
        className="deck-panel"
        overlayClassName="bg-[#1a1a1acc] backdrop-blur-[5px]"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          closeButton.current?.focus()
        }}
        onCloseAutoFocus={(event) => {
          if (!printAfterClose.current) return

          event.preventDefault()
          printAfterClose.current = false
          setPrintOpen(true)
        }}
        onEscapeKeyDown={(event) => {
          if (confirming) {
            event.preventDefault()
            returnToDeck()
          }
        }}
      >
        <header className="deck-panel-header">
          <SheetTitle className="min-w-0 flex-1 text-xl/7">{confirming ? "Clear deck?" : "Deck"}</SheetTitle>
          {!confirming && draft.size > 0 && (
            <Button ref={clearButton} type="button" variant="ghost" size="sm" className="deck-panel-control h-8 px-2.5 text-primary" onClick={() => setConfirming(true)}>
              Clear
            </Button>
          )}
          <SheetClose asChild>
            <Button ref={closeButton} type="button" variant="ghost" size="icon" className="deck-panel-control size-8 text-primary" aria-label="Close deck">
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        </header>

        {confirming ? (
          <>
            <div className="deck-panel-scroll">
              <SheetDescription className="text-sm leading-5 text-white/60">
                Remove all cards from your deck draft?
              </SheetDescription>
            </div>
            <footer className="deck-panel-footer">
              <Button ref={cancelButton} type="button" variant="outline" className={secondaryDeckButtonClass} onClick={returnToDeck}>Cancel</Button>
              <Button type="button" variant="destructive" className="deck-panel-control flex-1" onClick={() => {
                onClear()
                returnToDeck()
              }}>
                Remove all
              </Button>
            </footer>
          </>
        ) : (
          <>
            <SheetDescription className="sr-only">Review and manage cards in your deck draft.</SheetDescription>
            {catalogue.status === "ready" && cardsById.size > 0 ? (
              <ul className="deck-panel-scroll flex flex-col" aria-label="Cards in deck">
                {[...draft].map((id) => {
                  const card = cardsById.get(id)
                  if (!card) return null

                  return (
                    <li key={id} className="mb-4 flex min-h-0 shrink-0 items-center gap-4 last:mb-0">
                      <img
                        src={cardAssetUrl(card.assets.preview, catalogue.assetBase)}
                        alt=""
                        width={40}
                        height={56}
                        loading="lazy"
                        className="h-14 w-10 shrink-0 rounded-[6px] object-cover shadow-md"
                      />
                      <div className="min-w-0 flex-1 wrap-anywhere">
                        <p className="text-base/6 font-semibold">{card.name}</p>
                        <p className="text-sm/5 font-normal text-white/60">{cardSubtitle(card)}</p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="deck-panel-control size-8 shrink-0 text-primary"
                        aria-label={`Remove ${card.name}`}
                        onClick={(event) => removeCard(card.id, event.currentTarget)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="deck-panel-scroll flex">
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon" className="text-primary"><Inbox aria-hidden="true" /></EmptyMedia>
                    <EmptyTitle>Your deck is empty</EmptyTitle>
                    <EmptyDescription className="text-white/60">Select cards from the library, then choose Send to Deck.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </div>
            )}
            {downloadError && <p role="alert" className="px-5 text-sm/5 text-red-300">{downloadError}</p>}
            <p role="status" className="sr-only">{downloading ? "Preparing card downloads." : ""}</p>
            {draft.size > 0 && (
              <footer className="deck-panel-footer">
                <Button type="button" variant="outline" className={secondaryDeckButtonClass}
                  disabled={downloading || cardsById.size !== draft.size} onClick={() => void handleDownload()}>
                  <Download aria-hidden="true" />
                  {downloading ? "Downloading…" : "Download"}
                </Button>
                <SheetClose asChild>
                  <Button type="button" className="deck-panel-control flex-1" disabled={downloading || cardsById.size !== draft.size} onClick={() => { printAfterClose.current = true }}>
                    <Printer aria-hidden="true" />
                    Print
                  </Button>
                </SheetClose>
              </footer>
            )}
          </>
        )}
      </SheetContent>
      <PrintSetupDialog catalogue={catalogue} draft={draft} open={printOpen} onOpenChange={setPrintOpen} onClose={() => deckTrigger.current?.focus()} />
    </Sheet>
  )
}
