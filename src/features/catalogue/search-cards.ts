import type { Catalogue } from "./catalogue"

function searchWords(value: string) {
  return value.normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? []
}

export function searchCards(cards: readonly Catalogue["cards"][number][], query: string) {
  const terms = searchWords(query)
  if (terms.length === 0) return []

  return cards.filter(({ name, subtitle }) => {
    const text = searchWords(`${name} ${subtitle ?? ""}`).join(" ")
    return terms.every((term) => text.includes(term))
  })
}
