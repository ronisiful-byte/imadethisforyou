export const CODE_LINES = [
  "def night(t):",
  "    for shell in show:",
  "        age = t - shell.burst",
  "        shell.rise_or_break(age)",
  "    light = gather(show)",
  "    ridge.catch(light)",
  "    lake.mirror(sky, t)",
  "    return expose(sky)",
] as const;

export const TOTAL_CODE_CHARS = CODE_LINES.reduce(
  (total, line) => total + line.length,
  0,
);

interface CodeCardProps {
  typedChars: number;
}

/**
 * The quiet "fireworks.py" card from the reference overlay. It types itself
 * in step with the letter reveal and stays readable at every breakpoint.
 */
export function CodeCard({ typedChars }: CodeCardProps) {
  let remaining = Math.max(0, typedChars);

  return (
    <div className="w-full max-w-[34rem] overflow-hidden rounded-[18px] border border-white/[0.1] bg-[#0b111c]/90 shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:rounded-[20px]">
      <div className="relative flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-[9px] w-[9px] rounded-full bg-[#ff5f56]" />
          <span className="h-[9px] w-[9px] rounded-full bg-[#ffbd2e]" />
          <span className="h-[9px] w-[9px] rounded-full bg-[#27c93f]" />
        </div>
        <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 font-mono text-[10px] tracking-[0.04em] text-slate-400 sm:text-[11.5px]">
          fireworks.py
        </span>
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-600">
          python
        </span>
      </div>

      <div
        aria-hidden="true"
        className="px-3.5 py-3 font-mono text-[9.5px] leading-[1.72] text-[#c4d6f0] sm:px-5 sm:py-3.5 sm:text-[12px] sm:leading-[1.78]"
      >
        {CODE_LINES.map((line, index) => {
          const part = remaining > 0 ? line.slice(0, remaining) : "";
          remaining -= line.length;
          return (
            <div key={line} className="flex whitespace-pre">
              <span className="w-4 shrink-0 select-none text-right text-[#4b586c] sm:w-5">
                {index + 1}
              </span>
              <span className="ml-2.5 sm:ml-3.5">{part}</span>
            </div>
          );
        })}
      </div>

      <pre className="sr-only">{CODE_LINES.join("\n")}</pre>
    </div>
  );
}
