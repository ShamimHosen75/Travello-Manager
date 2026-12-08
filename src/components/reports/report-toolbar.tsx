import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { presetPeriod, type Period } from "@/lib/reports";

const PRESETS = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "this_quarter", label: "This quarter" },
  { value: "this_year", label: "This year" },
  { value: "last_year", label: "Last year" },
] as const;

export function PeriodToolbar({
  period,
  onChange,
  onExport,
}: {
  period: Period;
  onChange: (p: Period) => void;
  onExport?: (() => void) | undefined;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-end">
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Period</Label>
        <Select
          onValueChange={(v) => onChange(presetPeriod(v as (typeof PRESETS)[number]["value"]))}
        >
          <SelectTrigger className="sm:w-40">
            <SelectValue placeholder="Choose…" />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="from" className="text-xs text-muted-foreground">
            From
          </Label>
          <Input
            id="from"
            type="date"
            value={period.from}
            max={period.to}
            onChange={(e) => e.target.value && onChange({ ...period, from: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to" className="text-xs text-muted-foreground">
            To
          </Label>
          <Input
            id="to"
            type="date"
            value={period.to}
            min={period.from}
            onChange={(e) => e.target.value && onChange({ ...period, to: e.target.value })}
          />
        </div>
      </div>
      {onExport && (
        <Button variant="outline" onClick={onExport} className="sm:ml-auto">
          <Download />
          Export CSV
        </Button>
      )}
    </div>
  );
}

export function AsOfToolbar({
  asOf,
  onChange,
  onExport,
}: {
  asOf: string;
  onChange: (d: string) => void;
  onExport?: (() => void) | undefined;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm sm:flex-row sm:items-end">
      <div className="space-y-1">
        <Label htmlFor="as-of" className="text-xs text-muted-foreground">
          As of
        </Label>
        <Input
          id="as-of"
          type="date"
          value={asOf}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="sm:w-44"
        />
      </div>
      {onExport && (
        <Button variant="outline" onClick={onExport} className="sm:ml-auto">
          <Download />
          Export CSV
        </Button>
      )}
    </div>
  );
}
