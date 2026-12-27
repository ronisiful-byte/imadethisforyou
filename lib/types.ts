export const FONT_KEYS = ["serif", "script", "sans", "mono"] as const;
export type FontKey = (typeof FONT_KEYS)[number];

export const THEME_KEYS = [
  "goldPearl",
  "roseMagenta",
  "iceViolet",
  "amberCopper",
] as const;
export type ThemeKey = (typeof THEME_KEYS)[number];

export const EXPIRY_KEYS = ["30m", "1h", "4h"] as const;
export type ExpiryKey = (typeof EXPIRY_KEYS)[number];

export interface ExpiryOption {
  key: ExpiryKey;
  code: string;
  label: string;
  blurb: string;
  ms: number;
}

export const EXPIRY_OPTIONS: readonly ExpiryOption[] = [
  {
    key: "30m",
    code: "30m",
    label: "30 minutes",
    blurb: "A short spark",
    ms: 30 * 60 * 1000,
  },
  {
    key: "1h",
    code: "1h",
    label: "1 hour",
    blurb: "One golden hour",
    ms: 60 * 60 * 1000,
  },
  {
    key: "4h",
    code: "4h",
    label: "4 hours",
    blurb: "All evening",
    ms: 4 * 60 * 60 * 1000,
  },
];

export const EXPIRY_MS: Record<ExpiryKey, number> = {
  "30m": 30 * 60 * 1000,
  "1h": 60 * 60 * 1000,
  "4h": 4 * 60 * 60 * 1000,
};

/** Letters are meant to be read in one sitting. */
export const MAX_MESSAGE_LENGTH = 2000;
/** Past this point the link starts to grow quickly, so we show a gentle warning. */
export const LONG_MESSAGE_THRESHOLD = 1000;
export const MAX_NAME_LENGTH = 40;

export interface LetterDraft {
  message: string;
  forName: string;
  fromName: string;
  fontKey: FontKey;
  themeKey: ThemeKey;
  expiryKey: ExpiryKey;
}

export interface LetterPayload {
  message: string;
  forName?: string;
  fromName?: string;
  fontKey: FontKey;
  themeKey: ThemeKey;
  createdAt: number;
  expiresAt: number;
}

export const DEFAULT_DRAFT: LetterDraft = {
  message: "",
  forName: "",
  fromName: "",
  fontKey: "serif",
  themeKey: "goldPearl",
  expiryKey: "1h",
};

export function isFontKey(value: unknown): value is FontKey {
  return typeof value === "string" && (FONT_KEYS as readonly string[]).includes(value);
}

export function isThemeKey(value: unknown): value is ThemeKey {
  return typeof value === "string" && (THEME_KEYS as readonly string[]).includes(value);
}

export function isExpiryKey(value: unknown): value is ExpiryKey {
  return typeof value === "string" && (EXPIRY_KEYS as readonly string[]).includes(value);
}

export function cleanName(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
}

export function normalizeMessage(value: string): string {
  return value.replace(/\r\n?/g, "\n").slice(0, MAX_MESSAGE_LENGTH);
}

/** Produces the trimmed draft that is safe to preview, store, and seal. */
export function cleanDraft(draft: LetterDraft): LetterDraft {
  return {
    message: draft.message.replace(/\r\n?/g, "\n").trim().slice(0, MAX_MESSAGE_LENGTH),
    forName: cleanName(draft.forName),
    fromName: cleanName(draft.fromName),
    fontKey: isFontKey(draft.fontKey) ? draft.fontKey : DEFAULT_DRAFT.fontKey,
    themeKey: isThemeKey(draft.themeKey) ? draft.themeKey : DEFAULT_DRAFT.themeKey,
    expiryKey: isExpiryKey(draft.expiryKey) ? draft.expiryKey : DEFAULT_DRAFT.expiryKey,
  };
}

/** Reads an unknown value (for example, sessionStorage JSON) into a valid draft. */
export function normalizeDraft(value: unknown): LetterDraft {
  if (!value || typeof value !== "object") return { ...DEFAULT_DRAFT };
  const raw = value as Record<string, unknown>;
  return {
    message: typeof raw.message === "string" ? normalizeMessage(raw.message) : "",
    forName: typeof raw.forName === "string" ? cleanName(raw.forName) : "",
    fromName: typeof raw.fromName === "string" ? cleanName(raw.fromName) : "",
    fontKey: isFontKey(raw.fontKey) ? raw.fontKey : DEFAULT_DRAFT.fontKey,
    themeKey: isThemeKey(raw.themeKey) ? raw.themeKey : DEFAULT_DRAFT.themeKey,
    expiryKey: isExpiryKey(raw.expiryKey) ? raw.expiryKey : DEFAULT_DRAFT.expiryKey,
  };
}
