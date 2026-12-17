import { logger } from "./logger";

const ZREXPRESS_BASE_URL = "https://api.zrexpress.app";
const AUTH_TIMEOUT_MS = 10_000;
const RATES_TIMEOUT_MS = 15_000;

export type ZrExpressErrorCode =
  | "missing_credentials"
  | "unauthorized"
  | "forbidden"
  | "rate_limited"
  | "network_error"
  | "upstream_error"
  | "invalid_response";

export class ZrExpressError extends Error {
  readonly code: ZrExpressErrorCode;
  readonly httpStatus: number;
  readonly upstreamStatus?: number;
  readonly retryAfterSeconds?: number;

  constructor(options: {
    code: ZrExpressErrorCode;
    httpStatus: number;
    message: string;
    upstreamStatus?: number;
    retryAfterSeconds?: number;
  }) {
    super(options.message);
    this.name = "ZrExpressError";
    this.code = options.code;
    this.httpStatus = options.httpStatus;
    this.upstreamStatus = options.upstreamStatus;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export interface ZrExpressConfig {
  apiKey?: string;
  tenantId?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export interface ZrExpressDeliveryPrice {
  deliveryType: string;
  price: number;
}

export interface ZrExpressTerritoryRateSummary {
  territoryId: string;
  territoryCode: number | null;
  territoryName: string | null;
  territoryLevel: string | null;
  prices: Record<string, number>;
  deliveryPrices: ZrExpressDeliveryPrice[];
}

export interface ZrExpressRatesSummary {
  totalTerritories: number;
  deliveryTypes: string[];
  territoryLevels: string[];
  rates: ZrExpressTerritoryRateSummary[];
}

export interface ZrExpressAuthTestResult {
  authenticated: true;
  profile: Record<string, unknown>;
}

function getCredentials(config?: ZrExpressConfig): { apiKey: string; tenantId: string } {
  const apiKey = (config?.apiKey ?? process.env.ZREXPRESS_API_KEY ?? "").trim();
  const tenantId = (config?.tenantId ?? process.env.ZREXPRESS_TENANT_ID ?? "").trim();

  if (!apiKey || !tenantId) {
    throw new ZrExpressError({
      code: "missing_credentials",
      httpStatus: 503,
      message: "ZR Express credentials are not configured on the server.",
    });
  }

  return { apiKey, tenantId };
}

function parseRetryAfter(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const numeric = Number(headerValue.trim());
  if (Number.isFinite(numeric) && numeric >= 0) return Math.ceil(numeric);
  const dateMs = Date.parse(headerValue);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, Math.ceil((dateMs - Date.now()) / 1000));
  }
  return undefined;
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function extractSafeProfileFields(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const source = raw as Record<string, unknown>;
  const blockedKeys = new Set([
    "apikey",
    "api_key",
    "token",
    "secret",
    "password",
    "passwordhash",
    "authorization",
  ]);
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (blockedKeys.has(key.toLowerCase())) continue;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      value === null
    ) {
      safe[key] = value;
    }
  }
  return safe;
}

