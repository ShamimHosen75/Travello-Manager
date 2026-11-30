import { useEffect } from "react";
import type Lenis from "lenis";
import { prefersReducedMotion } from "./motion";

const HEADER_OFFSET = -72;
let lenis: Lenis | null = null;

/**
 * Smooth wheel scrolling (Lenis) while the landing page is mounted.
 * Skipped for users who prefer reduced motion. Lenis is loaded lazily so it
 * never touches the app bundle or the server render.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let frame = 0;
    let cancelled = false;

    void import("lenis").then(({ default: LenisCtor }) => {
      if (cancelled) return;
      lenis = new LenisCtor({ duration: 1.15, smoothWheel: true });
      const raf = (time: number) => {
        lenis?.raf(time);
        frame = requestAnimationFrame(raf);
      };
      frame = requestAnimationFrame(raf);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      lenis?.destroy();
      lenis = null;
    };
  }, []);
}

/** Scroll to an in-page anchor like "#pricing", smoothly when allowed. */
export function scrollToHash(hash: string) {
  const target = hash === "#top" ? 0 : document.querySelector<HTMLElement>(hash);
  if (target === null) return;
  if (lenis) {
    lenis.scrollTo(target, { offset: HEADER_OFFSET });
  } else if (typeof target === "number") {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  } else {
    const top = target.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET;
    window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }
  history.replaceState(null, "", hash === "#top" ? window.location.pathname : hash);
}
