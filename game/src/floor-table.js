// floor-table.js — the twelve floors of Lantern Deep. Every count the
// HUD, title and README quote comes from this table: maze size, keys,
// sentries, traps, gems, par time and the clock you race.
export const FLOORS = [
  { name: "Gatehouse Roots", w: 17, h: 13, keys: 1, sentries: 1, traps: 3,  gems: 6,  torches: 3, par: 55,  clock: 150, braid: 4,  theme: 0 },
  { name: "Cistern Walk",    w: 19, h: 13, keys: 1, sentries: 1, traps: 5,  gems: 7,  torches: 3, par: 65,  clock: 160, braid: 5,  theme: 0 },
  { name: "Bell Shaft",      w: 21, h: 15, keys: 2, sentries: 2, traps: 6,  gems: 8,  torches: 4, par: 80,  clock: 180, braid: 6,  theme: 1 },
  { name: "Keywright Row",   w: 23, h: 15, keys: 2, sentries: 2, traps: 8,  gems: 9,  torches: 4, par: 95,  clock: 195, braid: 7,  theme: 1 },
  { name: "Flooded Archive", w: 25, h: 17, keys: 2, sentries: 3, traps: 10, gems: 10, torches: 5, par: 110, clock: 210, braid: 8,  theme: 2 },
  { name: "Sentry Gallery",  w: 27, h: 17, keys: 3, sentries: 3, traps: 12, gems: 11, torches: 5, par: 125, clock: 225, braid: 9,  theme: 2 },
  { name: "Lantern Market",  w: 29, h: 19, keys: 3, sentries: 4, traps: 14, gems: 12, torches: 6, par: 140, clock: 240, braid: 10, theme: 3 },
  { name: "The Long Wrong",  w: 31, h: 19, keys: 3, sentries: 4, traps: 16, gems: 13, torches: 6, par: 160, clock: 260, braid: 11, theme: 3 },
  { name: "Spike Conservatory", w: 33, h: 21, keys: 3, sentries: 5, traps: 20, gems: 14, torches: 7, par: 180, clock: 285, braid: 12, theme: 4 },
  { name: "Oilblack Vaults", w: 35, h: 21, keys: 4, sentries: 5, traps: 22, gems: 15, torches: 7, par: 200, clock: 305, braid: 13, theme: 4 },
  { name: "Warden's Spiral", w: 37, h: 23, keys: 4, sentries: 6, traps: 26, gems: 16, torches: 8, par: 225, clock: 330, braid: 14, theme: 5 },
  { name: "The Dawn Door",   w: 39, h: 25, keys: 4, sentries: 7, traps: 30, gems: 18, torches: 9, par: 255, clock: 360, braid: 16, theme: 5 },
];
export const KEY_COLORS = [
  { id: "bronze", label: "BRONZE", fill: "#d98a3d", dark: "#7a4517" },
  { id: "silver", label: "SILVER", fill: "#cfd8e6", dark: "#6d7b91" },
  { id: "gold",   label: "GOLD",   fill: "#ffd84d", dark: "#8a6a10" },
  { id: "ruby",   label: "RUBY",   fill: "#ff5d73", dark: "#7d1f31" },
];
// Corridors are bright carved parchment on every floor; walls are the
// deep saturated mass. The hue changes per floor, the contrast never
// does, so the path network reads at thumbnail size on all 12 floors.
export const THEMES = [
  { wall: "#24366b", wallTop: "#5b7fd6", wallDark: "#101c3d", floorA: "#f6e3b4", floorB: "#ecd29b", grout: "#b98d4f", accent: "#ffb84d" },
  { wall: "#3a2470", wallTop: "#8a63e8", wallDark: "#1d1140", floorA: "#f3e2c2", floorB: "#e9d0a4", grout: "#a97f52", accent: "#ffd84d" },
  { wall: "#0a4a56", wallTop: "#22b8c4", wallDark: "#052a33", floorA: "#f6e7bc", floorB: "#eed9a2", grout: "#b08a4e", accent: "#7df0d4" },
  { wall: "#4a2a10", wallTop: "#e08a35", wallDark: "#2a1708", floorA: "#f8e8c0", floorB: "#f0d8a2", grout: "#ba8c4e", accent: "#ffc46b" },
  { wall: "#571b4a", wallTop: "#e04fa8", wallDark: "#2e0d28", floorA: "#f5e3c4", floorB: "#ecd2a6", grout: "#ac8254", accent: "#ff9ecb" },
  { wall: "#14402a", wallTop: "#3fae6a", wallDark: "#08231a", floorA: "#f4e6ba", floorB: "#ead39c", grout: "#ad874c", accent: "#b6ff8a" },
];
export function floorSpec(floorNumber) {
  return FLOORS[Math.max(1, Math.min(FLOORS.length, floorNumber)) - 1];
}
export function totalCounts() {
  const sum = (key) => FLOORS.reduce((acc, f) => acc + f[key], 0);
  return {
    floors: FLOORS.length, keys: sum("keys"), sentries: sum("sentries"),
    traps: sum("traps"), gems: sum("gems"), torches: sum("torches"),
  };
}