async function requestZrExpress(
  path: string,
  timeoutMs: number,
  config?: ZrExpressConfig,
): Promise<unknown> {
  const { apiKey, tenantId } = getCredentials(config);
  const baseUrl = (config?.baseUrl ?? ZREXPRESS_BASE_URL).replace(/\/+$/, "");
  const fetchImpl = config?.fetchImpl ?? fetch;

  let response: Response;
  try {
    response = await fetchImpl(`${baseUrl}${path}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Api-Key": apiKey,
        "X-Tenant": tenantId,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    logger.warn({ path, errName: err instanceof Error ? err.name : "unknown" }, "ZR Express network request failed");
    throw new ZrExpressError({
      code: "network_error",
      httpStatus: 502,
      message: "Unable to reach ZR Express API.",
    });
  }

  const body = await parseJsonSafe(response);

  if (response.status === 401) {
    throw new ZrExpressError({
      code: "unauthorized",
      httpStatus: 502,
      upstreamStatus: 401,
      message: "ZR Express rejected the configured API credentials.",
    });
  }

  if (response.status === 403) {
    throw new ZrExpressError({
      code: "forbidden",
      httpStatus: 502,
      upstreamStatus: 403,
      message: "ZR Express denied access to this endpoint for the configured account.",
    });
  }

  if (response.status === 429) {
    const retryAfterSeconds = parseRetryAfter(response.headers.get("retry-after"));
    logger.warn({ path, retryAfterSeconds }, "ZR Express rate limit reached");
    throw new ZrExpressError({
      code: "rate_limited",
      httpStatus: 429,
      upstreamStatus: 429,
      retryAfterSeconds,
      message: "ZR Express rate limit reached. Please retry later.",
    });
  }

  if (!response.ok) {
    const detail =
      body && typeof body === "object" && "detail" in body && typeof body.detail === "string"
        ? body.detail
        : body && typeof body === "object" && "title" in body && typeof body.title === "string"
          ? body.title
          : `HTTP ${response.status}`;
    logger.warn({ path, status: response.status, detail }, "ZR Express upstream error");
    throw new ZrExpressError({
      code: "upstream_error",
      httpStatus: 502,
      upstreamStatus: response.status,
      message: `ZR Express API error: ${detail}`,
    });
  }

  return body;
}

export function summarizeZrExpressRates(raw: unknown): ZrExpressRatesSummary {
  if (!raw || typeof raw !== "object" || !("rates" in raw)) {
    throw new ZrExpressError({
      code: "invalid_response",
      httpStatus: 502,
      message: "Unexpected response format from ZR Express rates endpoint.",
    });
  }

  const rawRates = (raw as { rates: unknown }).rates;
  if (rawRates !== null && !Array.isArray(rawRates)) {
    throw new ZrExpressError({
      code: "invalid_response",
      httpStatus: 502,
      message: "Unexpected rates list format from ZR Express.",
    });
  }

  const items = Array.isArray(rawRates) ? rawRates : [];
  const deliveryTypeSet = new Set<string>();
  const territoryLevelSet = new Set<string>();

  const rates: ZrExpressTerritoryRateSummary[] = items.map((entry) => {
    const row = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
    const territoryId = typeof row.toTerritoryId === "string" ? row.toTerritoryId : "";
    const territoryCode = typeof row.toTerritoryCode === "number" ? row.toTerritoryCode : null;
    const territoryName = typeof row.toTerritoryName === "string" ? row.toTerritoryName : null;
    const territoryLevel = typeof row.toTerritoryLevel === "string" ? row.toTerritoryLevel : null;
    if (territoryLevel) territoryLevelSet.add(territoryLevel);

    const rawPrices = Array.isArray(row.deliveryPrices) ? row.deliveryPrices : [];
    const deliveryPrices: ZrExpressDeliveryPrice[] = [];
    const prices: Record<string, number> = {};

    for (const p of rawPrices) {
      if (!p || typeof p !== "object") continue;
      const priceObj = p as Record<string, unknown>;
      const deliveryType =
        typeof priceObj.deliveryType === "string" && priceObj.deliveryType.trim()
          ? priceObj.deliveryType.trim()
          : "unknown";
      const price = typeof priceObj.price === "number" ? priceObj.price : Number.NaN;
      if (!Number.isFinite(price)) continue;

      deliveryTypeSet.add(deliveryType);
      deliveryPrices.push({ deliveryType, price });
      prices[deliveryType] = price;
    }

    return {
      territoryId,
      territoryCode,
      territoryName,
      territoryLevel,
      prices,
      deliveryPrices,
    };
  });

  rates.sort((a, b) => {
    if (a.territoryCode !== null && b.territoryCode !== null) {
      return a.territoryCode - b.territoryCode;
    }
    if (a.territoryCode !== null) return -1;
    if (b.territoryCode !== null) return 1;
    return (a.territoryName ?? "").localeCompare(b.territoryName ?? "");
  });

  return {
    totalTerritories: rates.length,
    deliveryTypes: [...deliveryTypeSet].sort(),
    territoryLevels: [...territoryLevelSet].sort(),
    rates,
  };
}

/**
 * Verifies ZR Express authentication against GET /api/v1/users/profile.
 */
export async function testZrExpressAuth(
  config?: ZrExpressConfig,
): Promise<ZrExpressAuthTestResult> {
  const raw = await requestZrExpress("/api/v1/users/profile", AUTH_TIMEOUT_MS, config);
  return {
    authenticated: true,
    profile: extractSafeProfileFields(raw),
  };
}

/**
 * Retrieves all effective delivery rates via GET /api/v1/delivery-pricing/rates.
 */
export async function fetchZrExpressRates(
  config?: ZrExpressConfig,
): Promise<ZrExpressRatesSummary> {
  const raw = await requestZrExpress("/api/v1/delivery-pricing/rates", RATES_TIMEOUT_MS, config);
  return summarizeZrExpressRates(raw);
}
