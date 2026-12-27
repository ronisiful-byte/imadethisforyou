"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { loadDraft, saveDraft } from "@/lib/draft";
import { cleanDraft, type LetterDraft } from "@/lib/types";

import { Experience } from "./Experience";
import { ArrowLeftIcon, EyeIcon, LockIcon, ReplayIcon } from "./Icons";
import { EmptyNotice, LoadingScreen } from "./screens";
import { SiteFooter } from "./SiteFooter";

type Phase = "loading" | "ready" | "empty";

export function PreviewClient() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("loading");
  const [draft, setDraft] = useState<LetterDraft | null>(null);
  const [runToken, setRunToken] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const saved = loadDraft();
    const cleaned = saved ? cleanDraft(saved) : null;
    if (cleaned && cleaned.message) {
      setDraft(cleaned);
      setPhase("ready");
    } else {
      setPhase("empty");
    }
  }, []);

  const handleBack = () => {
    if (draft) saveDraft(draft);
    router.push("/");
  };

  const handleSeal = () => {
    if (!draft || leaving) return;
    setLeaving(true);
    saveDraft(draft);
    router.push("/send");
  };

  if (phase === "loading") {
    return (
      <div className="flex min-h-[100svh] flex-col">
        <LoadingScreen label="Setting up your preview…" />
        <SiteFooter />
      </div>
    );
  }

  if (phase === "empty" || !draft) {
    return (
      <div className="flex min-h-[100svh] flex-col">
        <EmptyNotice
          title="Nothing to preview yet."
          copy="Write a few words first, and they will appear here above the lake, under the fireworks."
        />
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[100svh] flex-col">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#03050d]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-2 px-3 sm:px-6">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Back to Edit"
            title="Back to Edit"
            className="btn btn-quiet h-10 shrink-0 rounded-full px-3 text-[12.5px] font-medium"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Edit</span>
          </button>

          <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-slate-400 md:inline-flex">
            <EyeIcon className="h-3.5 w-3.5 text-gold/75" />
            Sender preview
          </span>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setRunToken((value) => value + 1)}
              aria-label="Replay Animation"
              title="Replay Animation"
              className="btn btn-ghost h-10 shrink-0 px-3.5 text-[12.5px] font-medium sm:px-4"
            >
              <ReplayIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Replay Animation</span>
            </button>
            <button
              type="button"
              onClick={handleSeal}
              disabled={leaving}
              className="btn btn-primary h-10 shrink-0 px-3.5 text-[11.5px] sm:px-5 sm:text-[12.5px]"
            >
              <LockIcon className="h-4 w-4" />
              {leaving ? "Opening the seal…" : "Encrypt & Generate Link"}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Experience
          mode="preview"
          message={draft.message}
          forName={draft.forName || undefined}
          fromName={draft.fromName || undefined}
          fontKey={draft.fontKey}
          themeKey={draft.themeKey}
          expiryCode={draft.expiryKey}
          restartToken={runToken}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
