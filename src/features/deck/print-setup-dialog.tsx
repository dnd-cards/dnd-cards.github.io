import { useEffect, useId, useRef, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { cardAssetUrl } from "@/features/catalogue/asset-urls"
import type { CatalogueState } from "@/features/catalogue/use-catalogue"

import { paperSizes, type PrintPaper } from "./print-paper-sizes"

const printChoiceClass = "print-choice flex h-full flex-col gap-1 rounded-[10px] border border-border px-2.5 text-sm/5 hover:border-primary/60 peer-checked:border-primary peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
const backPreviewClass = "aspect-[63/88] w-12 rounded-[4px] object-cover sm:w-16"

type PrintSetupDialogProps = {
  catalogue: CatalogueState
  draft: ReadonlySet<string>
  open: boolean
  onOpenChange: (open: boolean) => void
  onClose: () => void
}

export function PrintSetupDialog({ catalogue, draft, open, onOpenChange, onClose }: PrintSetupDialogProps) {
  const paperGroup = useId()
  const backDesignId = useId()
  const [paper, setPaper] = useState<PrintPaper>(paperSizes[0])
  const [includeBack, setIncludeBack] = useState(true)
  const [backId, setBackId] = useState<string>()
  const [printState, setPrintState] = useState<"idle" | "creating" | "finished">("idle")
  const [error, setError] = useState("")
  const request = useRef<AbortController>(null)
  const creating = printState === "creating"
  const backs = catalogue.status === "ready" ? catalogue.catalogue.card_backs : []
  const selectedBack = backs.find((back) => back.id === backId) ??
    (catalogue.status === "ready" ? backs.find((back) => back.id === catalogue.catalogue.default_back_id) : undefined)

  useEffect(() => () => request.current?.abort(), [])

  function changeOpen(nextOpen: boolean) {
    if (!nextOpen) {
      request.current?.abort()
      request.current = null
      setPrintState("idle")
      setError("")
    }
    onOpenChange(nextOpen)
  }

  async function createPrintPdf() {
    if (catalogue.status !== "ready" || draft.size === 0 || request.current) return

    const controller = new AbortController()
    request.current = controller
    setPrintState("creating")
    setError("")

    try {
      const { createPrintPdf: generatePdf } = await import("./create-print-pdf")
      const { assetBase } = catalogue
      const cardsById = new Map(catalogue.catalogue.cards.map((card) => [card.id, card]))
      const cards = [...draft].map((id) => {
        const card = cardsById.get(id)
        if (!card) throw new Error("A card in your deck is missing from the catalogue.")
        return { url: cardAssetUrl(card.assets.print, assetBase), name: card.name }
      })
      const back = includeBack && selectedBack
        ? { url: cardAssetUrl(selectedBack.assets.print, assetBase), name: selectedBack.name }
        : undefined
      const bytes = await generatePdf(paper, cards, back, controller.signal)
      controller.signal.throwIfAborted()

      const downloadUrl = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }))
      const link = document.createElement("a")
      link.href = downloadUrl
      link.download = `dnd-cards-${paper.id}-print.pdf`
      document.body.append(link)
      try {
        link.click()
      } finally {
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 30_000)
      }
      setPrintState("finished")
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure instanceof Error ? failure.message : "The print PDF could not be created. Please try again.")
        setPrintState("idle")
      }
    } finally {
      if (request.current === controller) request.current = null
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="print-setup-overlay fixed inset-0 z-50 bg-[#1a1a1acc] backdrop-blur-[5px]" />
        <Dialog.Content
          className="print-setup-dialog fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 gap-6 overflow-y-auto rounded-xl border border-border p-5 text-foreground shadow-lg outline-none sm:p-6"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            onClose()
          }}
        >
          <header className="relative grid gap-2 pr-10">
            <Dialog.Title className="text-xl/7 font-semibold">Prepare for printing</Dialog.Title>
            <Dialog.Description className="text-sm/5 text-white/65">
              Choose your paper size and whether to include a card back. You’ll get one print-ready PDF with your deck laid out at actual card size, with cutting guides.
            </Dialog.Description>
            <Dialog.Close asChild>
              <Button type="button" variant="ghost" size="icon" className="absolute -top-1 -right-1 rounded-[10px] text-primary" aria-label="Close print setup">
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </header>

          <fieldset disabled={creating}>
            <legend className="mb-2 text-sm/5 font-semibold">Paper size</legend>
            <div className="grid grid-cols-3 gap-4">
              {paperSizes.map((option) => (
                <label key={option.id} className="relative min-w-0 cursor-pointer">
                  <input
                    className="peer sr-only"
                    type="radio"
                    name={paperGroup}
                    value={option.id}
                    checked={paper.id === option.id}
                    onChange={() => {
                      setPaper(option)
                      setPrintState("idle")
                      setError("")
                    }}
                  />
                  <span className={`${printChoiceClass} py-2`}>
                    <span className="font-medium">{option.name}</span>
                    <span className="text-xs/4 text-white/65">{option.dimensions}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid">
            <Checkbox
              className="min-h-10 cursor-pointer items-start font-medium [&>[data-slot=checkbox-box]]:mt-0.5"
              checked={includeBack && !!selectedBack}
              disabled={!selectedBack || creating}
              onCheckedChange={(checked) => setIncludeBack(checked === true)}
              aria-labelledby={`${backDesignId}-label`}
              aria-describedby={`${backDesignId}-help`}
            >
              <span className="flex flex-col gap-1">
                <span id={`${backDesignId}-label`} className="text-sm/5">Include a card back</span>
                <span id={`${backDesignId}-help`} className="text-sm/5 font-normal text-white/65">Add a back for every card. Print double-sided and flip on the long edge.</span>
              </span>
            </Checkbox>
            {selectedBack && catalogue.status === "ready" && (
              <div className="print-back-options" data-expanded={includeBack} inert={!includeBack}>
                <div className="min-h-0 overflow-clip [overflow-clip-margin:4px]">
                  <div className="mt-4 border-t border-border pt-3">
                    <fieldset className="min-w-0" disabled={creating}>
                      <legend className="mb-2 text-sm/5 font-semibold">Card back design</legend>
                      <div className="grid grid-cols-3 gap-4">
                        {backs.map((back) => (
                          <label key={back.id} className="relative min-w-0 cursor-pointer">
                            <input
                              className="peer sr-only"
                              type="radio"
                              name={backDesignId}
                              value={back.id}
                              checked={selectedBack.id === back.id}
                              onChange={() => setBackId(back.id)}
                            />
                            <span className={`${printChoiceClass} items-center gap-2 py-4 text-center text-xs/4 font-medium`}>
                              <img src={cardAssetUrl(back.assets.preview, catalogue.assetBase)} alt="" width={63} height={88} className={backPreviewClass} />
                              <span>{back.id === "default" ? "Astral" : back.name}</span>
                            </span>
                          </label>
                        ))}
                        {Array.from({ length: Math.max(0, 3 - backs.length) }, (_, index) => (
                          <div key={index} className="flex min-w-0 flex-col items-center gap-2 rounded-[10px] border border-border px-2.5 py-4 text-center text-xs/4 text-white/60">
                            <img
                              src={cardAssetUrl(selectedBack.assets.preview, catalogue.assetBase)}
                              alt=""
                              width={63}
                              height={88}
                              className={`${backPreviewClass} opacity-25 grayscale`}
                            />
                            <span>Coming soon</span>
                          </div>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && <p role="alert" className="text-sm/5 text-red-300">{error}</p>}
          <p role="status" className={printState === "idle" ? "sr-only" : "text-sm/5 text-white/65"}>
            {creating ? "Preparing the printable file…" : printState === "finished" ? "Print the PDF at Actual Size (100%)." : ""}
          </p>

          {creating && (
            <div role="progressbar" aria-label="Preparing the printable file" className="-mt-4 h-2 overflow-hidden rounded-full bg-primary/20">
              <div aria-hidden="true" className="h-full w-1/3 rounded-full bg-primary motion-safe:animate-pulse" />
            </div>
          )}

          <footer className="flex gap-4">
            <Dialog.Close asChild>
              <Button type="button" variant="outline" size="lg" className="min-w-0 flex-1 rounded-[10px] border-white/60 px-2 text-primary sm:px-8">Cancel</Button>
            </Dialog.Close>
            <Button
              type="button"
              size="lg"
              className="min-w-0 flex-1 rounded-[10px] px-2 whitespace-normal sm:px-8"
              disabled={creating || catalogue.status !== "ready" || draft.size === 0}
              onClick={() => void createPrintPdf()}
            >
              {creating ? "Creating PDF…" : "Create print PDF"}
            </Button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
