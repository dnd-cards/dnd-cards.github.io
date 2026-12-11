export const categories = [
  { id: "classes", name: "Classes", status: "available" },
  { id: "backgrounds", name: "Backgrounds", status: "available" },
  { id: "species", name: "Species", status: "available" },
  { id: "feats", name: "Feats", status: "available" },
  { id: "equipment", name: "Equipment", status: "coming-soon" },
  { id: "spells", name: "Spells", status: "available" },
  { id: "magic-items", name: "Magic Items", status: "coming-soon" },
  { id: "conditions", name: "Conditions", status: "available" },
  { id: "monsters", name: "Monsters", status: "coming-soon" },
] as const

export type Category = (typeof categories)[number]
