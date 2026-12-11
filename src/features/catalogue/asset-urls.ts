export const catalogueFile = "catalogue.json"
export const localAssetDirectory = "__local-cards/"

const assetPath = /^(?:[a-z0-9][a-z0-9-]*\/)+(?:print\.pdf|preview\.webp)$/

export function isCardAssetPath(path: string) {
  return assetPath.test(path)
}

export function resolveAssetBase(configuredBase: string, appBase: URL) {
  const url = new URL(configuredBase, appBase)
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("The asset base must be an HTTP(S) directory URL without credentials, a query, or a fragment.")
  }

  if (!url.pathname.endsWith("/")) url.pathname += "/"
  return url
}

export function cardAssetUrl(path: string, base: URL) {
  if (!isCardAssetPath(path)) throw new Error("Invalid card asset path.")
  return new URL(path, base).href
}
