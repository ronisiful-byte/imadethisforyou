import Link from "next/link";

import { SparkIcon } from "./Icons";

interface WordmarkProps {
  className?: string;
  compact?: boolean;
  asLink?: boolean;
}

export function Wordmark({
  className = "",
  compact = false,
  asLink = true,
}: WordmarkProps) {
  const content = (
    <>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center text-gold transition-transform duration-700 group-hover:rotate-90">
        <SparkIcon className="h-[21px] w-[21px]" />
      </span>
      <span
        className={`font-editorial font-medium leading-none tracking-[-0.015em] text-pearl ${
          compact ? "text-[1.15rem] sm:text-[1.25rem]" : "text-[1.45rem] sm:text-[1.6rem]"
        }`}
      >
        imade<span className="italic text-gold">this</span>foryou
      </span>
    </>
  );

  const classes = `group inline-flex items-center gap-2 rounded-full ${className}`;

  if (!asLink) {
    return <span className={classes}>{content}</span>;
  }

  return (
    <Link href="/" aria-label="imadethisforyou — home" className={classes}>
      {content}
    </Link>
  );
}
