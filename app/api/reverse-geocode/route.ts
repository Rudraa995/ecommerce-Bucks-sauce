import { NextResponse } from "next/server";
import type { ReverseGeocodeResult } from "@/lib/reverse-geocode";

export const runtime = "nodejs";

const NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse";
const USER_AGENT =
  "BucksSauceCheckout/1.0 (+https://buckssauce.com; hello@buckssauce.com)";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_LIMIT = 500;
const MIN_UPSTREAM_INTERVAL_MS = 1000;

type CachedResult = { result: ReverseGeocodeResult; expiresAt: number };

const cache = new Map<string, CachedResult>();
const inFlight = new Map<string, Promise<ReverseGeocodeResult | null>>();

let slotChain: Promise<void> = Promise.resolve();
let lastUpstreamCallAt = 0;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitForUpstreamSlot() {
  const slot = slotChain.then(async () => {
    const delay = Math.max(
      0,
      MIN_UPSTREAM_INTERVAL_MS - (Date.now() - lastUpstreamCallAt),
    );
    if (delay > 0) await sleep(delay);
    lastUpstreamCallAt = Date.now();
  });
  slotChain = slot.catch(() => undefined);
  return slot;
}

function firstString(
  address: Record<string, unknown>,
  keys: string[],
): string {
  for (const key of keys) {
    const value = address[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function normalizeResult(data: unknown): ReverseGeocodeResult | null {
  if (!data || typeof data !== "object") return null;
  const raw = data as { display_name?: unknown; address?: unknown };
  const address =
    raw.address && typeof raw.address === "object"
      ? (raw.address as Record<string, unknown>)
      : {};
  const displayName =
    typeof raw.display_name === "string" ? raw.display_name.trim() : "";

  const country = firstString(address, ["country"]);
  const state = firstString(address, [
    "state",
    "province",
    "region",
    "state_district",
  ]);
  const city = firstString(address, [
    "city",
    "town",
    "village",
    "municipality",
    "hamlet",
    "city_district",
    "county",
  ]);
  const postcode = firstString(address, ["postcode"]);
  const houseNumber = firstString(address, ["house_number"]);
  const road = firstString(address, [
    "road",
    "pedestrian",
    "residential",
    "street",
    "neighbourhood",
    "suburb",
    "quarter",
  ]);
  let streetAddress = [houseNumber, road].filter(Boolean).join(" ");
  if (!streetAddress) {
    streetAddress = firstString(address, [
      "suburb",
      "neighbourhood",
      "city",
      "town",
      "village",
      "county",
    ]);
  }
  if (!streetAddress) {
    streetAddress = displayName.split(",")[0]?.trim() ?? "";
  }

  if (!country && !state && !city && !streetAddress) return null;

  return {
    country,
    state,
    city,
    postcode,
    address: streetAddress,
    houseNumber,
    displayName,
  };
}

async function fetchReverseGeocode(
  lat: number,
  lng: number,
): Promise<ReverseGeocodeResult | null> {
  await waitForUpstreamSlot();

  const url = new URL(NOMINATIM_REVERSE_URL);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("zoom", "18");
  url.searchParams.set("accept-language", "en");

  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
      "Accept-Language": "en",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;

  const data: unknown = await response.json().catch(() => null);
  return normalizeResult(data);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const latParam = url.searchParams.get("lat");
  const lngParam = url.searchParams.get("lng");
  const lat = Number(latParam);
  const lng = Number(lngParam);

  if (
    latParam === null ||
    lngParam === null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json(
      { error: "Valid lat and lng query parameters are required." },
      { status: 400 },
    );
  }

  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(
      { result: cached.result },
      { headers: { "Cache-Control": "private, max-age=3600" } },
    );
  }
  if (cached) cache.delete(key);

  let pending = inFlight.get(key);
  if (!pending) {
    pending = fetchReverseGeocode(lat, lng)
      .then((result) => {
        if (result) {
          cache.set(key, {
            result,
            expiresAt: Date.now() + CACHE_TTL_MS,
          });
          if (cache.size > CACHE_LIMIT) {
            const oldestKey = cache.keys().next().value;
            if (oldestKey) cache.delete(oldestKey);
          }
        }
        return result;
      })
      .catch(() => null)
      .finally(() => {
        inFlight.delete(key);
      });
    inFlight.set(key, pending);
  }

  const result = await pending;
  if (!result) {
    return NextResponse.json(
      { result: null, error: "No address found for this location." },
      { status: 502 },
    );
  }

  return NextResponse.json(
    { result },
    { headers: { "Cache-Control": "private, max-age=3600" } },
  );
}
