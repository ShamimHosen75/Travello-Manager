import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A large radio option with a small preview, used on Appearance. */
export function ChoiceCard({
  selected,
  onSelect,
  title,
  description,
  preview,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  description: string;
  preview: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-3 text-left transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        selected && "border-primary ring-2 ring-primary/30",
      )}
    >
      <div className="h-24 overflow-hidden rounded-lg border bg-muted/50">{preview}</div>
      <div className="flex items-start gap-2">
        <span
          className={cn(
            "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
            selected ? "border-primary" : "border-input",
          )}
        >
          {selected && <span className="size-2 rounded-full bg-primary" />}
        </span>
        <span>
          <span className="block text-sm font-medium">{title}</span>
          <span className="block text-xs text-muted-foreground">{description}</span>
        </span>
      </div>
    </button>
  );
}
