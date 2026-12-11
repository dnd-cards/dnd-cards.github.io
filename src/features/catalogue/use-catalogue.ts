import { useEffect, useState } from "react"

import { localAssetDirectory, resolveAssetBase } from "./asset-urls"
import { fetchCatalogue, type Catalogue } from "./catalogue"

type CatalogueState =
  | { status: "unconfigured" | "loading" | "error" }
  | { status: "ready"; catalogue: Catalogue; assetBase: URL }

const configuredBase = import.meta.env.VITE_CARD_ASSET_BASE_URL?.trim() ||
  (import.meta.env.DEV ? localAssetDirectory : undefined)

export function useCatalogue() {
  const [state, setState] = useState<CatalogueState>({
    status: configuredBase ? "loading" : "unconfigured",
  })

  useEffect(() => {
    if (!configuredBase) return

    const configuredDirectory = configuredBase
    const abort = new AbortController()

    async function load() {
      try {
        const appBase = new URL(import.meta.env.BASE_URL, window.location.origin)
        const assetBase = resolveAssetBase(configuredDirectory, appBase)
        const catalogue = await fetchCatalogue(assetBase, abort.signal)
        if (!abort.signal.aborted) setState({ status: "ready", catalogue, assetBase })
      } catch {
        if (!abort.signal.aborted) setState({ status: "error" })
      }
    }

    void load()
    return () => abort.abort()
  }, [])

  return state
}

export type { CatalogueState }
