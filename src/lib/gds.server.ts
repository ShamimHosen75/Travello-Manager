/**
 * Amadeus Self-Service API access (server only).
 * Credentials come from project secrets: AMADEUS_API_KEY / AMADEUS_API_SECRET.
 * AMADEUS_ENV = "production" switches from the test catalogue to live data.
 */

export type GdsFlightOffer = {
  id: string;
  airlineCode: string;
  airlineName: string | null;
  cabin: string | null;
  stops: number;
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
  returnDepartureAt: string | null;
  durationMinutes: number | null;
  seatsAvailable: number | null;
  currency: string;
  total: number;
  base: number;
  taxes: number;
  lastTicketingDate: string | null;
};

export type GdsHotelOffer = {
  id: string;
  hotelName: string;
  hotelId: string;
  cityCode: string;
  roomDescription: string | null;
  boardType: string | null;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  roomsAvailable: number | null;
  currency: string;
  total: number;
  cancellationDeadline: string | null;
};

type TokenCache = { token: string; expiresAt: number };
let tokenCache: TokenCache | null = null;

function baseUrl() {
  return process.env["AMADEUS_ENV"] === "production"
    ? "https://api.amadeus.com"
    : "https://test.api.amadeus.com";
}

export function gdsCredentialsPresent() {
  return Boolean(process.env["AMADEUS_API_KEY"] && process.env["AMADEUS_API_SECRET"]);
}

async function accessToken(): Promise<string> {
  const key = process.env["AMADEUS_API_KEY"];
  const secret = process.env["AMADEUS_API_SECRET"];
  if (!key || !secret) throw new Error("GDS_NOT_CONFIGURED");

  if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000) return tokenCache.token;

  const res = await fetch(`${baseUrl()}/v1/security/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: key,
      client_secret: secret,
    }),
  });
  const body = await res.text();
  if (!res.ok) {
    console.error(`Amadeus token request failed [${res.status}]: ${body}`);
    throw new Error(`GDS_AUTH_FAILED:${res.status}`);
  }
  const parsed = JSON.parse(body) as { access_token: string; expires_in: number };
  tokenCache = {
    token: parsed.access_token,
    expiresAt: Date.now() + parsed.expires_in * 1000,
  };
  return parsed.access_token;
}

async function amadeusGet<T>(path: string, params: Record<string, string | number | undefined>) {
  const token = await accessToken();
  const url = new URL(`${baseUrl()}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const text = await res.text();
  if (!res.ok) {
    console.error(`Amadeus ${path} failed [${res.status}]: ${text}`);
    let detail = text;
    try {
      const parsed = JSON.parse(text) as { errors?: Array<{ detail?: string; title?: string }> };
      detail = parsed.errors?.[0]?.detail ?? parsed.errors?.[0]?.title ?? text;
    } catch {
      /* keep raw text */
    }
    throw new Error(`GDS_REQUEST_FAILED:${res.status}:${detail}`);
  }
  return JSON.parse(text) as T;
}

function isoDurationToMinutes(value: string | undefined): number | null {
  if (!value) return null;
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?$/.exec(value);
  if (!m) return null;
  return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
}

type FlightOffersResponse = {
  data?: Array<{
    id: string;
    numberOfBookableSeats?: number;
    lastTicketingDate?: string;
    validatingAirlineCodes?: string[];
    itineraries?: Array<{
      duration?: string;
      segments?: Array<{
        carrierCode?: string;
        departure?: { iataCode?: string; at?: string };
        arrival?: { iataCode?: string; at?: string };
      }>;
    }>;
    price?: { currency?: string; total?: string; base?: string };
    travelerPricings?: Array<{
      fareDetailsBySegment?: Array<{ cabin?: string }>;
    }>;
  }>;
  dictionaries?: { carriers?: Record<string, string> };
};

