import { FlaskConical } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Marks a page or card whose figures come from the sample-data layer
 * (src/lib/mock) because the backend for it does not exist yet.
 */
export function SampleDataBadge({ className }: { className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border border-dashed border-brand-orange/50 bg-brand-orange/10 px-2 py-0.5 text-xs font-medium text-[oklch(0.5_0.16_45)] dark:text-brand-orange",
            className,
          )}
        >
          <FlaskConical className="size-3" aria-hidden="true" />
          Sample data
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">
        Saved in this browser only, so you can try the page. It connects to the database once this
        feature&apos;s backend is built.
      </TooltipContent>
    </Tooltip>
  );
}
