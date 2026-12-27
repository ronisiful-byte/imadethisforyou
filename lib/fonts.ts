import type { FontKey } from "./types";

export interface FontOption {
  key: FontKey;
  label: string;
  note: string;
  /** CSS class applied to message text. */
  className: string;
  /** CSS class for the "Aa" specimen in the selector. */
  sampleClass: string;
  /** Font stack used when drawing the QR card on Canvas 2D. */
  canvasStack: string;
}

export const FONTS: Record<FontKey, FontOption> = {
  serif: {
    key: "serif",
    label: "Editorial Serif",
    note: "Quiet and classic",
    className: "letter-font-serif",
    sampleClass: "font-editorial font-medium",
    canvasStack: "'Cormorant Garamond', Georgia, serif",
  },
  script: {
    key: "script",
    label: "Handwritten Script",
    note: "Warm, like ink",
    className: "letter-font-script",
    sampleClass: "font-script font-semibold",
    canvasStack: "'Caveat', 'Segoe Script', cursive",
  },
  sans: {
    key: "sans",
    label: "Clean Sans",
    note: "Modern and clear",
    className: "letter-font-sans",
    sampleClass: "font-sans font-medium",
    canvasStack: "'Manrope', Arial, sans-serif",
  },
  mono: {
    key: "mono",
    label: "Monospace",
    note: "Typed, intimate",
    className: "letter-font-mono",
    sampleClass: "font-mono font-medium",
    canvasStack: "'JetBrains Mono', 'Courier New', monospace",
  },
};

export const FONT_OPTIONS: FontOption[] = [
  FONTS.serif,
  FONTS.script,
  FONTS.sans,
  FONTS.mono,
];

export function getFont(key: FontKey): FontOption {
  return FONTS[key] ?? FONTS.serif;
}
