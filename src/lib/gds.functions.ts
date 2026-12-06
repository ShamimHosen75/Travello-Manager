import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { GdsFlightOffer, GdsHotelOffer } from "./gds.server";

const iata = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{3}$/, "Use a 3-letter code");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date");

const flightSchema = z.object({
  origin: iata,
  destination: iata,
  departureDate: isoDate,
  returnDate: isoDate.optional(),
  adults: z.number().int().min(1).max(9),
  travelClass: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"]).optional(),
  currency: z.string().length(3).default("BDT"),
  nonStop: z.boolean().optional(),
});

const hotelSchema = z.object({
  cityCode: iata,
  checkInDate: isoDate,
  checkOutDate: isoDate,
  adults: z.number().int().min(1).max(9),
  rooms: z.number().int().min(1).max(9),
  currency: z.string().length(3).default("BDT"),
});

export type GdsFlightResult =
  | { ok: true; offers: GdsFlightOffer[] }
  | { ok: false; reason: "not_configured" | "failed"; message: string };

export type GdsHotelResult =
  | { ok: true; offers: GdsHotelOffer[] }
  | { ok: false; reason: "not_configured" | "failed"; message: string };

function toFailure(error: unknown): {
  ok: false;
  reason: "not_configured" | "failed";
  message: string;
} {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw === "GDS_NOT_CONFIGURED") {
    return {
      ok: false,
      reason: "not_configured",
      message: "Live rates are not connected yet.",
    };
  }
  if (raw.startsWith("GDS_AUTH_FAILED")) {
    return {
      ok: false,
      reason: "failed",
      message: "The rate provider rejected the agency credentials.",
    };
  }
  if (raw.startsWith("GDS_REQUEST_FAILED")) {
    const detail = raw.split(":").slice(2).join(":").trim();
    return {
      ok: false,
      reason: "failed",
      message: detail || "The rate provider returned an error.",
    };
  }
  return { ok: false, reason: "failed", message: "Could not reach the rate provider." };
}

export const gdsFeedStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { gdsCredentialsPresent } = await import("./gds.server");
    return {
      configured: gdsCredentialsPresent(),
      environment: process.env["AMADEUS_ENV"] === "production" ? "production" : "test",
    };
  });

export const searchGdsFlights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => flightSchema.parse(data))
  .handler(async ({ data }): Promise<GdsFlightResult> => {
    try {
      const { searchFlightOffers } = await import("./gds.server");
      return { ok: true, offers: await searchFlightOffers(data) };
    } catch (error) {
      return toFailure(error);
    }
  });

export const searchGdsHotels = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => hotelSchema.parse(data))
  .handler(async ({ data }): Promise<GdsHotelResult> => {
    try {
      const { searchHotelOffers } = await import("./gds.server");
      return { ok: true, offers: await searchHotelOffers(data) };
    } catch (error) {
      return toFailure(error);
    }
  });
