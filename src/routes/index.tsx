import { createFileRoute } from "@tanstack/react-router";
import { LandingHeader } from "@/components/landing/landing-header";
import {
  About,
  Faq,
  Features,
  FinalCta,
  Hero,
  HowItWorks,
  LandingFooter,
  Pricing,
  Testimonials,
} from "@/components/landing/sections";
import { useSmoothScroll } from "@/components/landing/smooth-scroll";

const title = "Travello-Manager — Travel agency software for Bangladesh";
const description =
  "Ticketing, visa processing, tour packages, invoicing, CRM leads and double-entry accounting for travel agencies, in one secure workspace. Priced in BDT.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  useSmoothScroll();
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader />
      <main>
        <Hero />
        <About />
        <Features />
        <HowItWorks />
        <Testimonials />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