export async function searchFlightOffers(input: {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string | undefined;
  adults: number;
  travelClass?: string | undefined;
  currency: string;
  nonStop?: boolean | undefined;
}): Promise<GdsFlightOffer[]> {
  const json = await amadeusGet<FlightOffersResponse>("/v2/shopping/flight-offers", {
    originLocationCode: input.origin.toUpperCase(),
    destinationLocationCode: input.destination.toUpperCase(),
    departureDate: input.departureDate,
    returnDate: input.returnDate,
    adults: input.adults,
    travelClass: input.travelClass,
    currencyCode: input.currency,
    nonStop: input.nonStop ? "true" : undefined,
    max: 20,
  });

  const carriers = json.dictionaries?.carriers ?? {};
  return (json.data ?? []).map((offer) => {
    const outbound = offer.itineraries?.[0];
    const segments = outbound?.segments ?? [];
    const first = segments[0];
    const last = segments[segments.length - 1];
    const inboundFirst = offer.itineraries?.[1]?.segments?.[0];
    const carrier = offer.validatingAirlineCodes?.[0] ?? first?.carrierCode ?? "";
    const total = Number(offer.price?.total ?? 0);
    const base = Number(offer.price?.base ?? 0);
    return {
      id: offer.id,
      airlineCode: carrier,
      airlineName: carriers[carrier] ?? null,
      cabin: offer.travelerPricings?.[0]?.fareDetailsBySegment?.[0]?.cabin ?? null,
      stops: Math.max(segments.length - 1, 0),
      origin: first?.departure?.iataCode ?? input.origin.toUpperCase(),
      destination: last?.arrival?.iataCode ?? input.destination.toUpperCase(),
      departureAt: first?.departure?.at ?? input.departureDate,
      arrivalAt: last?.arrival?.at ?? "",
      returnDepartureAt: inboundFirst?.departure?.at ?? null,
      durationMinutes: isoDurationToMinutes(outbound?.duration),
      seatsAvailable: offer.numberOfBookableSeats ?? null,
      currency: offer.price?.currency ?? input.currency,
      total,
      base,
      taxes: Number((total - base).toFixed(2)),
      lastTicketingDate: offer.lastTicketingDate ?? null,
    } satisfies GdsFlightOffer;
  });
}

type HotelListResponse = { data?: Array<{ hotelId?: string; name?: string }> };
type HotelOffersResponse = {
  data?: Array<{
    hotel?: { hotelId?: string; name?: string };
    available?: boolean;
    offers?: Array<{
      id?: string;
      checkInDate?: string;
      checkOutDate?: string;
      roomQuantity?: string | number;
      boardType?: string;
      room?: { description?: { text?: string }; typeEstimated?: { category?: string } };
      price?: { currency?: string; total?: string };
      policies?: { cancellations?: Array<{ deadline?: string }> };
    }>;
  }>;
};

function nightsBetween(checkIn: string, checkOut: string) {
  const ms = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  return Math.max(Math.round(ms / 86_400_000), 1);
}

export async function searchHotelOffers(input: {
  cityCode: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  rooms: number;
  currency: string;
}): Promise<GdsHotelOffer[]> {
  const cityCode = input.cityCode.toUpperCase();
  const list = await amadeusGet<HotelListResponse>("/v1/reference-data/locations/hotels/by-city", {
    cityCode,
    radius: 20,
    radiusUnit: "KM",
  });
  const hotelIds = (list.data ?? [])
    .map((h) => h.hotelId)
    .filter((id): id is string => Boolean(id))
    .slice(0, 20);
  if (hotelIds.length === 0) return [];

  const json = await amadeusGet<HotelOffersResponse>("/v3/shopping/hotel-offers", {
    hotelIds: hotelIds.join(","),
    checkInDate: input.checkInDate,
    checkOutDate: input.checkOutDate,
    adults: input.adults,
    roomQuantity: input.rooms,
    currency: input.currency,
    bestRateOnly: "true",
  });

  const results: GdsHotelOffer[] = [];
  for (const entry of json.data ?? []) {
    if (entry.available === false) continue;
    for (const offer of entry.offers ?? []) {
      const checkIn = offer.checkInDate ?? input.checkInDate;
      const checkOut = offer.checkOutDate ?? input.checkOutDate;
      results.push({
        id: offer.id ?? `${entry.hotel?.hotelId}-${checkIn}`,
        hotelName: entry.hotel?.name ?? "Unnamed property",
        hotelId: entry.hotel?.hotelId ?? "",
        cityCode,
        roomDescription:
          offer.room?.description?.text ?? offer.room?.typeEstimated?.category ?? null,
        boardType: offer.boardType ?? null,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        nights: nightsBetween(checkIn, checkOut),
        roomsAvailable: offer.roomQuantity ? Number(offer.roomQuantity) : null,
        currency: offer.price?.currency ?? input.currency,
        total: Number(offer.price?.total ?? 0),
        cancellationDeadline: offer.policies?.cancellations?.[0]?.deadline ?? null,
      });
    }
  }
  return results.sort((a, b) => a.total - b.total);
}
