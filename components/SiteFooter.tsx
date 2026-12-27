interface SiteFooterProps {
  className?: string;
}

export function SiteFooter({ className = "" }: SiteFooterProps) {
  return (
    <footer className={`relative z-10 border-t border-white/[0.07] ${className}`}>
      <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-4 px-5 py-6 sm:px-8">
        <span className="font-mono text-[11px] tracking-[0.06em] text-slate-500">
          © Ronisiful
        </span>
        <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-slate-600 sm:inline">
          private by design · it fades on its own
        </span>
      </div>
    </footer>
  );
}
