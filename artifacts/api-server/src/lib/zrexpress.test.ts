import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ZrExpressError,
  fetchZrExpressRates,
  summarizeZrExpressRates,
  testZrExpressAuth,
} from "./zrexpress";

test("testZrExpressAuth sends documented X-Api-Key and X-Tenant headers and strips sensitive fields", async () => {
  let calledUrl = "";
  let headersSent: Record<string, string> = {};

  const mockFetch: typeof fetch = async (input, init) => {
    calledUrl = String(input);
    headersSent = Object.fromEntries(new Headers(init?.headers).entries());
    return new Response(
      JSON.stringify({
        id: "user-123",
        fullName: "Liana Admin",
        email: "ops@liana.dz",
        apiKey: "should-never-leak",
        token: "should-never-leak",
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const result = await testZrExpressAuth({
    apiKey: "secret-key-abc",
    tenantId: "tenant-uuid-xyz",
    fetchImpl: mockFetch,
  });

  assert.equal(calledUrl, "https://api.zrexpress.app/api/v1/users/profile");
  assert.equal(headersSent["x-api-key"], "secret-key-abc");
  assert.equal(headersSent["x-tenant"], "tenant-uuid-xyz");
  assert.equal(result.authenticated, true);
  assert.deepEqual(result.profile, {
    id: "user-123",
    fullName: "Liana Admin",
    email: "ops@liana.dz",
  });
});

test("missing credentials fails fast with 503 without calling fetch", async () => {
  let fetchCalled = false;
  const mockFetch: typeof fetch = async () => {
    fetchCalled = true;
    return new Response("{}");
  };

  await assert.rejects(
    () =>
      testZrExpressAuth({
        apiKey: "",
        tenantId: "",
        fetchImpl: mockFetch,
      }),
    (err: unknown) => {
      assert(err instanceof ZrExpressError);
      assert.equal(err.code, "missing_credentials");
      assert.equal(err.httpStatus, 503);
      return true;
    },
  );
  assert.equal(fetchCalled, false);
});

test("handles 401, 403, 429 (without retrying), and network errors safely", async () => {
  // 401 unauthorized
  await assert.rejects(
    () =>
      testZrExpressAuth({
        apiKey: "bad-key",
        tenantId: "tenant-1",
        fetchImpl: async () => new Response("{}", { status: 401 }),
      }),
    (err: unknown) =>
      err instanceof ZrExpressError &&
      err.code === "unauthorized" &&
      err.httpStatus === 502 &&
      err.upstreamStatus === 401 &&
      !err.message.includes("bad-key"),
  );

  // 403 forbidden
  await assert.rejects(
    () =>
      fetchZrExpressRates({
        apiKey: "key-1",
        tenantId: "tenant-1",
        fetchImpl: async () => new Response("{}", { status: 403 }),
      }),
    (err: unknown) =>
      err instanceof ZrExpressError &&
      err.code === "forbidden" &&
      err.httpStatus === 502 &&
      err.upstreamStatus === 403,
  );

  // 429 rate limited: must not retry
  let attempts = 0;
  await assert.rejects(
    () =>
      fetchZrExpressRates({
        apiKey: "key-1",
        tenantId: "tenant-1",
        fetchImpl: async () => {
          attempts += 1;
          return new Response("{}", {
            status: 429,
            headers: { "Retry-After": "45" },
          });
        },
      }),
    (err: unknown) =>
      err instanceof ZrExpressError &&
      err.code === "rate_limited" &&
      err.httpStatus === 429 &&
      err.retryAfterSeconds === 45,
  );
  assert.equal(attempts, 1);

  // Network error
  await assert.rejects(
    () =>
      fetchZrExpressRates({
        apiKey: "key-1",
        tenantId: "tenant-1",
        fetchImpl: async () => {
          throw new TypeError("fetch failed");
        },
      }),
    (err: unknown) =>
      err instanceof ZrExpressError &&
      err.code === "network_error" &&
      err.httpStatus === 502,
  );
});

test("fetchZrExpressRates summarizes GetAllRatesResponse sorted by territoryCode", async () => {
  const mockFetch: typeof fetch = async (input) => {
    assert.equal(String(input), "https://api.zrexpress.app/api/v1/delivery-pricing/rates");
    return new Response(
      JSON.stringify({
        rates: [
          {
            toTerritoryId: "uuid-31",
            toTerritoryCode: 31,
            toTerritoryName: "Oran",
            toTerritoryLevel: "wilaya",
            deliveryPrices: [
              { deliveryType: "home", price: 700 },
              { deliveryType: "pickup-point", price: 450 },
            ],
          },
          {
            toTerritoryId: "uuid-16",
            toTerritoryCode: 16,
            toTerritoryName: "Alger",
            toTerritoryLevel: "wilaya",
            deliveryPrices: [
              { deliveryType: "home", price: 500 },
              { deliveryType: "pickup-point", price: 350 },
            ],
          },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const summary = await fetchZrExpressRates({
    apiKey: "key-1",
    tenantId: "tenant-1",
    fetchImpl: mockFetch,
  });

  assert.equal(summary.totalTerritories, 2);
  assert.deepEqual(summary.deliveryTypes, ["home", "pickup-point"]);
  assert.deepEqual(summary.territoryLevels, ["wilaya"]);
  assert.equal(summary.rates[0]?.territoryCode, 16);
  assert.deepEqual(summary.rates[0]?.prices, { home: 500, "pickup-point": 350 });
  assert.equal(summary.rates[1]?.territoryCode, 31);
});

test("summarizeZrExpressRates rejects unexpected payloads", () => {
  assert.throws(
    () => summarizeZrExpressRates({ invalid: true }),
    (err: unknown) =>
      err instanceof ZrExpressError &&
      err.code === "invalid_response" &&
      err.httpStatus === 502,
  );
});
