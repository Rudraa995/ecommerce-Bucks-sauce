export type ReverseGeocodeResult = {
  country: string;
  state: string;
  city: string;
  postcode: string;
  address: string;
  houseNumber: string;
  displayName: string;
};

const CACHE_LIMIT = 200;
const MIN_REQUEST_INTERVAL_MS = 1000;

const cache = new Map<string, ReverseGeocodeResult>();
let lastRequestStartedAt = 0;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;

type PendingJob = {
  key: string;
  lat: number;
  lng: number;
  resolve: (value: ReverseGeocodeResult | null) => void;
};

let pendingJob: PendingJob | null = null;

export function reverseGeocodeKey(lat: number, lng: number) {
  return `${lat.toFixed(5)},${lng.toFixed(5)}`;
}

export function getCachedReverseGeocode(lat: number, lng: number) {
  return cache.get(reverseGeocodeKey(lat, lng));
}

/**
 * Looks up an address for a coordinate, at most once per second. New requests
 * made while one is queued replace the queued request so the latest pin wins.
 */
export function reverseGeocode(
  lat: number,
  lng: number,
): Promise<ReverseGeocodeResult | null> {
  const key = reverseGeocodeKey(lat, lng);
  const cached = cache.get(key);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    if (pendingJob) pendingJob.resolve(null);
    pendingJob = { key, lat, lng, resolve };
    schedulePendingJob();
  });
}

function schedulePendingJob() {
  if (pendingTimer !== null) return;
  const delay = Math.max(
    0,
    MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestStartedAt),
  );
  pendingTimer = setTimeout(() => {
    pendingTimer = null;
    void runPendingJob();
  }, delay);
}

async function runPendingJob() {
  const job = pendingJob;
  pendingJob = null;
  if (!job) return;

  const cached = cache.get(job.key);
  if (cached) {
    job.resolve(cached);
    return;
  }

  lastRequestStartedAt = Date.now();
  try {
    const params = new URLSearchParams({
      lat: String(job.lat),
      lng: String(job.lng),
    });
    const response = await fetch(`/api/reverse-geocode?${params.toString()}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      job.resolve(null);
      return;
    }
    const data = (await response.json()) as {
      result?: ReverseGeocodeResult | null;
    };
    const result = data.result ?? null;
    if (result) {
      cache.set(job.key, result);
      if (cache.size > CACHE_LIMIT) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey) cache.delete(oldestKey);
      }
    }
    job.resolve(result);
  } catch {
    job.resolve(null);
  }
}
