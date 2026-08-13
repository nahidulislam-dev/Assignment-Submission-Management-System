const ACCENT_CLASS = {
  ink: "text-ink",
  brass: "text-brass-dark",
  good: "text-good",
  warn: "text-warn",
} as const;

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  accent?: keyof typeof ACCENT_CLASS;
}

/** A single ledger-styled figure: an uppercase label, a large number, and an optional footnote. */
export function StatCard({ label, value, hint, accent = "ink" }: StatCardProps) {
  return (
    <div className="border border-paper-line bg-white/40 p-5">
      <p className="font-data text-[0.65rem] uppercase tracking-[0.25em] text-ink-soft">
        {label}
      </p>
      <p className={`mt-2 font-display text-3xl font-semibold ${ACCENT_CLASS[accent]}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}
