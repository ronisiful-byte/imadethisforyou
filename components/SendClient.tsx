"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";

import { buildShareUrl, encryptLetter } from "@/lib/crypto";
import { loadDraft } from "@/lib/draft";
import {
  expiryCodeForMs,
  expiryLabel,
  formatCountdown,
} from "@/lib/format";
import { downloadQrCard } from "@/lib/qr-card";
import { getTheme } from "@/lib/themes";
import {
  cleanDraft,
  EXPIRY_MS,
  type LetterDraft,
  type LetterPayload,
} from "@/lib/types";
import { useCountdown } from "@/hooks/useCountdown";

import {
  ArrowLeftIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  DownloadIcon,
  ExternalIcon,
  LockIcon,
  ShieldIcon,
  SparkIcon,
} from "./Icons";
import { EmptyNotice, LoadingScreen } from "./screens";
import { SiteFooter } from "./SiteFooter";
import { Wordmark } from "./Wordmark";

type Phase = "loading" | "empty" | "sealing" | "ready" | "error";

interface SealedLetter {
  fragment: string;
  link: string;
  payload: LetterPayload;
  linkLength: number;
}

const CARD_STARS = [
  { x: 12, y: 14, s: 2, o: 0.7 },
  { x: 24, y: 8, s: 1.5, o: 0.5 },
  { x: 36, y: 19, s: 2.5, o: 0.65 },
  { x: 48, y: 10, s: 1.5, o: 0.45 },
  { x: 63, y: 22, s: 2, o: 0.6 },
  { x: 18, y: 30, s: 1.5, o: 0.45 },
  { x: 88, y: 13, s: 2, o: 0.55 },
  { x: 92, y: 30, s: 1.5, o: 0.4 },
  { x: 8, y: 44, s: 1.5, o: 0.35 },
  { x: 82, y: 46, s: 2, o: 0.45 },
] as const;

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission can be denied in iframes; fall through to the legacy path.
  }

  try {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.top = "0";
    helper.style.left = "-9999px";
    document.body.appendChild(helper);
    helper.focus();
    helper.select();
    const ok = document.execCommand("copy");
    helper.remove();
    return ok;
  } catch {
    return false;
  }
}

