const classSubclasses = [
  ["Artificer", ["Alchemist", "Armorer", "Artillerist", "Battle Smith", "Cartographer"]],
  ["Barbarian", ["Path of the Berserker", "Path of the Wild Heart", "Path of the World Tree", "Path of the Zealot"]],
  ["Bard", ["College of Dance", "College of Glamour", "College of Lore", "College of Valor"]],
  ["Cleric", ["Life Domain", "Light Domain", "Trickery Domain", "War Domain"]],
  ["Druid", ["Circle of the Land", "Circle of the Moon", "Circle of the Sea", "Circle of the Stars"]],
  ["Fighter", ["Battle Master", "Champion", "Eldritch Knight", "Psi Warrior"]],
  ["Monk", ["Warrior of Mercy", "Warrior of Shadow", "Warrior of the Elements", "Warrior of the Open Hand"]],
  ["Paladin", ["Oath of Devotion", "Oath of Glory", "Oath of the Ancients", "Oath of Vengeance"]],
  ["Ranger", ["Beast Master", "Fey Wanderer", "Gloom Stalker", "Hunter"]],
  ["Rogue", ["Arcane Trickster", "Assassin", "Soulknife", "Thief"]],
  ["Sorcerer", ["Aberrant Sorcery", "Clockwork Sorcery", "Draconic Sorcery", "Wild Magic Sorcery"]],
  ["Warlock", ["Archfey Patron", "Celestial Patron", "Fiend Patron", "Great Old One Patron"]],
  ["Wizard", ["Abjurer", "Chronurgy Magic", "Diviner", "Evoker", "Graviturgy Magic", "Illusionist"]],
] as const

export type FilterGroup = { id: string; label: string } & (
  { options: readonly string[] } | { sections: typeof classSubclasses }
)

const spellClasses = classSubclasses.map(([className]) => className)

export const primaryFilters: readonly FilterGroup[] = [
  { id: "class", label: "Class", options: spellClasses },
  { id: "subclass", label: "Subclass", sections: classSubclasses },
  { id: "level", label: "Level", options: ["Cantrips", ...Array.from({ length: 9 }, (_, index) => `Level ${index + 1}`)] },
  { id: "school", label: "School", options: ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"] },
]

export const advancedFilters: readonly FilterGroup[] = [
  { id: "damage", label: "Damage type", options: ["Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning", "Necrotic", "Piercing", "Poison", "Psychic", "Radiant", "Slashing", "Thunder"] },
  { id: "casting", label: "Casting time", options: ["1 Action", "1 Bonus Action", "1 Reaction", "1 Minute", "10 Minutes", "1 Hour", "8 Hours", "12 Hours", "24 Hours", "Special"] },
  { id: "range", label: "Range", options: ["Self", "Touch", ...[5, 10, 15, 20, 30, 60, 90, 100, 120, 150, 300, 500, 1000].map((distance) => `${distance} ft.`), "1 Mile", "500 Miles", "Sight", "Unlimited", "Special"] },
  { id: "duration", label: "Duration", options: ["Instantaneous", "1 Round", "1 Minute", "10 Minutes", "1 Hour", "2 Hours", "8 Hours", "24 Hours", "7 Days", "10 Days", "30 Days", "1 Year", "Until Dispelled", "Until Dispelled or Triggered", "Special"] },
  { id: "components", label: "Components", options: ["Verbal (V)", "Somatic (S)", "Material (M)"] },
]
