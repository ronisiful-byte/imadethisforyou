"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

import { useCountdown } from "@/hooks/useCountdown";
import { decryptLetter } from "@/lib/crypto";
import type { LetterPayload } from "@/lib/types";

import { Experience } from "./Experience";
import { ClosedScreen, LoadingScreen } from "./screens";
import { SiteFooter } from "./SiteFooter";

type ReceiverState =
  | { status: "loading" }
  | { status: "ready"; payload: LetterPayload }
  | { status: "expired" }
  | { status: "invalid" };

function clearFragment(): void {
  try {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  } catch {
    // History replacement can fail in sandboxed frames; the screen still closes.
  }
}

/**
 * Receiver reveal view. The hash fragment is read and decrypted on this
 * device only. On any failure the payload is dropped and a calm closed
 * screen renders with no letter data in the tree.
 */
export function ReceiverClient() {
  const [state, setState] = useState<ReceiverState>({ status: "loading" });
  const expiresAt = state.status === "ready" ? state.payload.expiresAt : undefined;
  const remainingMs = useCountdown(expiresAt);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const fragment = window.location.hash;
      if (!fragment || fragment.length < 12) {
        setState({ status: "invalid" });
        return;
      }

      const payload = await decryptLetter(fragment);
      if (cancelled) return;

      if (!payload) {
        setState({ status: "invalid" });
        return;
      }

      if (Date.now() >= payload.expiresAt) {
        clearFragment();
        setState({ status: "expired" });
        return;
      }

      setState({ status: "ready", payload });
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const closeShow = useCallback(() => {
    clearFragment();
    setState({ status: "expired" });
  }, []);

  // Close the show live if the countdown reaches zero while it is open.
  useEffect(() => {
    if (state.status !== "ready" || expiresAt === undefined) return;
    if (remainingMs <= 0 && Date.now() >= expiresAt) {
      closeShow();
    }
  }, [state.status, expiresAt, remainingMs, closeShow]);

  let content: ReactNode;

  if (state.status === "loading") {
    content = <LoadingScreen label="Opening your letter…" />;
  } else if (state.status === "expired") {
    content = <ClosedScreen reason="expired" />;
  } else if (state.status === "invalid") {
    content = <ClosedScreen reason="invalid" />;
  } else {
    const { payload } = state;
    const shownRemaining =
      remainingMs > 0
        ? remainingMs
        : Math.max(0, payload.expiresAt - Date.now());

    content = (
      <Experience
        mode="receiver"
        message={payload.message}
        forName={payload.forName}
        fromName={payload.fromName}
        fontKey={payload.fontKey}
        themeKey={payload.themeKey}
        remainingMs={shownRemaining}
      />
    );
  }

  return (
    <div className="relative flex min-h-[100svh] flex-col">
      {content}
      <SiteFooter />
    </div>
  );
}
