import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * A key or token input. Keys are never kept in the browser: until the
 * server-side key store exists the field is shown read-only as "Not set".
 */
export function SecretField({
  id,
  label,
  hint,
  isSet = false,
  disabled = true,
}: {
  id: string;
  label: string;
  hint?: string;
  isSet?: boolean;
  disabled?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Label htmlFor={id}>{label}</Label>
        <span className="rounded-full border px-1.5 py-px text-[10px] font-medium text-muted-foreground">
          {isSet ? "Saved" : "Not set"}
        </span>
      </div>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          placeholder="Paste the key"
          autoComplete="off"
          disabled={disabled}
          className="pr-9 font-mono"
        />
        <button
          type="button"
          className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50"
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
          aria-label={visible ? "Hide key" : "Show key"}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
