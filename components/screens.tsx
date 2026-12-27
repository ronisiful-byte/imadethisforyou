import Link from "next/link";

import { ArrowRightIcon, SparkIcon } from "./Icons";

const STARS = [
  { x: 8, y: 16, s: 2, o: 0.55 },
  { x: 17, y: 31, s: 1.5, o: 0.4 },
  { x: 26, y: 12, s: 2.5, o: 0.65 },
  { x: 34, y: 24, s: 1.5, o: 0.35 },
  { x: 43, y: 9, s: 2, o: 0.5 },
  { x: 52, y: 19, s: 2.5, o: 0.7 },
  { x: 61, y: 29, s: 1.5, o: 0.4 },
  { x: 68, y: 13, s: 2, o: 0.55 },
  { x: 76, y: 23, s: 1.5, o: 0.4 },
  { x: 84, y: 10, s: 2.5, o: 0.6 },
  { x: 91, y: 27, s: 2, o: 0.45 },
  { x: 12, y: 44, s: 1.5, o: 0.3 },
  { x: 88, y: 42, s: 1.5, o: 0.3 },
  { x: 48, y: 37, s: 1.5, o: 0.25 },
] as const;

/** Static, calm night sky used behind loading and closed screens. */
export function QuietNight() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_0%,rgba(24,42,82,0.55),transparent_65%),radial-gradient(55%_40%_at_85%_35%,rgba(246,201,135,0.06),transparent_70%),linear-gradient(180deg,#02040a_0%,#040915_52%,#02040a_100%)]" />
      {STARS.map((star) => (
        <span
          key={`${star.x}-${star.y}`}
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
      <div className="absolute inset-x-0 bottom-0 h-56">
        <div
          className="absolute inset-0 bg-[#050b18]"
          style={{
            clipPath:
              "polygon(0 66%, 9% 52%, 18% 63%, 29% 40%, 41% 62%, 53% 48%, 65% 64%, 78% 43%, 90% 58%, 100% 50%, 100% 100%, 0 100%)",
          }}
        />
        <div
          className="absolute inset-0 bg-[#02050b]"
          style={{
            clipPath:
              "polygon(0 82%, 12% 72%, 24% 84%, 38% 68%, 52% 82%, 66% 70%, 80% 83%, 91% 72%, 100% 80%, 100% 100%, 0 100%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#02040a] via-[#02040a]/80 to-transparent" />
      </div>
    </div>
  );
}

interface LoadingScreenProps {
  label?: string;
}

export function LoadingScreen({ label = "Opening your letter…" }: LoadingScreenProps) {
  return (
    <div className="relative flex min-h-[100svh] flex-1 items-center justify-center overflow-hidden px-6 text-center">
      <QuietNight />
      <div className="relative z-10 flex flex-col items-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/20 bg-[#040812]/70">
          <SparkIcon className="h-7 w-7 animate-pulse-soft text-gold" />
        </div>
        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.3em] text-slate-400">
          {label}
        </p>
      </div>
    </div>
  );
}

interface ClosedScreenProps {
  reason: "expired" | "invalid";
}

/**
 * Shown for expired, malformed, or tampered links. It deliberately receives
 * no payload, so there is nothing it could leak.
 */
export function ClosedScreen({ reason }: ClosedScreenProps) {
  const copy =
    reason === "expired"
      ? "The last spark has faded. This letter kept its promise and let go. No copy of it was ever kept here."
      : "The last spark has faded. This link is missing its key, or it was changed on the way here, so nothing can be opened.";

  return (
    <div className="relative flex min-h-[100svh] flex-1 flex-col items-center justify-center overflow-hidden px-5 py-24 text-center sm:px-8">
      <QuietNight />

      <div className="relative z-10 flex max-w-2xl flex-col items-center">
        <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-[#040812]/70 shadow-[0_0_50px_rgba(155,200,255,0.08)]">
          <SparkIcon className="h-7 w-7 text-slate-400/80" />
        </div>

        <p className="eyebrow">The show has ended</p>

        <h1 className="mt-5 font-editorial text-[2.4rem] font-medium leading-[1.04] tracking-[-0.02em] text-pearl sm:text-6xl">
          you&apos;re late,
          <span className="mt-1 block italic text-slate-400">
            the fireworks show is over
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-md text-[15px] font-light leading-relaxed text-slate-400">
          {copy}
        </p>

        <Link href="/" className="btn btn-ghost mt-9 px-6 py-3 text-sm">
          Create a new show
          <ArrowRightIcon className="h-4 w-4" />
        </Link>

        <p className="mt-7 font-mono text-[9.5px] uppercase tracking-[0.24em] text-slate-600">
          Nothing is stored here. Nothing was shown.
        </p>
      </div>
    </div>
  );
}

interface EmptyNoticeProps {
  title: string;
  copy: string;
  actionLabel?: string;
  href?: string;
}

/** Used by direct visits to /preview or /send without a draft in this tab. */
export function EmptyNotice({
  title,
  copy,
  actionLabel = "Start writing",
  href = "/",
}: EmptyNoticeProps) {
  return (
    <div className="relative flex min-h-[100svh] flex-1 flex-col items-center justify-center overflow-hidden px-5 py-24 text-center sm:px-8">
      <QuietNight />
      <div className="relative z-10 flex max-w-xl flex-col items-center">
        <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-full border border-gold/20 bg-[#040812]/70">
          <SparkIcon className="h-6 w-6 text-gold" />
        </div>
        <p className="eyebrow">A quiet shore</p>
        <h1 className="mt-4 font-editorial text-4xl font-medium leading-tight tracking-[-0.02em] text-pearl sm:text-5xl">
          {title}
        </h1>
        <p className="mx-auto mt-5 max-w-md text-[15px] font-light leading-relaxed text-slate-400">
          {copy}
        </p>
        <Link href={href} className="btn btn-primary mt-8 px-6 py-3 text-sm">
          {actionLabel}
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
