import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleDollarSign,
  Clock,
  Plane,
  Quote,
  ShieldCheck,
  Sparkles,
  Stamp,
  TrendingUp,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  faqs,
  features,
  formatBDT,
  plans,
  stats,
  steps,
  testimonials,
  type Feature,
} from "./content";
import { BrandLogo } from "@/components/brand";
import { onAnchorClick } from "./landing-header";
import { CountUp, prefersReducedMotion, Reveal } from "./motion";

function SectionHeading({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string;
  title: string;
  body?: string;
}) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {body && <p className="mt-4 text-lg text-pretty text-muted-foreground">{body}</p>}
    </Reveal>
  );
}

/* ------------------------------------------------------------------ Hero */

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="landing-grid absolute inset-0 opacity-60" />
        <div className="motion-safe:animate-landing-blob absolute -top-24 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl dark:bg-primary/15" />
        <div className="motion-safe:animate-landing-blob-slow absolute top-40 -right-24 size-[24rem] rounded-full bg-brand-cyan/20 blur-3xl dark:bg-brand-cyan/10" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2">
        <div className="text-center lg:text-left">
          <Reveal>
            <Badge
              variant="outline"
              className="gap-1.5 rounded-full bg-background/60 px-3 py-1 backdrop-blur"
            >
              <Sparkles className="size-3.5 text-brand-orange" />
              Built for travel agencies in Bangladesh
            </Badge>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Run your whole travel agency from{" "}
              <span className="bg-gradient-to-r from-primary via-brand-cyan to-primary bg-[length:200%_auto] bg-clip-text text-transparent motion-safe:animate-landing-shine">
                one dashboard
              </span>
            </h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="mx-auto mt-6 max-w-xl text-lg text-pretty text-muted-foreground lg:mx-0">
              Tickets, visas, tour packages, invoices, CRM leads and proper double-entry accounts.
              Stop juggling spreadsheets and see exactly where every taka goes.
            </p>
          </Reveal>
          <Reveal delay={240}>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Button asChild size="lg" className="group w-full sm:w-auto">
                <Link to="/auth">
                  Start your free trial
                  <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                <a href="#how-it-works" onClick={(e) => onAnchorClick(e)}>
                  See how it works
                </a>
              </Button>
            </div>
          </Reveal>
          <Reveal delay={320}>
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground lg:justify-start">
              {["14-day free trial", "No card needed", "Priced in BDT"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <BadgeCheck className="size-4 text-emerald-500" />
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal from="scale" delay={200}>
          <DashboardMock />
        </Reveal>
      </div>
    </section>
  );
}

const bars = [42, 58, 50, 72, 64, 86, 78];

