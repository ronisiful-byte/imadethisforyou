import { EXPIRY_MS, type ExpiryKey } from "./types";

/** Formats a countdown as MM:SS below an hour, or H:MM:SS above it. */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function expiryLabel(key: ExpiryKey): string {
  switch (key) {
    case "30m":
      return "30 minutes";
    case "4h":
      return "4 hours";
    default:
      return "1 hour";
  }
}

export function expiryCodeForMs(ms: number): string {
  if (Math.abs(ms - EXPIRY_MS["30m"]) < 1000) return "30m";
  if (Math.abs(ms - EXPIRY_MS["4h"]) < 1000) return "4h";
  return "1h";
}

export function formatClockTime(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} kB`;
}
