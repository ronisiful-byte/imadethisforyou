"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { loadDraft, saveDraft } from "@/lib/draft";
import { FONT_OPTIONS } from "@/lib/fonts";
import { PALETTE } from "@/lib/palette";
import { THEME_OPTIONS } from "@/lib/themes";
import {
  cleanDraft,
  DEFAULT_DRAFT,
  EXPIRY_OPTIONS,
  LONG_MESSAGE_THRESHOLD,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  normalizeMessage,
  type LetterDraft,
} from "@/lib/types";

import { ArrowRightIcon, LockIcon, ShieldIcon } from "./Icons";
import { MiniPreview } from "./MiniPreview";
import { SiteFooter } from "./SiteFooter";
import { Wordmark } from "./Wordmark";

const STEPS = [
  {
    number: "01",
    title: "Write it down",
    copy: "Your letter, optional names, a typeface, a fireworks palette, and a window of 30 minutes, one hour, or four hours.",
  },
  {
    number: "02",
    title: "Step into the preview",
    copy: "The same live lake, the same colors, the same slow reveal. Replay the night as often as you like before you seal it.",
  },
  {
    number: "03",
    title: "Seal it in your browser",
    copy: "Your letter is compressed and locked with AES-256-GCM. The key is written only into the link. No server ever sees the words.",
  },
] as const;

const PRIVACY_POINTS = [
  {
    title: "No backend",
    copy: "There are no API routes, no database, and no analytics. Nothing is uploaded while you write.",
  },
  {
    title: "The key lives after #",
    copy: "Browsers never send the part of a link after the # to a server. The decryption key stays in that fragment.",
  },
  {
    title: "It fades on its own",
    copy: "The link checks its own deadline on the receiver's device, then opens a quiet closing screen instead of the letter.",
  },
] as const;

