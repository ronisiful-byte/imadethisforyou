import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";

import {
  EXPIRY_MS,
  isFontKey,
  isThemeKey,
  MAX_MESSAGE_LENGTH,
  type LetterPayload,
} from "./types";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const IV_BYTES = 12;
const KEY_BYTES = 32;
const MAX_CLOCK_WINDOW = EXPIRY_MS["4h"] + 60_000;

const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> | null {
  if (!value || !BASE64URL_PATTERN.test(value)) return null;
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (value.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export function isWebCryptoAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.crypto !== "undefined" &&
    typeof window.crypto.subtle !== "undefined"
  );
}

/**
 * Turns a payload into the URL-safe hash fragment:
 *   v1=<base64url(iv || ciphertext)>&k=<base64url(raw 256-bit key)>
 *
 * The JSON is compressed with lz-string before encryption. The 12-byte IV is
 * random per letter and is stored in front of the ciphertext.
 */
export async function encryptLetter(payload: LetterPayload): Promise<string> {
  if (!isWebCryptoAvailable()) {
    throw new Error("Web Crypto is not available in this browser.");
  }

  const compressed = compressToEncodedURIComponent(JSON.stringify(payload));
  if (!compressed) throw new Error("The letter could not be compressed.");

  const plaintext = encoder.encode(compressed);
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, tagLength: 128 },
      key,
      plaintext,
    ),
  );
  const rawKey = new Uint8Array(await crypto.subtle.exportKey("raw", key));

  const sealed = new Uint8Array(IV_BYTES + ciphertext.length);
  sealed.set(iv, 0);
  sealed.set(ciphertext, IV_BYTES);

  return `v1=${bytesToBase64Url(sealed)}&k=${bytesToBase64Url(rawKey)}`;
}

function validatePayload(value: unknown): LetterPayload | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;

  if (typeof raw.message !== "string") return null;
  const message = raw.message.trim();
  if (!message || message.length > MAX_MESSAGE_LENGTH) return null;
  if (!isFontKey(raw.fontKey) || !isThemeKey(raw.themeKey)) return null;
  if (typeof raw.createdAt !== "number" || !Number.isFinite(raw.createdAt)) return null;
  if (typeof raw.expiresAt !== "number" || !Number.isFinite(raw.expiresAt)) return null;

  const createdAt = Math.floor(raw.createdAt);
  const expiresAt = Math.floor(raw.expiresAt);
  const lifetime = expiresAt - createdAt;
  if (lifetime <= 0 || lifetime > MAX_CLOCK_WINDOW) return null;

  const payload: LetterPayload = {
    message,
    fontKey: raw.fontKey,
    themeKey: raw.themeKey,
    createdAt,
    expiresAt,
  };

  if (typeof raw.forName === "string" && raw.forName.trim()) {
    payload.forName = raw.forName.trim().slice(0, 80);
  }
  if (typeof raw.fromName === "string" && raw.fromName.trim()) {
    payload.fromName = raw.fromName.trim().slice(0, 80);
  }

  return payload;
}

/**
 * Decrypts the fragment from a receiver URL. Returns null for a missing key,
 * a wrong key, modified bytes, or malformed JSON. It never throws.
 */
export async function decryptLetter(fragment: string): Promise<LetterPayload | null> {
  if (!isWebCryptoAvailable()) return null;

  try {
    const clean = fragment.startsWith("#") ? fragment.slice(1) : fragment;
    const params = new URLSearchParams(clean);
    const sealedParam = params.get("v1");
    const keyParam = params.get("k");
    if (!sealedParam || !keyParam) return null;

    const sealed = base64UrlToBytes(sealedParam);
    const rawKey = base64UrlToBytes(keyParam);
    if (!sealed || !rawKey) return null;
    if (sealed.length < IV_BYTES + 16 || rawKey.length !== KEY_BYTES) return null;

    const key = await crypto.subtle.importKey(
      "raw",
      rawKey,
      { name: "AES-GCM" },
      false,
      ["decrypt"],
    );
    const iv = new Uint8Array(sealed.subarray(0, IV_BYTES));
    const ciphertext = new Uint8Array(sealed.subarray(IV_BYTES));
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, tagLength: 128 },
      key,
      ciphertext,
    );

    const compressed = decoder.decode(plaintext);
    const json = decompressFromEncodedURIComponent(compressed);
    if (!json) return null;

    return validatePayload(JSON.parse(json));
  } catch {
    return null;
  }
}

export function buildShareUrl(origin: string, fragment: string): string {
  return `${origin.replace(/\/+$/, "")}/r#${fragment}`;
}
