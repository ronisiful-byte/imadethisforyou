/**
 * Palette values taken from the linear-RGB tables in fireworks.py.
 * Display values use the same 1/1.9 gamma curve as the reference tone-mapper,
 * so swatches, sprites, and the scene share one color language.
 */
export const PALETTE_KEYS = [
  "gold",
  "pearl",
  "copper",
  "ice",
  "rose",
  "magenta",
  "violet",
  "teal",
  "amber",
] as const;

export type PaletteKey = (typeof PALETTE_KEYS)[number];

export interface PaletteColor {
  key: PaletteKey;
  linear: readonly [number, number, number];
  /** 0..255 display RGB, used by Canvas 2D drawing. */
  rgb: readonly [number, number, number];
  /** 0..1 display RGB, used by lighting math. */
  f: readonly [number, number, number];
  hex: string;
}

const LINEAR: Record<PaletteKey, readonly [number, number, number]> = {
  gold: [1.0, 0.66, 0.3],
  pearl: [1.0, 0.86, 0.66],
  copper: [1.0, 0.36, 0.16],
  ice: [0.25, 0.6, 1.0],
  rose: [1.0, 0.3, 0.34],
  magenta: [1.0, 0.08, 0.42],
  violet: [0.45, 0.18, 1.0],
  teal: [0.08, 0.9, 0.58],
  amber: [1.0, 0.55, 0.04],
};

const GAMMA = 1 / 1.9;

function toHex(channel: number): string {
  return Math.round(channel).toString(16).padStart(2, "0");
}

function buildColor(key: PaletteKey): PaletteColor {
  const linear = LINEAR[key];
  const f = linear.map((value) => Math.pow(value, GAMMA)) as [number, number, number];
  const rgb = f.map((value) => Math.round(value * 255)) as [number, number, number];
  return {
    key,
    linear,
    rgb,
    f,
    hex: `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`,
  };
}

export const PALETTE: Record<PaletteKey, PaletteColor> = PALETTE_KEYS.reduce(
  (acc, key) => {
    acc[key] = buildColor(key);
    return acc;
  },
  {} as Record<PaletteKey, PaletteColor>,
);

export function rgba(color: PaletteColor, alpha: number): string {
  return `rgba(${color.rgb[0]}, ${color.rgb[1]}, ${color.rgb[2]}, ${alpha})`;
}

export function rgbaChannels(
  r: number,
  g: number,
  b: number,
  alpha: number,
): string {
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`;
}
