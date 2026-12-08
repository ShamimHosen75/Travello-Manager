import { createFileRoute } from "@tanstack/react-router";
import { Laptop, Moon, Sun } from "lucide-react";
import { SettingsLayout } from "@/components/settings/settings-layout";
import { ChoiceCard } from "@/components/settings/choice-card";
import { useTheme, type ThemePreference } from "@/components/theme-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppearance } from "@/hooks/use-appearance";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings/appearance")({
  head: () => pageHead("Appearance", "How the dashboard looks for you on this browser."),
  component: AppearancePage,
});

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun; hint: string }[] = [
  { value: "light", label: "Light", icon: Sun, hint: "Bright surfaces for daytime." },
  { value: "dark", label: "Dark", icon: Moon, hint: "Navy surfaces, easier at night." },
  { value: "system", label: "System", icon: Laptop, hint: "Follows your device setting." },
];

function AppearancePage() {
  const { theme, setTheme } = useTheme();
  const { appearance, update } = useAppearance();

  return (
    <SettingsLayout
      title="Appearance"
      description="How the dashboard looks for you. Saved on this browser only, so each person and device can choose their own. Changes apply straight away."
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Theme</CardTitle>
          <CardDescription>Uses the Travello brand colours in both modes.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <ChoiceCard
              key={t.value}
              selected={theme === t.value}
              onSelect={() => setTheme(t.value)}
              title={t.label}
              description={t.hint}
              preview={<ThemePreview value={t.value} />}
            />
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sidebar</CardTitle>
          <CardDescription>You can also switch with the menu button or Ctrl + B.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Sidebar">
          <ChoiceCard
            selected={appearance.sidebar === "full"}
            onSelect={() => update({ sidebar: "full" })}
            title="Full"
            description="Icons and names. Best on most screens."
            preview={<SidebarPreview full />}
          />
          <ChoiceCard
            selected={appearance.sidebar === "icons"}
            onSelect={() => update({ sidebar: "icons" })}
            title="Icons only"
            description="A narrow sidebar that leaves more room for tables. Names show on hover."
            preview={<SidebarPreview />}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Text size</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Text size">
          <ChoiceCard
            selected={appearance.textSize === "standard"}
            onSelect={() => update({ textSize: "standard" })}
            title="Standard"
            description="The usual size."
            preview={<TextPreview />}
          />
          <ChoiceCard
            selected={appearance.textSize === "large"}
            onSelect={() => update({ textSize: "large" })}
            title="Larger"
            description="Everything in the dashboard a little bigger, easier to read."
            preview={<TextPreview large />}
          />
        </CardContent>
      </Card>
    </SettingsLayout>
  );
}

function ThemePreview({ value }: { value: ThemePreference }) {
  const half = (dark: boolean) => (
    <div
      className={cn(
        "flex h-full flex-1 gap-1.5 p-2",
        dark ? "bg-[oklch(0.16_0.035_265)]" : "bg-white",
      )}
    >
      <div
        className={cn(
          "w-6 rounded",
          dark ? "bg-[oklch(0.25_0.045_265)]" : "bg-[oklch(0.95_0.02_260)]",
        )}
      />
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="h-2 w-3/4 rounded bg-primary" />
        <div className={cn("h-2 w-1/2 rounded", dark ? "bg-white/20" : "bg-black/10")} />
        <div className={cn("h-2 w-2/3 rounded", dark ? "bg-white/20" : "bg-black/10")} />
      </div>
    </div>
  );
  if (value === "system")
    return (
      <div className="flex h-full">
        {half(false)}
        {half(true)}
      </div>
    );
  return <div className="flex h-full">{half(value === "dark")}</div>;
}

function SidebarPreview({ full }: { full?: boolean }) {
  return (
    <div className="flex h-full">
      <div
        className={cn(
          "flex flex-col gap-1.5 border-r bg-card p-2",
          full ? "w-2/5" : "w-6 items-center",
        )}
      >
        {[0, 1, 2, 3].map((i) =>
          full ? (
            <div
              key={i}
              className={cn("h-2 rounded", i === 2 ? "bg-primary" : "bg-muted-foreground/25")}
            />
          ) : (
            <div
              key={i}
              className={cn(
                "size-2 rounded-full",
                i === 2 ? "bg-primary" : "bg-muted-foreground/25",
              )}
            />
          ),
        )}
      </div>
      <div className="flex-1" />
    </div>
  );
}

function TextPreview({ large }: { large?: boolean }) {
  return (
    <div className={cn("p-3", large ? "text-lg" : "text-sm")}>Ticket TKT-0245 · BDT 48,500</div>
  );
}
