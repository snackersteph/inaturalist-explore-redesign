// Read-only fetch wrapper for api.inaturalist.org.
// - GET only. No auth headers, no tokens, no cookies (credentials: "omit").
// - Client-side limiter: at most 60 requests per rolling 60 s (iNaturalist asks for ≤ 60/min).
// - One retry with backoff on 429 / 5xx.
// - Data mode: VITE_DATA_MODE=live|fixtures, plus automatic fallback to recorded fixtures
//   when the network fails. The UI reads `dataMode` to show the fixture label.

import { findFixture } from "../fixtures";
import { toQueryString, type ParamEntries } from "../lib/filters";

export const API_ORIGIN = "https://api.inaturalist.org";

/* ------------------------------ errors ------------------------------ */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly kind: "http" | "network" | "rate_limited" | "fixture_missing" | "aborted",
    readonly status?: number,
    readonly url?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/* ---------------------------- data mode ---------------------------- */

export type DataSource = "live" | "fixtures";

interface DataModeState {
  configured: DataSource;
  /** What the app is actually showing right now. */
  active: DataSource;
  /** Why fixtures are active, when they are. */
  reason?: "configured" | "network_fallback";
}

const configured: DataSource = import.meta.env.VITE_DATA_MODE === "fixtures" ? "fixtures" : "live";
let state: DataModeState = {
  configured,
  active: configured,
  reason: configured === "fixtures" ? "configured" : undefined,
};
const listeners = new Set<() => void>();

export const dataMode = {
  get: (): DataModeState => state,
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  /** Switch back to live after a fallback (e.g. user pressed Retry). */
  tryLive(): void {
    if (state.configured === "live" && state.active === "fixtures") {
      state = { configured: "live", active: "live" };
      listeners.forEach((l) => l());
    }
  },
};

function fallBackToFixtures(): void {
  if (state.active === "fixtures") return;
  state = { ...state, active: "fixtures", reason: "network_fallback" };
  listeners.forEach((l) => l());
}

/* ------------------------------ limiter ------------------------------ */

export function createRateLimiter(maxPerWindow: number, windowMs: number, now: () => number = Date.now) {
  const stamps: number[] = [];
  let count = 0;
  return {
    /** Total requests let through (for tests and the api-notes call count). */
    get count() {
      return count;
    },
    async acquire(signal?: AbortSignal): Promise<void> {
      for (;;) {
        if (signal?.aborted) throw new ApiError("Request cancelled", "aborted");
        const t = now();
        while (stamps.length && t - stamps[0]! >= windowMs) stamps.shift();
        if (stamps.length < maxPerWindow) {
          stamps.push(t);
          count++;
          return;
        }
        const wait = windowMs - (t - stamps[0]!) + 5;
        await sleep(wait, signal);
      }
    },
  };
}

export const limiter = createRateLimiter(60, 60_000);

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        reject(new ApiError("Request cancelled", "aborted"));
      },
      { once: true },
    );
  });
}

/* ------------------------------- GET ------------------------------- */

export interface GetOptions {
  signal?: AbortSignal;
  /** Test hook. */
  fetchImpl?: typeof fetch;
}

/**
 * GET `${API_ORIGIN}${path}?${params}`. Returns parsed JSON.
 * In fixture mode (configured or fallback) returns a recorded real response or throws
 * ApiError("fixture_missing"). Never invents data.
 */
export async function apiGet<T>(path: string, params: ParamEntries, opts: GetOptions = {}): Promise<T> {
  const qs = toQueryString(params);
  const url = `${API_ORIGIN}${path}${qs ? `?${qs}` : ""}`;

  if (state.active === "fixtures") return fromFixture<T>(path, params, url);

  const doFetch = opts.fetchImpl ?? fetch;
  let attempt = 0;
  for (;;) {
    await limiter.acquire(opts.signal);
    let res: Response;
    try {
      res = await doFetch(url, {
        method: "GET",
        credentials: "omit",
        headers: { Accept: "application/json" },
        signal: opts.signal,
      });
    } catch (err) {
      if (opts.signal?.aborted || (err instanceof DOMException && err.name === "AbortError")) {
        throw new ApiError("Request cancelled", "aborted", undefined, url);
      }
      if (attempt === 0) {
        attempt++;
        await sleep(1000, opts.signal);
        continue;
      }
      // Network unreachable (offline, DNS, CORS): switch to labeled fixtures.
      fallBackToFixtures();
      return fromFixture<T>(path, params, url);
    }

    if (res.ok) return (await res.json()) as T;

    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt === 0) {
      attempt++;
      const retryAfter = Number(res.headers.get("Retry-After"));
      const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 10_000) : 2000;
      await sleep(wait, opts.signal);
      continue;
    }
    throw new ApiError(
      res.status === 429 ? "iNaturalist is rate limiting requests. Please wait a moment and retry." : `iNaturalist returned ${res.status}`,
      res.status === 429 ? "rate_limited" : "http",
      res.status,
      url,
    );
  }
}

async function fromFixture<T>(path: string, params: ParamEntries, url: string): Promise<T> {
  const fx = findFixture(path, params);
  if (!fx) {
    throw new ApiError(
      "This search is not available in fixture mode. Fixtures only cover the recorded example searches.",
      "fixture_missing",
      undefined,
      url,
    );
  }
  // A short delay so loading states are visible and honest about latency.
  await new Promise((r) => setTimeout(r, 250));
  return fx.response as T;
}
