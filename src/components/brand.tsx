import { cn } from "@/lib/utils";

/** The Travello-Manager logo mark. Decorative when shown next to the product name. */
export function BrandLogo({ className, alt = "" }: { className?: string; alt?: string }) {
  return (
    <img
      src="/logo-192.png"
      alt={alt}
      width={192}
      height={192}
      decoding="async"
      className={cn("size-8 shrink-0 object-contain", className)}
    />
  );
}