/** A static illustration of the product, so the hero needs no screenshot assets. */
function DashboardMock() {
  return (
    <div className="relative mx-auto w-full max-w-xl" aria-hidden>
      <div className="rounded-2xl border bg-card/90 p-4 shadow-2xl shadow-primary/10 backdrop-blur sm:p-5">
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-red-400" />
          <span className="size-2.5 rounded-full bg-amber-400" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
          <span className="ml-3 h-5 flex-1 rounded-md bg-muted" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            { label: "Sales today", value: "৳4,82,500", icon: CircleDollarSign },
            { label: "Tickets", value: "37", icon: Plane },
            { label: "Visa files", value: "12", icon: Stamp },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border bg-background p-3">
              <s.icon className="size-4 text-primary" />
              <p className="mt-2 text-[11px] text-muted-foreground">{s.label}</p>
              <p className="text-sm font-semibold tabular-nums sm:text-base">{s.value}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-xl border bg-background p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium">Monthly profit</p>
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
              <TrendingUp className="size-3.5" /> +18%
            </span>
          </div>
          <div className="mt-4 flex h-28 items-end gap-2">
            {bars.map((h, i) => (
              <div
                key={i}
                className="flex-1 origin-bottom rounded-t-md bg-gradient-to-t from-primary to-brand-cyan motion-safe:animate-landing-bar"
                style={{ height: `${h}%`, animationDelay: `${600 + i * 90}ms` }}
              />
            ))}
          </div>
        </div>
        <div className="mt-3 space-y-2">
          {[
            [
              "DAC → DXB · Emirates",
              "Issued",
              "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
            ],
            [
              "Schengen visa · 2 pax",
              "In review",
              "bg-amber-500/15 text-amber-700 dark:text-amber-400",
            ],
            ["Umrah package · 4 pax", "Paid", "bg-primary/15 text-primary"],
          ].map(([title, status, tone]) => (
            <div
              key={title}
              className="flex items-center justify-between rounded-lg border bg-background px-3 py-2"
            >
              <span className="text-xs">{title}</span>
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", tone)}>
                {status}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute -top-5 -left-3 hidden rounded-xl border bg-card px-3 py-2 shadow-lg motion-safe:animate-landing-float sm:block">
        <p className="flex items-center gap-2 text-xs font-medium">
          <ShieldCheck className="size-4 text-emerald-500" /> Books balanced
        </p>
      </div>
      <div className="absolute -right-3 -bottom-5 hidden rounded-xl border bg-card px-3 py-2 shadow-lg motion-safe:animate-landing-float-delayed sm:block">
        <p className="flex items-center gap-2 text-xs font-medium">
          <Clock className="size-4 text-brand-cyan" /> Month closed in 1 afternoon
        </p>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- About */

export function About() {
  return (
    <section id="about" className="border-y bg-muted/40 py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
        <Reveal from="left">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">About</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Made for the way agencies in Bangladesh actually work
          </h2>
          <p className="mt-5 text-lg text-pretty text-muted-foreground">
            Most agencies run on a mix of airline portals, Excel sheets and WhatsApp groups. Dues
            get missed, visa files go missing and nobody knows the real profit until month end.
          </p>
          <p className="mt-4 text-lg text-pretty text-muted-foreground">
            Travello-Manager brings ticketing, visa processing, packages, CRM and accounting into
            one secure workspace for your agency. Record a sale once, and the invoice, the client
            due, the supplier payable and the ledger entry follow automatically.
          </p>
        </Reveal>

        <div className="grid grid-cols-2 gap-4">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 100} from="scale">
              <div className="h-full rounded-2xl border bg-card p-6 shadow-sm">
                <p className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  <CountUp value={s.value} decimals={s.decimals} suffix={s.suffix} />
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{s.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- Features */

export function Features() {
  return (
    <section id="features" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Features"
          title="Everything your agency needs, nothing it doesn't"
          body="Eight connected modules that share one set of clients, suppliers and books."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 4) * 90}>
              <FeatureCard feature={f} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Card with a soft spotlight that follows the pointer. */
function FeatureCard({ feature }: { feature: Feature }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--y", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className="group relative h-full overflow-hidden rounded-2xl border bg-card p-6 shadow-sm transition-[transform,box-shadow] duration-300 hover:shadow-lg motion-safe:hover:-translate-y-1"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(320px circle at var(--x, 50%) var(--y, 0%), color-mix(in oklch, var(--primary) 14%, transparent), transparent 70%)",
        }}
      />
      <div className="relative">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110 ">
          <feature.icon className="size-5" />
        </span>
        <h3 className="mt-5 font-semibold">{feature.title}</h3>
        <p className="mt-2 text-sm text-muted-foreground">{feature.body}</p>
        <ul className="mt-4 space-y-1.5">
          {feature.points.map((p) => (
            <li key={p} className="flex items-start gap-2 text-sm">
              <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- How it works */

export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  // Fill the connecting line as the section scrolls through the viewport.
  useEffect(() => {
    if (prefersReducedMotion()) {
      setProgress(1);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.75 - rect.top) / (rect.height || 1);
      setProgress(Math.max(0, Math.min(1, p)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section id="how-it-works" className="border-y bg-muted/40 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title="Up and running in an afternoon"
          body="No installation and no IT team. Open your browser and start."
        />

        <div ref={ref} className="relative mt-16">
          {/* Track: vertical on mobile, horizontal on large screens. */}
          <div aria-hidden className="absolute top-0 bottom-0 left-6 w-0.5 bg-border lg:hidden">
            <div
              className="h-full w-full origin-top bg-gradient-to-b from-primary via-brand-cyan to-brand-purple"
              style={{ transform: `scaleY(${progress})` }}
            />
          </div>
          <div
            aria-hidden
            className="absolute top-6 right-[12.5%] left-[12.5%] hidden h-0.5 bg-border lg:block"
          >
            <div
              className="h-full w-full origin-left bg-gradient-to-r from-primary via-brand-cyan to-brand-purple"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>

          <ol className="relative grid gap-10 lg:grid-cols-4 lg:gap-6">
            {steps.map((s, i) => {
              const active = progress >= (i + 0.5) / steps.length;
              return (
                <li key={s.title} className="relative pl-20 lg:pl-0 lg:text-center">
                  <span
                    className={cn(
                      "absolute top-0 left-0 flex size-12 items-center justify-center rounded-full border-2 bg-background transition-colors duration-500 lg:relative lg:mx-auto",
                      active ? "border-primary text-primary" : "text-muted-foreground",
                    )}
                  >
                    <s.icon className="size-5" />
                  </span>
                  <Reveal delay={i * 120}>
                    <p className="text-xs font-semibold text-muted-foreground lg:mt-5">
                      Step {i + 1}
                    </p>
                    <h3 className="mt-1 font-semibold">{s.title}</h3>
                    <p className="mt-2 text-sm text-pretty text-muted-foreground">{s.body}</p>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Testimonials */

export function Testimonials() {
  const half = Math.ceil(testimonials.length / 2);
  const rows = [testimonials.slice(0, half), testimonials.slice(half)];

  return (
    <section id="testimonials" className="overflow-hidden py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Client feedback"
          title="Agencies that switched don't look back"
          body="What owners, accountants and visa teams say after moving off spreadsheets."
        />
      </div>

      <div className="landing-marquee-mask mt-14 space-y-4">
        {rows.map((row, r) => (
          <div key={r} className="group flex overflow-hidden motion-reduce:overflow-x-auto">
            {/* Two copies make the loop seamless; the second is hidden from screen readers. */}
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                aria-hidden={copy === 1}
                className={cn(
                  "flex shrink-0 gap-4 pr-4 group-hover:[animation-play-state:paused] motion-reduce:hidden first:motion-reduce:flex",
                  r === 0
                    ? "motion-safe:animate-landing-marquee"
                    : "motion-safe:animate-landing-marquee-reverse",
                )}
              >
                {row.map((t) => (
                  <li
                    key={t.name}
                    className="w-[20rem] shrink-0 rounded-2xl border bg-card p-6 shadow-sm sm:w-[24rem]"
                  >
                    <figure>
                      <Quote className="size-5 text-brand-orange" />
                      <blockquote className="mt-3 text-sm leading-relaxed text-pretty">
                        "{t.quote}"
                      </blockquote>
                      <figcaption className="mt-5 flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-brand-purple text-sm font-semibold text-white">
                          {t.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </span>
                        <span>
                          <span className="block text-sm font-semibold">{t.name}</span>
                          <span className="block text-xs text-muted-foreground">
                            {t.role}, {t.company}
                          </span>
                        </span>
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Pricing */

export function Pricing() {
  const [yearly, setYearly] = useState(true);

  return (
    <section id="pricing" className="border-y bg-muted/40 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple pricing in Taka"
          body="Start free for 14 days. Pick a plan when you're ready."
        />

        <Reveal delay={100} className="mt-8 flex items-center justify-center gap-3 text-sm">
          <span className={cn(!yearly && "font-semibold")}>Monthly</span>
          <Switch checked={yearly} onCheckedChange={setYearly} aria-label="Bill yearly" />
          <span className={cn(yearly && "font-semibold")}>Yearly</span>
          <Badge
            variant="secondary"
            className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
          >
            Save 20%
          </Badge>
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-5xl gap-6 lg:grid-cols-3 lg:items-stretch">
          {plans.map((p, i) => (
            <Reveal key={p.name} delay={i * 110} className="h-full">
              <div
                className={cn(
                  "relative flex h-full flex-col rounded-2xl border bg-card p-7 shadow-sm transition-[transform,box-shadow] duration-300 hover:shadow-xl motion-safe:hover:-translate-y-1",
                  p.highlighted && "border-primary shadow-lg shadow-primary/10 ring-1 ring-primary",
                )}
              >
                {p.highlighted && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-orange px-3 py-1 text-xs font-semibold text-slate-950">
                    Most popular
                  </span>
                )}
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                <p className="mt-6 flex items-baseline gap-1">
                  <span
                    key={String(yearly)}
                    className="text-4xl font-semibold tracking-tight tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
                  >
                    {formatBDT(yearly ? p.yearly : p.monthly)}
                  </span>
                  <span className="text-sm text-muted-foreground">/month</span>
                </p>
                <p className="mt-1 h-4 text-xs text-muted-foreground">
                  {yearly ? `Billed ${formatBDT(p.yearly * 12)} yearly` : "Billed monthly"}
                </p>
                <ul className="mt-6 flex-1 space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  className="mt-8 w-full"
                  variant={p.highlighted ? "default" : "outline"}
                >
                  <Link to="/auth">{p.cta}</Link>
                </Button>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-muted-foreground">
          Prices exclude VAT where applicable.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------- FAQ */

export function Faq() {
  return (
    <section id="faq" className="py-20 sm:py-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionHeading eyebrow="FAQ" title="Questions agencies often ask" />
        <Reveal delay={100} className="mt-12">
          <Accordion
            type="single"
            collapsible
            className="rounded-2xl border bg-card px-6 shadow-sm"
          >
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`faq-${i}`} className="last:border-b-0">
                <AccordionTrigger className="py-5 text-base hover:no-underline">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------- CTA */

export function FinalCta() {
  return (
    <section className="px-4 pb-20 sm:px-6 sm:pb-28">
      <Reveal from="scale">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.22_0.08_265)] via-[oklch(0.3_0.16_262)] to-[oklch(0.3_0.15_290)] px-6 py-16 text-center text-white shadow-2xl sm:px-12 sm:py-20">
          <div aria-hidden className="landing-grid-dark absolute inset-0 opacity-40" />
          <div
            aria-hidden
            className="motion-safe:animate-landing-blob absolute -top-32 left-1/2 size-[28rem] -translate-x-1/2 rounded-full bg-brand-cyan/30 blur-3xl"
          />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Ready to run a calmer, more profitable agency?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-pretty text-blue-100/80">
              Set up your workspace in minutes. Your first 14 days are free.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="group w-full bg-white text-[oklch(0.3_0.16_262)] hover:bg-white/90 sm:w-auto"
              >
                <Link to="/auth">
                  Start free trial
                  <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="w-full border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white sm:w-auto"
              >
                <a href="#pricing" onClick={(e) => onAnchorClick(e)}>
                  Compare plans
                </a>
              </Button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------------------------------------------------------------- Footer */

export function LandingFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <BrandLogo className="size-6" />
          <span className="font-medium text-foreground">Travello-Manager</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
        <nav
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
          aria-label="Footer"
        >
          <a href="#features" onClick={(e) => onAnchorClick(e)} className="hover:text-foreground">
            Features
          </a>
          <a href="#pricing" onClick={(e) => onAnchorClick(e)} className="hover:text-foreground">
            Pricing
          </a>
          <a href="#faq" onClick={(e) => onAnchorClick(e)} className="hover:text-foreground">
            FAQ
          </a>
          <Link to="/auth" className="hover:text-foreground">
            Sign in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
