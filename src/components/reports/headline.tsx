/** A small figure card at the top of a report. */
export function Headline({
  label,
  value,
  note,
  negative,
}: {
  label: string;
  value: string;
  note?: string | undefined;
  negative?: boolean | undefined;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      <p
        className={`mt-1 text-xl font-semibold tabular-nums ${negative ? "text-destructive" : ""}`}
      >
        {value}
      </p>
      {note && <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
