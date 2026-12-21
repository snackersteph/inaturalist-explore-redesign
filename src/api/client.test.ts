import { describe, expect, it, vi } from "vitest";
import { ApiError, apiGet, createRateLimiter, dataMode } from "./client";

describe("rate limiter", () => {
  it("never lets more than N requests through in the window", async () => {
    let t = 0;
    const lim = createRateLimiter(3, 1000, () => t);
    await lim.acquire();
    await lim.acquire();
    await lim.acquire();
    let fourth = false;
    const p = lim.acquire().then(() => (fourth = true));
    await new Promise((r) => setTimeout(r, 20));
    expect(fourth).toBe(false);
    t = 1001;
    await new Promise((r) => setTimeout(r, 1050));
    await p;
    expect(fourth).toBe(true);
    expect(lim.count).toBe(4);
  });

  it("stops waiting when the request is aborted", async () => {
    const lim = createRateLimiter(1, 60_000, () => 0);
    await lim.acquire();
    const ac = new AbortController();
    const p = lim.acquire(ac.signal);
    ac.abort();
    await expect(p).rejects.toBeInstanceOf(ApiError);
  });
});

describe("apiGet", () => {
  it("sends GET only, without credentials", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ ok: 1 }), { status: 200 }));
    await apiGet("/v1/taxa/autocomplete", [["q", "oak"]], { fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.inaturalist.org/v1/taxa/autocomplete?q=oak");
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("omit");
    expect(JSON.stringify(init.headers)).not.toMatch(/authorization/i);
  });

  it("retries once on 5xx, then reports the error", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 503 }));
    await expect(apiGet("/v1/places/1", [], { fetchImpl })).rejects.toMatchObject({ kind: "http", status: 503 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  }, 10_000);

  it("falls back to labeled fixtures when the network is unreachable", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const res = await apiGet<{ total_results: number }>(
      "/v2/observations",
      [["verifiable", "true"], ["place_id", "68542"], ["taxon_id", "47157"], ["month", "3,4,5,6"], ["captive", "false"], ["photos", "true"], ["spam", "false"], ["order_by", "observed_on"], ["order", "desc"]],
      { fetchImpl },
    );
    expect(res.total_results).toBe(3790);
    expect(dataMode.get()).toMatchObject({ active: "fixtures", reason: "network_fallback" });
    dataMode.tryLive();
    expect(dataMode.get().active).toBe("live");
  }, 10_000);
});
