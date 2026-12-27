"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import { SceneAudio } from "@/lib/audio";
import { getFont } from "@/lib/fonts";
import { formatCountdown } from "@/lib/format";
import type { ExpiryKey, FontKey, ThemeKey } from "@/lib/types";

import { FireworksCanvas } from "./FireworksCanvas";
import {
  ClockIcon,
  EyeIcon,
  SparkIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from "./Icons";
import { Wordmark } from "./Wordmark";

interface ExperienceProps {
  mode: "preview" | "receiver";
  message: string;
  forName?: string;
  fromName?: string;
  fontKey: FontKey;
  themeKey: ThemeKey;
  expiryCode?: ExpiryKey;
  remainingMs?: number;
  restartToken?: number;
}

// Beat before the letter starts, so the first fireworks burst lands first.
const INTRO_DELAY = 1100;
// Base time per character. Slower than before (about 2x) for an unhurried feel.
const CHAR_DELAY = 52;
const MIN_REVEAL = 2600;
const MAX_REVEAL = 11000;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Extra pause (in character units) after punctuation before the next letter. */
function pauseAfter(char: string): number {
  if (char === "," || char === ";" || char === ":") return 1.3;
  if (char === "." || char === "!" || char === "?" || char === "…") return 2.2;
  if (char === "—" || char === "–") return 1.6;
  if (char === "\n") return 2.0;
  return 0;
}

interface RevealSchedule {
  /** Cumulative weight at the end of each character. */
  ends: number[];
  total: number;
}

/** Weighted timeline: punctuation adds a natural pause before the next letter. */
function buildRevealSchedule(message: string): RevealSchedule {
  const ends: number[] = new Array(message.length);
  let total = 0;
  for (let i = 0; i < message.length; i += 1) {
    const pause = i > 0 ? pauseAfter(message[i - 1]) : 0;
    total += 1 + pause;
    ends[i] = total;
  }
  return { ends, total: Math.max(1, total) };
}

/**
 * The receiver experience, shared with the sender preview so both play the
 * exact same show: fireworks, the letter floating over the lower water band,
 * caption, countdown (receiver only), and an optional quiet sound toggle.
 */
export function Experience({
  mode,
  message,
  forName,
  fromName,
  fontKey,
  themeKey,
  expiryCode = "1h",
  remainingMs = 0,
  restartToken = 0,
}: ExperienceProps) {
  const font = getFont(fontKey);
  const recipient = forName?.trim() ?? "";
  const sender = fromName?.trim() ?? "";

  const [elapsed, setElapsed] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const audioRef = useRef<SceneAudio | null>(null);

  const schedule = useMemo(() => buildRevealSchedule(message), [message]);

  const revealDuration = useMemo(
    () =>
      clamp(
        Math.round(schedule.total * CHAR_DELAY),
        MIN_REVEAL,
        MAX_REVEAL,
      ),
    [schedule],
  );

  // Drive the typewriter reveal from a single clock so a replay restarts it.
  useEffect(() => {
    setElapsed(0);
    let frame = 0;
    let start: number | null = null;
    let lastPaint = 0;
    const total = INTRO_DELAY + revealDuration;

    const tick = (now: number) => {
      if (start === null) start = now;
      const value = now - start;
      if (value - lastPaint >= 32 || value >= total) {
        lastPaint = value;
        setElapsed(value);
      }
      if (value < total + 80) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [message, restartToken, revealDuration]);

  useEffect(() => {
    return () => {
      audioRef.current?.disable();
      audioRef.current = null;
    };
  }, []);

  const handleSoundToggle = async () => {
    if (soundOn) {
      audioRef.current?.disable();
      audioRef.current = null;
      setSoundOn(false);
      return;
    }
    const audio = new SceneAudio();
    const enabled = await audio.enable();
    if (enabled) {
      audioRef.current = audio;
      setSoundOn(true);
    }
  };

  const progress = clamp((elapsed - INTRO_DELAY) / revealDuration, 0, 1);
  const weightPos = progress * schedule.total;
  let letterCount = 0;
  while (
    letterCount < message.length &&
    schedule.ends[letterCount] <= weightPos
  ) {
    letterCount += 1;
  }
  const namesVisible = elapsed > 380;
  const typing = letterCount > 0 && letterCount < message.length;
  const signoffVisible = progress > 0.82 || message.length <= 24;

  const bandSize =
    message.length > 1100
      ? "clamp(1.05rem, 1.12vw, 1.14rem)"
      : message.length > 550
        ? "clamp(1.08rem, 1.32vw, 1.28rem)"
        : "clamp(1.2rem, 1.5vw, 1.46rem)";
  const bandStyle = { "--letter-size": bandSize } as CSSProperties;

  const statusChip =
    mode === "receiver" ? (
      <>
        <ClockIcon className="h-3.5 w-3.5 text-gold/80" />
        <span>
          Expires in{" "}
          <span className="tabular-nums tracking-[0.08em] text-pearl">
            {formatCountdown(remainingMs)}
          </span>
        </span>
      </>
    ) : (
      <>
        <EyeIcon className="h-3.5 w-3.5 text-gold/80" />
        <span>{expiryCode} show</span>
      </>
    );

  return (
    <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#02040a]">
      {/* Live night-lake scene */}
      <div className="absolute inset-0 z-0">
        <FireworksCanvas themeKey={themeKey} restartToken={restartToken} />
      </div>

      {/* Light readability veil: darkens the header and the very bottom edge
          only, so the lake reflections stay visible behind the letter. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(to_bottom,rgba(2,4,10,0.46)_0%,rgba(2,4,10,0)_15%,rgba(2,4,10,0)_52%,rgba(2,4,10,0.16)_68%,rgba(2,4,10,0.52)_88%,rgba(2,4,10,0.78)_100%)]"
      />

      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-4 sm:px-7 sm:py-5">
        <div>
          <Link
            href="/"
            aria-label="imadethisforyou — home"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#040812]/45 text-gold backdrop-blur-md transition-colors hover:border-gold/40 min-[430px]:hidden"
          >
            <SparkIcon className="h-[18px] w-[18px]" />
          </Link>
          <Wordmark compact className="hidden min-[430px]:inline-flex" />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSoundToggle}
            aria-pressed={soundOn}
            aria-label={soundOn ? "Turn ambient sound off" : "Turn ambient sound on"}
            title={soundOn ? "Sound on — click to quiet the night" : "Add a quiet chime and ambient sound"}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300 ${
              soundOn
                ? "border-gold/50 bg-gold/15 text-gold"
                : "border-white/10 bg-[#040812]/45 text-pearl/75 hover:border-white/25 hover:text-pearl"
            }`}
          >
            {soundOn ? (
              <VolumeOnIcon className="h-4 w-4" />
            ) : (
              <VolumeOffIcon className="h-4 w-4" />
            )}
          </button>

          <span
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-[#040812]/45 px-2.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-pearl/80 backdrop-blur-md sm:px-3.5 sm:text-[10px] sm:tracking-[0.18em]"
            aria-live={mode === "receiver" ? "off" : undefined}
          >
            {statusChip}
          </span>
        </div>
      </header>

      {/* Open sky and upper lake above the letter band. The spacer grows to
          push the letter into the lower-middle lake, below the mountain ridge. */}
      <div
        aria-hidden="true"
        className="min-h-[46svh] flex-1 sm:min-h-[52svh]"
      />

      <main className="relative z-10 mb-[5svh] flex w-full flex-col items-center px-4 sm:mb-[6svh] sm:px-6">
        <div className="w-full max-w-[47rem]">
          {/* Pure floating letter: no card, no box, no blur. The subtle
              text-shadow keeps it readable over the lake reflections. */}
          <div
            key={restartToken}
            className="relative px-1 py-2 text-center sm:px-4"
          >
            {recipient ? (
              <p
                className={`mb-3.5 font-mono text-[10px] uppercase tracking-[0.26em] text-gold/90 transition-opacity duration-700 [text-shadow:0_1px_10px_rgba(0,0,0,0.75)] sm:text-[11px] ${
                  namesVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                For{" "}
                <span className="ml-1.5 font-editorial text-[1.55em] normal-case italic leading-none tracking-normal text-pearl">
                  {recipient}
                </span>
              </p>
            ) : null}

            <div
              className={`letter ${font.className} relative whitespace-pre-wrap text-pearl [text-shadow:0_1px_2px_rgba(0,0,0,0.55),0_2px_14px_rgba(0,0,0,0.38)]`}
              style={bandStyle}
            >
              <span className="sr-only">{message}</span>
              <span aria-hidden="true">{message.slice(0, letterCount)}</span>
              {typing ? (
                <span className="letter-caret" aria-hidden="true" />
              ) : null}
            </div>

            {sender ? (
              <div
                className={`letter ${font.className} relative mt-5 text-right transition-all duration-700 ease-out ${
                  signoffVisible
                    ? "translate-y-0 opacity-100"
                    : "translate-y-1 opacity-0"
                }`}
                style={bandStyle}
              >
                <p
                  className="text-gold/90"
                  style={{ fontSize: "0.8em", lineHeight: 1.4 }}
                >
                  — {sender}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <p className="pb-0.5 pt-4 font-editorial text-[15px] italic tracking-[0.05em] text-slate-400/80 [text-shadow:0_1px_10px_rgba(0,0,0,0.7)] sm:pt-5 sm:text-[17px]">
          one night by the water
        </p>
      </main>
    </section>
  );
}
