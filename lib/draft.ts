import { cleanDraft, normalizeDraft, type LetterDraft } from "./types";

const DRAFT_KEY = "imadethisforyou.draft.v1";

/**
 * The draft lives in sessionStorage only. It is scoped to this tab, survives
 * route changes, and disappears when the tab closes. The hash fragment and the
 * server never see it in plaintext.
 */
export function saveDraft(draft: LetterDraft): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(cleanDraft(draft)));
    return true;
  } catch {
    return false;
  }
}

export function loadDraft(): LetterDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return normalizeDraft(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Storage can be disabled in strict privacy modes. Nothing to clear then.
  }
}
