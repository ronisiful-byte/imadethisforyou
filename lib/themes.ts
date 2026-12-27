import { PALETTE, type PaletteKey } from "./palette";
import { THEME_KEYS, type ThemeKey } from "./types";

export interface Theme {
  key: ThemeKey;
  name: string;
  /** Short line used under the selector. */
  note: string;
  /** Slightly longer line used in send and receiver views. */
  blurb: string;
  /** Primary shell colors, cycled through the show schedule. */
  primaries: PaletteKey[];
  /** Secondary colors for senrin child bursts and crackle. */
  jewels: PaletteKey[];
  /** Four swatches for the selector and QR card. */
  swatches: PaletteKey[];
  accentHex: string;
  glow: string;
  gradient: string;
}

export const THEMES: Record<ThemeKey, Theme> = {
  goldPearl: {
    key: "goldPearl",
    name: "Gold & Pearl",
    note: "Warm gold, soft pearl",
    blurb: "Champagne gold and pearl light, with small amber sparks.",
    primaries: ["gold", "pearl", "amber"],
    jewels: ["gold", "pearl", "teal", "amber", "rose", "copper"],
    swatches: ["gold", "pearl", "amber", "teal"],
    accentHex: PALETTE.gold.hex,
    glow: "#f6c987",
    gradient: "linear-gradient(105deg, #fff4e2 0%, #ffd596 40%, #f2b25f 100%)",
  },
  roseMagenta: {
    key: "roseMagenta",
    name: "Rose & Magenta",
    note: "Velvet rose, bright magenta",
    blurb: "Velvet rose and bright magenta, with a violet afterglow.",
    primaries: ["rose", "magenta", "pearl"],
    jewels: ["rose", "magenta", "violet", "pearl", "gold", "magenta"],
    swatches: ["rose", "magenta", "violet", "pearl"],
    accentHex: PALETTE.rose.hex,
    glow: "#ff6f9f",
    gradient: "linear-gradient(105deg, #ffe3e6 0%, #ff9aa7 36%, #ff4f9e 100%)",
  },
  iceViolet: {
    key: "iceViolet",
    name: "Ice & Violet",
    note: "Glacier ice, cool violet",
    blurb: "Glacier blue and violet, with pearl and teal glints.",
    primaries: ["ice", "violet", "pearl"],
    jewels: ["ice", "violet", "teal", "pearl", "magenta", "ice"],
    swatches: ["ice", "violet", "teal", "pearl"],
    accentHex: PALETTE.ice.hex,
    glow: "#9aa9ff",
    gradient: "linear-gradient(105deg, #eef7ff 0%, #a9d2ff 36%, #b38cff 100%)",
  },
  amberCopper: {
    key: "amberCopper",
    name: "Amber & Copper",
    note: "Low amber, glowing copper",
    blurb: "Low amber and glowing copper, with gold and teal sparks.",
    primaries: ["amber", "copper", "gold"],
    jewels: ["amber", "copper", "gold", "rose", "teal", "pearl"],
    swatches: ["amber", "copper", "gold", "teal"],
    accentHex: PALETTE.amber.hex,
    glow: "#ffab5e",
    gradient: "linear-gradient(105deg, #fff0d8 0%, #ffc06c 38%, #f08a56 100%)",
  },
};

export const THEME_OPTIONS: Theme[] = THEME_KEYS.map((key) => THEMES[key]);

export function getTheme(key: ThemeKey): Theme {
  return THEMES[key] ?? THEMES.goldPearl;
}
