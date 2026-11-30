import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  gdsFeedStatus,
  searchGdsFlights,
  searchGdsHotels,
  type GdsFlightResult,
  type GdsHotelResult,
} from "@/lib/gds.functions";

export const Route = createFileRoute("/_authenticated/gds/")({
  head: () => ({
    meta: [
      { title: "Flight & Hotel Rates — Travello-Manager" },
      {
        name: "description",
        content:
          "Search live airline fares and hotel rates with dates, prices and availability before you take a booking.",
      },
      { property: "og:title", content: "Flight & Hotel Rates — Travello-Manager" },
      {
        property: "og:description",
        content: "Live flight and hotel rates with dates, prices and availability.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GdsFeedPage,
});

const today = () => new Date().toISOString().slice(0, 10);
const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

function money(amount: number, currency: string) {
  return `${currency} ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function dateTime(value: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function duration(minutes: number | null) {
  if (minutes == null) return "—";
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function GdsFeedPage() {
  const status = useQuery({
    queryKey: ["gds", "status"],
    queryFn: () => gdsFeedStatus(),
  });

  const flightFn = useServerFn(searchGdsFlights);
  const hotelFn = useServerFn(searchGdsHotels);

  const [flightForm, setFlightForm] = useState({
    origin: "DAC",
    destination: "DXB",
    departureDate: inDays(14),
    returnDate: "",
    adults: "1",
    travelClass: "ECONOMY",
    currency: "BDT",
  });
  const [hotelForm, setHotelForm] = useState({
    cityCode: "DXB",
    checkInDate: inDays(14),
    checkOutDate: inDays(17),
    adults: "2",
    rooms: "1",
    currency: "BDT",
  });

  const flights = useMutation<GdsFlightResult>({
    mutationFn: () =>
      flightFn({
        data: {
          origin: flightForm.origin,
          destination: flightForm.destination,
          departureDate: flightForm.departureDate,
          ...(flightForm.returnDate ? { returnDate: flightForm.returnDate } : {}),
          adults: Number(flightForm.adults),
          travelClass: flightForm.travelClass,
          currency: flightForm.currency.toUpperCase(),
        },
      }),
  });

  const hotels = useMutation<GdsHotelResult>({
    mutationFn: () =>
      hotelFn({
        data: {
          cityCode: hotelForm.cityCode,
          checkInDate: hotelForm.checkInDate,
          checkOutDate: hotelForm.checkOutDate,
          adults: Number(hotelForm.adults),
          rooms: Number(hotelForm.rooms),
          currency: hotelForm.currency.toUpperCase(),
        },
      }),
  });

  const flightData = flights.data;
  const hotelData = hotels.data;
  const notConfigured =
    status.data?.configured === false ||
    (flightData && !flightData.ok && flightData.reason === "not_configured") ||
    (hotelData && !hotelData.ok && hotelData.reason === "not_configured");

  return (
    <AppShell title="Flight & Hotel Rates">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">Live flight and hotel rates</h2>
          <p className="text-sm text-muted-foreground">
            Check dates, prices and availability before you quote a traveller.
          </p>
        </div>

        {notConfigured ? (
          <Card className="border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Live rates are not connected yet</CardTitle>
              <CardDescription>
                Once the agency rate account is saved, searches here return real fares and room
                rates.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : status.data?.environment === "test" ? (
          <p className="text-xs text-muted-foreground">
            Connected to the provider's test catalogue — prices are indicative until the live
            account is switched on.
          </p>
        ) : null}

        <Tabs defaultValue="flights">
          <TabsList>
            <TabsTrigger value="flights">Flights</TabsTrigger>
            <TabsTrigger value="hotels">Hotels</TabsTrigger>
          </TabsList>

          <TabsContent value="flights" className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Search fares</CardTitle>
                <CardDescription>Airport codes, for example DAC to DXB.</CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    flights.mutate();
                  }}
                >
                  <div className="space-y-1">
                    <Label htmlFor="origin">From</Label>
                    <Input
                      id="origin"
                      value={flightForm.origin}
                      maxLength={3}
                      onChange={(e) =>
                        setFlightForm((f) => ({ ...f, origin: e.target.value.toUpperCase() }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="destination">To</Label>
                    <Input
                      id="destination"
                      value={flightForm.destination}
                      maxLength={3}
                      onChange={(e) =>
                        setFlightForm((f) => ({ ...f, destination: e.target.value.toUpperCase() }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="departureDate">Departure</Label>
                    <Input
                      id="departureDate"
                      type="date"
                      min={today()}
                      value={flightForm.departureDate}
                      onChange={(e) =>
                        setFlightForm((f) => ({ ...f, departureDate: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="returnDate">Return (optional)</Label>
                    <Input
                      id="returnDate"
                      type="date"
                      min={flightForm.departureDate}
                      value={flightForm.returnDate}
                      onChange={(e) => setFlightForm((f) => ({ ...f, returnDate: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="adults">Passengers</Label>
                    <Input
                      id="adults"
                      type="number"
                      min={1}
                      max={9}
                      value={flightForm.adults}
                      onChange={(e) => setFlightForm((f) => ({ ...f, adults: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Class</Label>
                    <Select
                      value={flightForm.travelClass}
                      onValueChange={(v) => setFlightForm((f) => ({ ...f, travelClass: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ECONOMY">Economy</SelectItem>
                        <SelectItem value="PREMIUM_ECONOMY">Premium economy</SelectItem>
                        <SelectItem value="BUSINESS">Business</SelectItem>
                        <SelectItem value="FIRST">First</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="fcurrency">Currency</Label>
                    <Input
                      id="fcurrency"
                      maxLength={3}
                      value={flightForm.currency}
                      onChange={(e) =>
                        setFlightForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))
                      }
                    />
                  </div>
                  <div className="flex items-end sm:col-span-2 lg:col-span-1">
                    <Button className="w-full lg:w-auto" type="submit" disabled={flights.isPending}>
                      {flights.isPending ? "Searching…" : "Search flights"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Available fares</CardTitle>
                <CardDescription>
                  {flightData?.ok
                    ? `${flightData.offers.length} option(s) found`
                    : "Run a search to see fares, seats left and ticketing deadlines."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {flightData && !flightData.ok ? (
                  <p className="text-sm text-destructive">{flightData.message}</p>
                ) : flightData?.ok && flightData.offers.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Airline</TableHead>
                          <TableHead>Route</TableHead>
                          <TableHead>Departs</TableHead>
                          <TableHead>Arrives</TableHead>
                          <TableHead>Returns</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead>Stops</TableHead>
                          <TableHead>Class</TableHead>
                          <TableHead className="text-right">Fare</TableHead>
                          <TableHead className="text-right">Taxes</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead>Seats</TableHead>
                          <TableHead>Ticket by</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {flightData.offers.map((o) => (
                          <TableRow key={o.id}>
                            <TableCell className="whitespace-nowrap">
                              {o.airlineName ?? o.airlineCode}
                            </TableCell>
                            <TableCell>
                              {o.origin} → {o.destination}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              {dateTime(o.departureAt)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              {dateTime(o.arrivalAt)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              {o.returnDepartureAt ? dateTime(o.returnDepartureAt) : "—"}
                            </TableCell>
                            <TableCell>{duration(o.durationMinutes)}</TableCell>
                            <TableCell>{o.stops === 0 ? "Direct" : o.stops}</TableCell>
                            <TableCell className="capitalize">
                              {(o.cabin ?? "").toLowerCase().replace("_", " ") || "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              {money(o.base, o.currency)}
                            </TableCell>
                            <TableCell className="text-right">
                              {money(o.taxes, o.currency)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {money(o.total, o.currency)}
                            </TableCell>
                            <TableCell>
                              {o.seatsAvailable != null ? (
                                <Badge
                                  variant={o.seatsAvailable <= 3 ? "destructive" : "secondary"}
                                >
                                  {o.seatsAvailable} left
                                </Badge>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              {o.lastTicketingDate ?? "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {flightData?.ok
                      ? "No fares available for those dates."
                      : "Nothing searched yet."}
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="hotels" className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Search hotel rates</CardTitle>
                <CardDescription>City code, for example DXB for Dubai.</CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    hotels.mutate();
                  }}
                >
                  <div className="space-y-1">
                    <Label htmlFor="cityCode">City</Label>
                    <Input
                      id="cityCode"
                      maxLength={3}
                      value={hotelForm.cityCode}
                      onChange={(e) =>
                        setHotelForm((f) => ({ ...f, cityCode: e.target.value.toUpperCase() }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="checkInDate">Check in</Label>
                    <Input
                      id="checkInDate"
                      type="date"
                      min={today()}
                      value={hotelForm.checkInDate}
                      onChange={(e) => setHotelForm((f) => ({ ...f, checkInDate: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="checkOutDate">Check out</Label>
                    <Input
                      id="checkOutDate"
                      type="date"
                      min={hotelForm.checkInDate}
                      value={hotelForm.checkOutDate}
                      onChange={(e) =>
                        setHotelForm((f) => ({ ...f, checkOutDate: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="guests">Guests</Label>
                    <Input
                      id="guests"
                      type="number"
                      min={1}
                      max={9}
                      value={hotelForm.adults}
                      onChange={(e) => setHotelForm((f) => ({ ...f, adults: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="rooms">Rooms</Label>
                    <Input
                      id="rooms"
                      type="number"
                      min={1}
                      max={9}
                      value={hotelForm.rooms}
                      onChange={(e) => setHotelForm((f) => ({ ...f, rooms: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="hcurrency">Currency</Label>
                    <Input
                      id="hcurrency"
                      maxLength={3}
                      value={hotelForm.currency}
                      onChange={(e) =>
                        setHotelForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))
                      }
                    />
                  </div>
                  <div className="flex items-end sm:col-span-2 lg:col-span-1">
                    <Button className="w-full lg:w-auto" type="submit" disabled={hotels.isPending}>
                      {hotels.isPending ? "Searching…" : "Search hotels"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Available rooms</CardTitle>
                <CardDescription>
                  {hotelData?.ok
                    ? `${hotelData.offers.length} rate(s) found`
                    : "Run a search to see nightly rates and room availability."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {hotelData && !hotelData.ok ? (
                  <p className="text-sm text-destructive">{hotelData.message}</p>
                ) : hotelData?.ok && hotelData.offers.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Property</TableHead>
                          <TableHead>Room</TableHead>
                          <TableHead>Board</TableHead>
                          <TableHead>Check in</TableHead>
                          <TableHead>Check out</TableHead>
                          <TableHead>Nights</TableHead>
                          <TableHead>Rooms</TableHead>
                          <TableHead className="text-right">Per night</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead>Free cancellation until</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {hotelData.offers.map((o) => (
                          <TableRow key={`${o.hotelId}-${o.id}`}>
                            <TableCell className="max-w-[16rem]">{o.hotelName}</TableCell>
                            <TableCell className="max-w-[18rem] text-muted-foreground">
                              {o.roomDescription ?? "—"}
                            </TableCell>
                            <TableCell className="capitalize">
                              {(o.boardType ?? "").toLowerCase().replace("_", " ") || "—"}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">{o.checkInDate}</TableCell>
                            <TableCell className="whitespace-nowrap">{o.checkOutDate}</TableCell>
                            <TableCell>{o.nights}</TableCell>
                            <TableCell>{o.roomsAvailable ?? "—"}</TableCell>
                            <TableCell className="text-right">
                              {money(Number((o.total / o.nights).toFixed(2)), o.currency)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {money(o.total, o.currency)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              {o.cancellationDeadline ? dateTime(o.cancellationDeadline) : "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {hotelData?.ok
                      ? "No rooms available for those dates."
                      : "Nothing searched yet."}
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