export function SendClient() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("loading");
  const [draft, setDraft] = useState<LetterDraft | null>(null);
  const [sealed, setSealed] = useState<SealedLetter | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const [downloading, setDownloading] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);

  const expiresAt = sealed?.payload.expiresAt;
  const remainingMs = useCountdown(expiresAt);

  // Encrypt once per visit, entirely in this tab.
  useEffect(() => {
    let cancelled = false;

    const saved = loadDraft();
    const cleaned = saved ? cleanDraft(saved) : null;
    if (!cleaned || !cleaned.message) {
      setPhase("empty");
      return;
    }

    setDraft(cleaned);
    setPhase("sealing");

    const now = Date.now();
    const payload: LetterPayload = {
      message: cleaned.message,
      fontKey: cleaned.fontKey,
      themeKey: cleaned.themeKey,
      createdAt: now,
      expiresAt: now + EXPIRY_MS[cleaned.expiryKey],
    };
    if (cleaned.forName) payload.forName = cleaned.forName;
    if (cleaned.fromName) payload.fromName = cleaned.fromName;

    (async () => {
      try {
        const fragment = await encryptLetter(payload);
        if (cancelled) return;
        const link = buildShareUrl(window.location.origin, fragment);
        setSealed({ fragment, link, payload, linkLength: link.length });
        setPhase("ready");
      } catch (caught) {
        if (cancelled) return;
        setError(
          caught instanceof Error
            ? caught.message
            : "The letter could not be sealed in this browser.",
        );
        setPhase("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Turn the finished link into a high-contrast QR image.
  useEffect(() => {
    if (!sealed) return;
    let cancelled = false;
    setQrDataUrl(null);
    setQrError(null);

    QRCode.toDataURL(sealed.link, {
      errorCorrectionLevel: "L",
      margin: 2,
      width: 720,
      color: { dark: "#050912", light: "#fffaf0" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setQrError(
            "This letter is too long to fit in a QR code. The copyable link still works.",
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sealed]);

  const handleCopy = async () => {
    if (!sealed) return;
    const ok = await copyToClipboard(sealed.link);
    setCopied(ok ? "copied" : "failed");
    if (!ok) linkInputRef.current?.select();
    window.setTimeout(() => setCopied("idle"), 2400);
  };

  const handleDownload = async () => {
    if (!sealed || !draft || !qrDataUrl || downloading) return;
    setDownloading(true);
    setCardError(null);
    try {
      await downloadQrCard({
        qrDataUrl,
        themeKey: sealed.payload.themeKey,
        expiryText: `Show length · ${expiryLabel(draft.expiryKey)}`,
      });
    } catch (caught) {
      console.warn("QR card export failed.", caught);
      setCardError("The card could not be drawn in this browser. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  if (phase === "loading" || phase === "sealing") {
    return (
      <div className="flex min-h-[100svh] flex-col">
        <LoadingScreen label="Sealing your letter…" />
        <SiteFooter />
      </div>
    );
  }

  if (phase === "empty" || !draft) {
    return (
      <div className="flex min-h-[100svh] flex-col">
        <EmptyNotice
          title="No letter to seal yet."
          copy="Write a few words first, then come back and we will lock them into a private link and a QR card."
        />
        <SiteFooter />
      </div>
    );
  }

  if (phase === "error" || !sealed) {
    return (
      <div className="flex min-h-[100svh] flex-col">
        <EmptyNotice
          title="The seal didn’t take."
          copy={`${error ?? "Something interrupted the encryption."} Web Crypto needs a modern browser on HTTPS or localhost.`}
          actionLabel="Back to preview"
          href="/preview"
        />
        <SiteFooter />
      </div>
    );
  }

  const theme = getTheme(sealed.payload.themeKey);
  const expiryCode = expiryCodeForMs(
    sealed.payload.expiresAt - sealed.payload.createdAt,
  );
  const totalMs = sealed.payload.expiresAt - sealed.payload.createdAt;
  const shownRemaining =
    remainingMs > 0
      ? remainingMs
      : Date.now() < sealed.payload.expiresAt
        ? totalMs
        : 0;
  const ended = shownRemaining <= 0;

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-x-clip">
      <header className="relative z-20 mx-auto flex w-full max-w-[1180px] items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-6">
        <Wordmark />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-400 transition-colors hover:text-pearl"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Edit letter
        </Link>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1180px] flex-1 px-5 pb-16 sm:px-8">
        <div className="grid gap-12 py-6 lg:grid-cols-12 lg:gap-12 lg:py-10">
          {/* Left: link, countdown, privacy */}
          <div className="lg:col-span-7">
            <p className="eyebrow flex items-center gap-2.5">
              <span className="h-px w-6 bg-gold/60" />
              Sealed in your browser
            </p>

            <h1 className="mt-4 font-editorial text-[2.9rem] font-medium leading-[0.98] tracking-[-0.025em] text-pearl sm:text-[3.7rem]">
              Your night is ready{" "}
              <span className="italic text-gold">to send.</span>
            </h1>

            <p className="mt-4 max-w-xl text-[14px] font-light leading-[1.78] text-slate-300/80">
              The letter is encrypted and packed into the part of the link after
              the <span className="font-mono text-[12px] text-gold/85">#</span>.
              Copy it, or let them scan the card. The key travels with the link,
              never through a server.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/[0.08] px-3.5 py-2 font-mono text-[9.5px] uppercase tracking-[0.15em] text-gold">
                <ClockIcon className="h-3.5 w-3.5" />
                {ended ? (
                  "Show ended"
                ) : (
                  <>
                    Expires in{" "}
                    <span className="tabular-nums tracking-[0.08em] text-pearl">
                      {formatCountdown(shownRemaining)}
                    </span>
                  </>
                )}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 font-mono text-[9.5px] uppercase tracking-[0.15em] text-slate-300">
                <SparkIcon className="h-3.5 w-3.5 text-gold/80" />
                {expiryCode} show
              </span>
              <span
                className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 font-mono text-[9.5px] uppercase tracking-[0.15em]"
                style={{ color: theme.accentHex }}
              >
                {theme.name}
              </span>
            </div>

            <div className="panel mt-7 rounded-[26px] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="share-link"
                  className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-slate-400"
                >
                  Your private link
                </label>
                <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-slate-500">
                  {sealed.linkLength.toLocaleString("en-US")} characters
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#03060e]/75 px-4 py-2.5 transition-colors focus-within:border-gold/45">
                  <LockIcon className="h-4 w-4 shrink-0 text-gold/65" />
                  <input
                    ref={linkInputRef}
                    id="share-link"
                    type="text"
                    readOnly
                    value={sealed.link}
                    onFocus={(event) => event.currentTarget.select()}
                    aria-label="Private share link"
                    spellCheck={false}
                    className="w-full min-w-0 truncate bg-transparent py-1 font-mono text-[11px] text-slate-300 outline-none selection:bg-gold/25 sm:text-[11.5px]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className={`btn h-[46px] shrink-0 px-5 text-[13px] ${
                    copied === "copied"
                      ? "border border-emerald-300/30 bg-emerald-300/10 text-emerald-100"
                      : "btn-primary"
                  }`}
                >
                  {copied === "copied" ? (
                    <>
                      <CheckIcon className="h-4 w-4" />
                      Copied
                    </>
                  ) : (
                    <>
                      <CopyIcon className="h-4 w-4" />
                      {copied === "failed" ? "Select & Press Ctrl+C" : "Copy Link"}
                    </>
                  )}
                </button>
              </div>

              {copied === "failed" ? (
                <p className="mt-3 text-[11.5px] leading-relaxed text-amber/90" role="status">
                  Your browser blocked clipboard access. The link is selected now
                  — press Ctrl / Cmd + C to copy it.
                </p>
              ) : (
                <p className="mt-3 text-[11.5px] leading-relaxed text-slate-500">
                  Tap the link to select it. Everything after the{" "}
                  <span className="font-mono text-[10.5px] text-slate-400">#</span>{" "}
                  stays on your side of the connection.
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-4">
                <a
                  href={sealed.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost h-10 px-4 text-[12.5px] font-medium"
                >
                  Open the show
                  <ExternalIcon className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => router.push("/preview")}
                  className="btn btn-quiet h-10 px-2 text-[12.5px] font-medium"
                >
                  Back to preview
                </button>
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
                  AES-256-GCM · random IV
                </span>
              </div>
            </div>

            <div className="mt-5 rounded-[24px] border border-white/[0.07] bg-[#040812]/55 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold/80" />
                <div>
                  <h2 className="text-[13px] font-semibold text-pearl/90">
                    Zero server storage.
                  </h2>
                  <p className="mt-1.5 text-[12px] font-light leading-[1.75] text-slate-400">
                    No API route, database, or analytics event receives the
                    letter or its key. If this tab closes before you send the
                    link, the draft is gone.
                  </p>
                </div>
              </div>

              <ul className="mt-4 grid gap-2.5 border-t border-white/[0.06] pt-4 text-[12px] font-light leading-relaxed text-slate-400 sm:grid-cols-2">
                <li className="flex gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-gold/70"
                  />
                  Keep the link private. Anyone who has it can open the show
                  until the timer ends.
                </li>
                <li className="flex gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-gold/70"
                  />
                  The QR card shows no plaintext — only the code, the palette,
                  and the show length.
                </li>
              </ul>
            </div>
          </div>

          {/* Right: QR card preview + download */}
          <div className="lg:col-span-5">
            <div className="mx-auto w-full max-w-[400px] lg:sticky lg:top-10">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute -inset-8 -z-10 rounded-full opacity-25 blur-3xl"
                  style={{ background: theme.gradient }}
                />

                <div className="relative overflow-hidden rounded-[34px] border border-white/10 bg-[#040812] p-6 shadow-[0_36px_90px_rgba(0,0,0,0.55)] sm:p-7">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[radial-gradient(85%_50%_at_72%_0%,rgba(255,255,255,0.12),transparent_60%),linear-gradient(180deg,#071226_0%,#040812_58%,#02040a_100%)]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute -right-14 -top-16 h-60 w-60 rounded-full opacity-40 blur-2xl"
                    style={{
                      background: `radial-gradient(circle, ${theme.glow}, transparent 66%)`,
                    }}
                  />

                  {/* Decorative burst, echoing the PNG card */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 200 200"
                    className="absolute -right-8 -top-10 h-56 w-56 opacity-60"
                    fill="none"
                  >
                    <g stroke={theme.accentHex} strokeLinecap="round">
                      {Array.from({ length: 18 }, (_, index) => {
                        const angle = (index / 18) * Math.PI * 2;
                        const inner = 14 + (index % 3) * 4;
                        const outer = 70 + ((index * 17) % 24);
                        return (
                          <line
                            key={index}
                            x1={100 + Math.cos(angle) * inner}
                            y1={100 + Math.sin(angle) * inner}
                            x2={100 + Math.cos(angle) * outer}
                            y2={100 + Math.sin(angle) * outer}
                            strokeWidth={index % 4 === 0 ? 2 : 1.1}
                            opacity={0.25 + (index % 5) * 0.12}
                          />
                        );
                      })}
                      <circle cx="100" cy="100" r="14" fill={theme.accentHex} opacity=".2" />
                    </g>
                  </svg>

                  {CARD_STARS.map((star) => (
                    <span
                      key={`${star.x}-${star.y}`}
                      aria-hidden="true"
                      className="absolute rounded-full bg-[#d6e2ff]"
                      style={{
                        left: `${star.x}%`,
                        top: `${star.y}%`,
                        width: `${star.s}px`,
                        height: `${star.s}px`,
                        opacity: star.o,
                      }}
                    />
                  ))}

                  <div className="relative text-center">
                    <p
                      className="font-mono text-[9px] font-medium uppercase tracking-[0.28em]"
                      style={{ color: theme.accentHex }}
                    >
                      You&apos;re invited
                    </p>

                    <h2 className="mt-3 font-editorial text-[2.2rem] font-medium leading-[1.0] tracking-[-0.015em] text-pearl">
                      A private
                      <br />
                      <span className="italic" style={{ color: theme.accentHex }}>
                        fireworks show
                      </span>
                    </h2>

                    <p className="mx-auto mt-3 max-w-[270px] text-[11.5px] font-light leading-relaxed text-slate-400">
                      Scan to open your letter. It will not wait forever.
                    </p>

                    <div className="mx-auto mt-5 w-full max-w-[292px]">
                      {qrError ? (
                        <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-[22px] border border-amber/20 bg-amber/[0.05] px-6 text-center">
                          <SparkIcon className="h-7 w-7 text-amber/80" />
                          <p className="text-[12px] leading-relaxed text-amber/90">
                            {qrError}
                          </p>
                        </div>
                      ) : qrDataUrl ? (
                        <div className="rounded-[22px] bg-[#fffaf0] p-3.5 shadow-[0_18px_44px_rgba(0,0,0,0.4)]">
                          <Image
                            src={qrDataUrl}
                            alt="QR code that opens this private fireworks letter"
                            width={720}
                            height={720}
                            unoptimized
                            priority
                            className="h-auto w-full rounded-[10px]"
                          />
                        </div>
                      ) : (
                        <div className="flex aspect-square w-full items-center justify-center rounded-[22px] bg-[#fffaf0]/90">
                          <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-slate-500">
                            Drawing QR…
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4 font-mono text-[8.5px] uppercase tracking-[0.14em] text-slate-500">
                      <span>
                        {expiryCode} show · {theme.name}
                      </span>
                      <span>© Ronisiful</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                disabled={!qrDataUrl || downloading}
                className="btn btn-primary mt-6 min-h-[52px] w-full px-6 py-3.5 text-[13.5px]"
              >
                <DownloadIcon className="h-4 w-4" />
                {downloading ? "Drawing your card…" : "Download QR Card (PNG)"}
              </button>

              <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500">
                1080 × 1350 · dark fireworks card · no message or names on the
                card
              </p>

              {!qrDataUrl && !qrError ? (
                <p className="mt-2 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-slate-600">
                  Preparing the QR code…
                </p>
              ) : null}

              {cardError ? (
                <p className="mt-2 text-center text-[11.5px] leading-relaxed text-amber/90" role="status">
                  {cardError}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
