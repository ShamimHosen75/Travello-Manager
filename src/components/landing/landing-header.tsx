import { useEffect, useState, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { BrandLogo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { navLinks } from "./content";
import { scrollToHash } from "./smooth-scroll";

/** True once we know the visitor already has a session, so we can offer the dashboard. */
function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);
  return signedIn;
}

export function onAnchorClick(e: MouseEvent<HTMLAnchorElement>, after?: () => void) {
  const href = e.currentTarget.getAttribute("href");
  if (!href?.startsWith("#")) return;
  e.preventDefault();
  after?.();
  scrollToHash(href);
}

export function AuthButtons({
  size = "sm",
  className,
}: {
  size?: "sm" | "lg";
  className?: string;
}) {
  const signedIn = useSignedIn();
  if (signedIn) {
    return (
      <Button asChild size={size} className={className}>
        <Link to="/dashboard">Open dashboard</Link>
      </Button>
    );
  }
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button asChild variant="ghost" size={size}>
        <Link to="/auth">Sign in</Link>
      </Button>
      <Button asChild size={size}>
        <Link to="/auth">Start free trial</Link>
      </Button>
    </div>
  );
}

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow] duration-300",
        scrolled
          ? "border-b bg-background/80 shadow-sm backdrop-blur-md"
          : "border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <a href="#top" onClick={(e) => onAnchorClick(e)} className="flex items-center gap-2">
          <BrandLogo className="size-9" />
          <span className="font-semibold tracking-tight">Travello-Manager</span>
        </a>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={(e) => onAnchorClick(e)}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <div className="hidden lg:block">
            <AuthButtons />
          </div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="text-left">Menu</SheetTitle>
              <nav className="mt-6 flex flex-col gap-1" aria-label="Mobile">
                {navLinks.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={(e) => onAnchorClick(e, () => setOpen(false))}
                    className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent"
                  >
                    {l.label}
                  </a>
                ))}
              </nav>
              <AuthButtons className="mt-6 flex-col items-stretch [&>a]:w-full" />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