export function HomeClient() {
  const router = useRouter();
  const [draft, setDraft] = useState<LetterDraft>({ ...DEFAULT_DRAFT });
  const [hydrated, setHydrated] = useState(false);

  // Returning from Preview restores whatever was being written in this tab.
  useEffect(() => {
    const saved = loadDraft();
    if (saved) setDraft(saved);
    setHydrated(true);
  }, []);

  const update = <K extends keyof LetterDraft>(key: K, value: LetterDraft[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
  };

  const clean = cleanDraft(draft);
  const liveDraft: LetterDraft = { ...draft, message: normalizeMessage(draft.message) };
  const charCount = draft.message.length;
  const canPreview = clean.message.length > 0;
  const isLong = charCount > LONG_MESSAGE_THRESHOLD;
  const atLimit = charCount >= MAX_MESSAGE_LENGTH;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canPreview) return;
    saveDraft(clean);
    router.push("/preview");
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-x-clip">
      <header className="relative z-20 mx-auto flex w-full max-w-[1180px] items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-6">
        <Wordmark />
        <nav className="flex items-center gap-5" aria-label="Primary">
          <a
            href="#how-it-works"
            className="hidden text-[12px] font-medium text-slate-400 transition-colors hover:text-pearl sm:inline"
          >
            How it works
          </a>
          <a
            href="#privacy"
            className="hidden text-[12px] font-medium text-slate-400 transition-colors hover:text-pearl sm:inline"
          >
            Privacy
          </a>
          <span className="hidden h-4 w-px bg-white/10 sm:inline-block" />
          <span className="hidden items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500 sm:inline-flex">
            <LockIcon className="h-3.5 w-3.5 text-gold/70" />
            Sealed in your browser
          </span>
        </nav>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1180px] flex-1 px-5 pb-4 sm:px-8">
        <div className="grid gap-9 lg:grid-cols-12 lg:gap-10">
          {/* Left: the promise + a live miniature of the night */}
          <div className="flex flex-col gap-7 lg:col-span-5 lg:pt-2">
            <div className="animate-rise">
              <p className="eyebrow flex items-center gap-2.5">
                <span className="h-px w-6 bg-gold/60" />
                A private letter, sealed in your browser
              </p>

              <h1 className="mt-5 font-editorial text-[3.3rem] font-medium leading-[0.94] tracking-[-0.03em] text-pearl sm:text-[4.3rem] lg:text-[4.65rem]">
                Some words
                <br />
                deserve{" "}
                <span
                  className="bg-clip-text italic text-transparent"
                  style={{
                    backgroundImage:
                      "linear-gradient(105deg, #fff4e2 0%, #ffd596 38%, #f2b25f 100%)",
                  }}
                >
                  a sky.
                </span>
              </h1>

              <p className="mt-5 max-w-md text-[15px] font-light leading-[1.75] text-slate-300/85">
                Write a letter, choose the colors of its fireworks, and seal it
                with a key that never leaves this page. They get one private
                link, one QR card, and a show that fades on its own.
              </p>

              <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-500">
                <li className="flex items-center gap-1.5">
                  <ShieldIcon className="h-3.5 w-3.5 text-gold/70" />
                  AES-256-GCM
                </li>
                <li>No server copy</li>
                <li>30m · 1h · 4h</li>
              </ul>
            </div>

            <div className="animate-rise [animation-delay:140ms]">
              <MiniPreview draft={liveDraft} />
            </div>
          </div>

          {/* Right: the composer */}
          <div className="animate-rise lg:col-span-7 [animation-delay:80ms]">
            <form
              onSubmit={handleSubmit}
              noValidate
              aria-busy={!hydrated}
              className="panel rounded-[30px] p-5 sm:p-7 lg:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">The letter</p>
                  <h2 className="mt-2 font-editorial text-[1.9rem] font-medium leading-tight tracking-[-0.015em] text-pearl sm:text-[2.15rem]">
                    Write it by hand, send it by sky.
                  </h2>
                </div>
                <span className="hidden shrink-0 rounded-full border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500 sm:inline">
                  01 / 03
                </span>
              </div>

              {/* Message */}
              <div className="mt-6">
                <div className="flex items-baseline justify-between gap-3">
                  <label
                    htmlFor="message"
                    className="text-[12px] font-medium tracking-[0.01em] text-pearl/90"
                  >
                    Your letter
                    <span className="ml-2 font-mono text-[9px] font-normal uppercase tracking-[0.16em] text-gold/70">
                      required
                    </span>
                  </label>
                </div>

                <textarea
                  id="message"
                  name="message"
                  rows={6}
                  required
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={draft.message}
                  onChange={(event) =>
                    update("message", normalizeMessage(event.target.value))
                  }
                  placeholder="Tell them what you never got around to saying…"
                  aria-describedby="letter-hint letter-counter letter-warning"
                  className="field field-area mt-2.5"
                />

                <div className="mt-2.5 flex items-start justify-between gap-3">
                  <p id="letter-hint" className="text-[11px] leading-relaxed text-slate-500">
                    {atLimit
                      ? "You have reached the limit — time to let it fly."
                      : "A few honest lines are plenty. Line breaks are kept."}
                  </p>
                  <span
                    id="letter-counter"
                    aria-live="polite"
                    className={`shrink-0 font-mono text-[10.5px] tabular-nums ${
                      atLimit
                        ? "text-copper"
                        : isLong
                          ? "text-amber"
                          : "text-slate-500"
                    }`}
                  >
                    {charCount.toLocaleString("en-US")} /{" "}
                    {MAX_MESSAGE_LENGTH.toLocaleString("en-US")}
                  </span>
                </div>

                {isLong ? (
                  <p
                    id="letter-warning"
                    role="status"
                    className="mt-3 flex gap-2.5 rounded-2xl border border-amber/20 bg-amber/[0.06] px-3.5 py-3 text-[12px] leading-relaxed text-amber/90"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-amber"
                    />
                    <span>
                      This letter is getting long —{" "}
                      <strong className="font-semibold text-amber">
                        {charCount.toLocaleString("en-US")} characters
                      </strong>
                      . The link and QR card grow with every word, and some
                      messaging apps trim very long links. Keep it under{" "}
                      {LONG_MESSAGE_THRESHOLD.toLocaleString("en-US")} characters
                      for the safest scan.
                    </span>
                  </p>
                ) : null}
              </div>

              {/* Optional names */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="forName"
                    className="text-[12px] font-medium tracking-[0.01em] text-pearl/90"
                  >
                    For
                    <span className="ml-2 font-mono text-[9px] font-normal uppercase tracking-[0.16em] text-slate-500">
                      optional
                    </span>
                  </label>
                  <input
                    id="forName"
                    name="forName"
                    type="text"
                    maxLength={MAX_NAME_LENGTH}
                    autoComplete="off"
                    spellCheck={false}
                    value={draft.forName}
                    onChange={(event) => update("forName", event.target.value)}
                    placeholder="Their name"
                    className="field mt-2 px-4 py-3"
                  />
                </div>
                <div>
                  <label
                    htmlFor="fromName"
                    className="text-[12px] font-medium tracking-[0.01em] text-pearl/90"
                  >
                    From
                    <span className="ml-2 font-mono text-[9px] font-normal uppercase tracking-[0.16em] text-slate-500">
                      optional
                    </span>
                  </label>
                  <input
                    id="fromName"
                    name="fromName"
                    type="text"
                    maxLength={MAX_NAME_LENGTH}
                    autoComplete="off"
                    spellCheck={false}
                    value={draft.fromName}
                    onChange={(event) => update("fromName", event.target.value)}
                    placeholder="Your name"
                    className="field mt-2 px-4 py-3"
                  />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                Leave either name empty and it simply won&apos;t appear in the
                letter.
              </p>

              {/* Typeface */}
              <fieldset className="mt-7 border-0 p-0">
                <legend className="text-[12px] font-medium tracking-[0.01em] text-pearl/90">
                  Typeface
                </legend>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  {FONT_OPTIONS.map((font) => (
                    <button
                      key={font.key}
                      type="button"
                      aria-pressed={draft.fontKey === font.key}
                      onClick={() => update("fontKey", font.key)}
                      className="option-card items-center gap-2.5 px-3 py-3 sm:gap-3 sm:px-3.5"
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03] text-[1.25rem] leading-none text-pearl sm:h-10 sm:w-10 sm:text-[1.35rem] ${font.sampleClass}`}
                      >
                        Aa
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12px] font-medium leading-tight text-pearl">
                          {font.label}
                        </span>
                        <span className="mt-1 block text-[10.5px] leading-snug text-slate-500">
                          {font.note}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </fieldset>

              {/* Fireworks palette */}
              <fieldset className="mt-7 border-0 p-0">
                <legend className="text-[12px] font-medium tracking-[0.01em] text-pearl/90">
                  Fireworks palette
                </legend>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  {THEME_OPTIONS.map((theme) => {
                    const active = draft.themeKey === theme.key;
                    return (
                      <button
                        key={theme.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => update("themeKey", theme.key)}
                        className="option-card flex-col px-3.5 py-3.5 sm:px-4"
                        style={
                          active
                            ? {
                                background: `linear-gradient(135deg, ${theme.glow}24, rgba(255,255,255,0.025))`,
                                borderColor: `${theme.glow}9c`,
                              }
                            : undefined
                        }
                      >
                        <span className="flex items-center gap-1.5" aria-hidden="true">
                          {theme.swatches.map((swatch) => (
                            <span
                              key={swatch}
                              className="h-3.5 w-3.5 rounded-full border border-white/20"
                              style={{
                                backgroundColor: PALETTE[swatch].hex,
                                boxShadow: `0 0 10px ${PALETTE[swatch].hex}55`,
                              }}
                            />
                          ))}
                        </span>
                        <span className="mt-2.5 block text-[12.5px] font-medium leading-tight text-pearl">
                          {theme.name}
                        </span>
                        <span className="mt-1 block text-[10.5px] leading-snug text-slate-500">
                          {theme.note}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Expiry */}
              <fieldset className="mt-7 border-0 p-0">
                <legend className="text-[12px] font-medium tracking-[0.01em] text-pearl/90">
                  The show ends after
                </legend>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-2xl border border-white/[0.07] bg-[#03060e]/55 p-1.5">
                  {EXPIRY_OPTIONS.map((option) => {
                    const active = draft.expiryKey === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => update("expiryKey", option.key)}
                        className={`rounded-xl px-2 py-2.5 text-center transition-all duration-300 ${
                          active
                            ? "bg-gradient-to-b from-gold/25 to-gold/10 text-pearl shadow-[inset_0_0_0_1px_rgba(246,201,135,0.5)]"
                            : "text-slate-400 hover:bg-white/[0.045] hover:text-pearl"
                        }`}
                      >
                        <span className="block font-mono text-[13px] font-medium tracking-wide">
                          {option.code}
                        </span>
                        <span
                          className={`mt-1 block text-[10px] ${
                            active ? "text-gold/85" : "text-slate-500"
                          }`}
                        >
                          {option.blurb}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                  After the timer runs out, the link opens a quiet closing
                  screen. Nothing is stored.
                </p>
              </fieldset>

              {/* Primary CTA */}
              <div className="mt-7 flex flex-col gap-3.5 border-t border-white/[0.07] pt-6 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  disabled={!canPreview}
                  className="btn btn-primary group min-h-[52px] w-full px-7 py-3.5 text-[14px] sm:w-auto sm:min-w-[238px]"
                >
                  Preview Experience
                  <ArrowRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                </button>
                <p className="text-center text-[11px] leading-relaxed text-slate-500 sm:max-w-[220px] sm:text-left">
                  {canPreview
                    ? "Next: watch the exact show they will see. You can still change everything."
                    : "Write at least one word to light the sky."}
                </p>
              </div>
            </form>
          </div>
        </div>

        {/* How it works */}
        <section id="how-it-works" className="mt-20 scroll-mt-8 sm:mt-28">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">How it works</p>
              <h2 className="mt-3 font-editorial text-[2.35rem] font-medium leading-[1.04] tracking-[-0.02em] text-pearl sm:text-[3rem]">
                A small ritual,{" "}
                <span className="italic text-gold">kept private.</span>
              </h2>
            </div>
            <p className="max-w-sm text-[13px] font-light leading-relaxed text-slate-400">
              Three quiet steps. No account, no upload, no copy left behind.
            </p>
          </div>

          <div className="mt-9 grid gap-px overflow-hidden rounded-[26px] border border-white/[0.07] bg-white/[0.07] md:grid-cols-3">
            {STEPS.map((step) => (
              <article key={step.number} className="bg-[#040812]/85 p-6 sm:p-7">
                <span className="font-mono text-[10px] tracking-[0.2em] text-gold/70">
                  {step.number}
                </span>
                <h3 className="mt-5 font-editorial text-[1.7rem] font-medium leading-tight text-pearl">
                  {step.title}
                </h3>
                <p className="mt-3 text-[13px] font-light leading-[1.75] text-slate-400">
                  {step.copy}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Privacy */}
        <section
          id="privacy"
          className="mt-6 grid scroll-mt-8 gap-8 rounded-[26px] border border-white/[0.07] bg-[#040812]/65 p-6 sm:mt-8 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10"
        >
          <div className="lg:col-span-5">
            <p className="eyebrow">Under the hood</p>
            <h2 className="mt-3 font-editorial text-[2.1rem] font-medium leading-[1.05] tracking-[-0.02em] text-pearl sm:text-[2.5rem]">
              What leaves this page?{" "}
              <span className="italic text-gold">Only a link.</span>
            </h2>
            <p className="mt-4 max-w-md text-[13px] font-light leading-[1.75] text-slate-400">
              Your words are compressed with lz-string, encrypted with AES-256-GCM
              in your browser, and placed in the part of the URL that browsers
              never send to a server. Even we could not read it.
            </p>
          </div>

          <ul className="grid gap-5 sm:grid-cols-3 lg:col-span-7">
            {PRIVACY_POINTS.map((point) => (
              <li key={point.title} className="border-l border-white/[0.09] pl-4">
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-pearl/90">
                  {point.title}
                </h3>
                <p className="mt-2.5 text-[12.5px] font-light leading-[1.7] text-slate-400">
                  {point.copy}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <SiteFooter className="mt-14" />
    </div>
  );
}
