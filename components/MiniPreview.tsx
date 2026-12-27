import type { CSSProperties } from "react";

import { getFont } from "@/lib/fonts";
import { getTheme } from "@/lib/themes";
import { cleanName, type LetterDraft } from "@/lib/types";

import { FireworksCanvas } from "./FireworksCanvas";

interface MiniPreviewProps {
  draft: LetterDraft;
}

const MINI_LETTER_STYLE = {
  "--letter-size": "clamp(0.95rem, 1.5vw, 1.2rem)",
} as CSSProperties;

/**
 * Live home-page preview. The same engine that powers the full experience
 * runs here at a smaller size, and the words use the selected typeface.
 */
export function MiniPreview({ draft }: MiniPreviewProps) {
  const theme = getTheme(draft.themeKey);
  const font = getFont(draft.fontKey);
  const forName = cleanName(draft.forName);
  const fromName = cleanName(draft.fromName);
  const message = draft.message;
  const hasMessage = message.trim().length > 0;

  return (
    <section
      aria-label="Live preview of your letter"
      className="panel relative overflow-hidden rounded-[28px] p-2.5 sm:p-3"
    >
      <div className="relative h-[260px] overflow-hidden rounded-[20px] bg-[#02040a] sm:h-[320px] lg:h-[352px]">
        <div className="absolute inset-0">
          <FireworksCanvas themeKey={draft.themeKey} mini />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(2,4,10,0.5)_0%,rgba(2,4,10,0)_22%,rgba(2,4,10,0)_52%,rgba(2,4,10,0.62)_76%,rgba(2,4,10,0.92)_100%)]"
        />

        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 px-3.5 pt-3.5 sm:px-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#03060e]/55 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-pearl/85 backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gold" />
            </span>
            Live preview
          </span>
          <span
            className="rounded-full border border-white/10 bg-[#03060e]/55 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-pearl/75 backdrop-blur-md"
            style={{ color: theme.accentHex }}
          >
            {theme.name}
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 px-3 pb-3 sm:px-4 sm:pb-4">
          <div className="mx-auto w-full max-w-[27rem] rounded-[20px] border border-white/[0.09] bg-[#040812]/60 px-4 py-4 text-center shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-md sm:px-5">
            {forName ? (
              <p className="mb-2.5 font-mono text-[9px] uppercase tracking-[0.24em] text-gold/90">
                For{" "}
                <span className="ml-1 font-editorial text-[1.5em] normal-case italic leading-none tracking-normal text-pearl">
                  {forName}
                </span>
              </p>
            ) : (
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-px w-8 bg-gradient-to-r from-transparent via-gold/60 to-transparent"
              />
            )}

            <div
              className={`letter ${font.className} ${
                hasMessage ? "text-pearl" : "text-pearl/45"
              }`}
              style={MINI_LETTER_STYLE}
            >
              <p className="line-clamp-4 whitespace-pre-line">
                {hasMessage ? message : "Your words will drift here…"}
              </p>
              {fromName ? (
                <p
                  className="mt-[0.7em] text-right text-gold/85"
                  style={{ fontSize: "0.82em", lineHeight: 1.35 }}
                >
                  — {fromName}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between px-1 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500">
            <span>{font.label}</span>
            <span className="hidden sm:inline">one night by the water</span>
          </div>
        </div>
      </div>
    </section>
  );
}
