import { useCallback, useEffect, useState } from "react";

/**
 * Per-browser dashboard preferences (Settings › Appearance). They live in
 * localStorage, like the theme, so each person and device can choose their own.
 */
export type SidebarMode = "full" | "icons";
export type TextSize = "standard" | "large";

export type Appearance = {
  sidebar: SidebarMode;
  textSize: TextSize;
};

const STORAGE_KEY = "travello-appearance";
const CHANGE_EVENT = "travello-appearance-change";

export const DEFAULT_APPEARANCE: Appearance = { sidebar: "full", textSize: "standard" };

export function readAppearance(): Appearance {
  if (typeof window === "undefined") return DEFAULT_APPEARANCE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<Appearance>;
    return {
      sidebar: parsed.sidebar === "icons" ? "icons" : "full",
      textSize: parsed.textSize === "large" ? "large" : "standard",
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function applyTextSize(size: TextSize) {
  if (typeof document === "undefined") return;
  // Tailwind sizes are in rem, so the root font size scales the whole dashboard.
  document.documentElement.style.fontSize = size === "large" ? "112.5%" : "";
}

export function writeAppearance(next: Appearance) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  applyTextSize(next.textSize);
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function useAppearance() {
  const [appearance, setAppearance] = useState<Appearance>(readAppearance);

  useEffect(() => {
    applyTextSize(appearance.textSize);
  }, [appearance.textSize]);

  useEffect(() => {
    const sync = () => setAppearance(readAppearance());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((patch: Partial<Appearance>) => {
    const next = { ...readAppearance(), ...patch };
    writeAppearance(next);
    setAppearance(next);
  }, []);

  return { appearance, update };
}
