import { Lock } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function NoAccess({ what = "these figures" }: { what?: string }) {
  return (
    <Card>
      <CardHeader className="items-center py-10 text-center">
        <Lock className="mb-2 size-6 text-muted-foreground" />
        <CardTitle className="text-base">Your role can&apos;t see {what}</CardTitle>
        <CardDescription>Ask an owner or admin to give your role access.</CardDescription>
      </CardHeader>
    </Card>
  );
}
