import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { ConnectionMode } from "@/lib/connection-mode";

export type { ConnectionMode };

/** "1. Mode, 2. Check connection" card shown beside each integration form. */
export function ConnectionPanel({
  mode,
  onModeChange,
  testModeNote,
  checkNote,
  canCheck = false,
  disabled,
}: {
  mode: ConnectionMode;
  onModeChange: (mode: ConnectionMode) => void;
  testModeNote: string;
  checkNote: string;
  canCheck?: boolean;
  disabled?: boolean | undefined;
}) {
  return (
    <Card className="self-start">
      <CardHeader>
        <CardTitle className="text-base">Connection</CardTitle>
        <CardDescription>Check it, try it in test mode, then go live.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="space-y-2">
          <p className="font-medium">1. Mode</p>
          <ToggleGroup
            type="single"
            variant="outline"
            value={mode}
            onValueChange={(v) => v && onModeChange(v as ConnectionMode)}
            disabled={!!disabled}
            className="justify-start"
          >
            <ToggleGroupItem value="test" className="px-3">
              Test mode
            </ToggleGroupItem>
            <ToggleGroupItem value="live" className="px-3" disabled={!canCheck}>
              Live
            </ToggleGroupItem>
          </ToggleGroup>
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Test mode:</span> {testModeNote}
          </p>
        </div>
        <Separator />
        <div className="space-y-2">
          <p className="font-medium">2. Check connection</p>
          <p className="text-muted-foreground">{checkNote}</p>
          <Button className="w-full sm:w-auto" disabled={!canCheck}>
            Check connection
          </Button>
          {!canCheck && (
            <p className="flex gap-1.5 text-xs text-muted-foreground">
              <ShieldAlert className="mt-px size-3.5 shrink-0" />
              Needs the server-side key store, which is not built yet. Live stays off until the
              check can run.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
