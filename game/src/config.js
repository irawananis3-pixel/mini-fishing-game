// Lantern Lake — species, spots, baits and gear tables.
// Every number the balance depends on lives here so the fight, the shop
// and the catch log all read from one place.

export const VIEW = { width: 1280, height: 800, panelX: 1012 };
export const DAY_SECONDS = 180;

export const SPOTS = [
  {
    id: "reeds", key: "1", name: "Shallow Reeds", depth: "0.8 m",
    blurb: "Warm shallows. Small fish, fast bites.",
    biteRate: 1.35, rareBonus: 0, water: "#1d6f77", deep: "#0d3d4a",
  },
  {
    id: "buoy", key: "2", name: "Lantern Buoy", depth: "2.4 m",
    blurb: "Deep water under the lanterns. Bigger fish.",
    biteRate: 1.0, rareBonus: 0.10, water: "#175d78", deep: "#0a2f47",
  },
  {
    id: "bridge", key: "3", name: "Old Bridge", depth: "3.6 m",
    blurb: "Shadow and current. Slow, but legends live here.",
    biteRate: 0.78, rareBonus: 0.22, water: "#144a6b", deep: "#07253d",
  },
];

export const BAITS = [
  { id: "worm", name: "Earthworm", price: 0, bite: 1.0, rare: 0, note: "Free. Everything nibbles it." },
  { id: "corn", name: "Sweet Corn", price: 6, bite: 1.15, rare: 0.04, note: "Carp and gourami love it." },
  { id: "shrimp", name: "River Shrimp", price: 14, bite: 1.05, rare: 0.12, note: "Catfish and snakehead bait." },
  { id: "glow", name: "Glow Lure", price: 30, bite: 0.95, rare: 0.30, note: "Koi and arowana cannot resist." },
];

// fight: how hard it pulls. surge: how often it runs. value: coins per kg.
export const SPECIES = [
  { id: "tilapia", name: "Tilapia", color: "#8fb8a8", belly: "#d9e8d2", fin: "#4d7a68",
    minKg: 0.3, maxKg: 1.4, value: 9, fight: 0.55, surge: 0.25, spots: [0, 1], baits: ["worm", "corn"], rarity: "common" },
  { id: "gourami", name: "Gourami", color: "#c9a86a", belly: "#f0dfae", fin: "#8a6a35",
    minKg: 0.4, maxKg: 1.8, value: 13, fight: 0.7, surge: 0.3, spots: [0, 1], baits: ["corn", "worm"], rarity: "common" },
  { id: "carp", name: "Mirror Carp", color: "#d8a24a", belly: "#f6dd9a", fin: "#9c6a1e",
    minKg: 0.8, maxKg: 3.6, value: 16, fight: 1.0, surge: 0.45, spots: [0, 1, 2], baits: ["corn", "worm"], rarity: "uncommon" },
  { id: "catfish", name: "Catfish", color: "#5d6b7a", belly: "#b9c4c9", fin: "#39434e",
    minKg: 1.0, maxKg: 4.8, value: 18, fight: 1.15, surge: 0.4, spots: [1, 2], baits: ["shrimp", "worm"], rarity: "uncommon" },
  { id: "snakehead", name: "Snakehead", color: "#6d7a4a", belly: "#cfd6a4", fin: "#46522c",
    minKg: 0.9, maxKg: 4.2, value: 24, fight: 1.45, surge: 0.7, spots: [1, 2], baits: ["shrimp", "glow"], rarity: "rare" },
  { id: "eel", name: "River Eel", color: "#7a6a8f", belly: "#cbbfd8", fin: "#4e4266",
    minKg: 0.6, maxKg: 2.6, value: 28, fight: 1.3, surge: 0.85, spots: [2], baits: ["shrimp", "worm"], rarity: "rare", long: true },
  { id: "koi", name: "Lantern Koi", color: "#f2f0e6", belly: "#ffffff", fin: "#e4572e", patch: "#e4572e",
    minKg: 1.2, maxKg: 5.5, value: 42, fight: 1.5, surge: 0.6, spots: [1, 2], baits: ["glow", "corn"], rarity: "rare" },
  { id: "arowana", name: "Golden Arowana", color: "#f4c542", belly: "#ffe9a3", fin: "#c98a12",
    minKg: 2.0, maxKg: 7.5, value: 80, fight: 1.9, surge: 0.9, spots: [2], baits: ["glow"], rarity: "legendary", long: true },
];

export const GEAR = [
  { id: "rod", name: "Bamboo Rod → Carbon Rod", icon: "🎣",
    levels: ["Bamboo Rod", "Fibreglass Rod", "Carbon Rod", "Master Rod"],
    prices: [60, 140, 300], note: "Longer casts, wider strike window." },
  { id: "reel", name: "Reel", icon: "🌀",
    levels: ["Wooden Reel", "Brass Reel", "Smooth Reel", "Pro Reel"],
    prices: [50, 120, 260], note: "Reels faster, tension builds slower." },
  { id: "line", name: "Line", icon: "🧵",
    levels: ["Cotton Line", "Nylon Line", "Braided Line", "Steel Leader"],
    prices: [40, 100, 220], note: "Higher snap limit, fish tire sooner." },
  { id: "lantern", name: "Lantern", icon: "🏮",
    levels: ["Candle Lantern", "Oil Lantern", "Bright Lantern", "Moon Lantern"],
    prices: [45, 110, 240], note: "Light draws rare fish at dusk." },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
