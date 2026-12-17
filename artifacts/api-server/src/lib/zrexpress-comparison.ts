import type { ZrExpressRatesSummary, ZrExpressTerritoryRateSummary } from "./zrexpress";

export interface DbDeliveryRateRow {
  wilayaCode: string;
  wilaya: string;
  homeDeliveryDa: number;
  bureauDeliveryDa: number;
}

export type RateMatchStatus =
  | "exact"
  | "normalized"
  | "ambiguous"
  | "missing"
  | "needs_review";

export interface RateComparisonRow {
  wilayaCode: string;
  destination: string;
  currentHomeRate: number;
  zrHomeRate: number | null;
  homeDifference: number | null;
  currentStopDeskRate: number;
  zrPickupPointRate: number | null;
  stopDeskDifference: number | null;
  matchStatus: RateMatchStatus;
  matchedBy: "exact" | "normalized" | null;
  zrTerritoryId: string | null;
  zrTerritoryName: string | null;
  zrTerritoryCode: number | null;
  missingDeliveryTypes: Array<"home" | "pickup-point">;
  suspiciousReasons: string[];
}

export interface ZrCommuneRatesSummary {
  totalCommuneRecords: number;
  deliveryTypes: string[];
  withHomePrice: number;
  withPickupPointPrice: number;
  note: string;
}

export interface DeliveryRatesComparisonReport {
  summary: {
    dbTotal: number;
    zrTotalRecords: number;
    zrWilayaRecords: number;
    zrCommuneRecords: number;
    excludedUnknownRecords: number;
    matchedExact: number;
    matchedNormalized: number;
    ambiguous: number;
    missing: number;
    needsReview: number;
  };
  comparisons: RateComparisonRow[];
  unmatchedDbDestinations: Array<{ wilayaCode: string; destination: string }>;
  unmatchedZrWilayas: Array<{
    territoryId: string;
    territoryCode: number | null;
    territoryName: string | null;
  }>;
  duplicateNormalizedNames: Array<{
    normalizedName: string;
    territoryNames: string[];
  }>;
  missingDeliveryTypes: Array<{
    wilayaCode: string;
    destination: string;
    missing: Array<"home" | "pickup-point">;
  }>;
  suspiciousRates: Array<{
    wilayaCode: string;
    destination: string;
    reasons: string[];
    zrHomeRate: number | null;
    zrPickupPointRate: number | null;
  }>;
  communesSummary: ZrCommuneRatesSummary;
}

const KNOWN_SPELLING_ALIASES: Record<string, string> = {
  algiers: "alger",
  elmenia: "el meniaa",
  "el menia": "el meniaa",
  "el m ghaier": "el meghaier",
  "el mghaier": "el meghaier",
  "el meghair": "el meghaier",
  tamenrasset: "tamanrasset",
  "m sila": "msila",
};

const SUSPICIOUS_MIN_DELIVERY_PRICE_DA = 100;

export function normalizeTerritoryName(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’\-._/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return KNOWN_SPELLING_ALIASES[base] ?? base;
}

function isUnknownTerritory(entry: ZrExpressTerritoryRateSummary): boolean {
  const name = (entry.territoryName ?? "").trim().toLowerCase();
  const level = (entry.territoryLevel ?? "").trim().toLowerCase();
  return !name || name === "unknown" || level === "unknown";
}

function getSuspiciousReasons(
  zrHomeRate: number | null,
  zrPickupPointRate: number | null,
): string[] {
  const reasons: string[] = [];
  if (zrHomeRate !== null && zrHomeRate < SUSPICIOUS_MIN_DELIVERY_PRICE_DA) {
    reasons.push(`Suspicious home price: ${zrHomeRate} DA`);
  }
  if (zrPickupPointRate !== null && zrPickupPointRate < SUSPICIOUS_MIN_DELIVERY_PRICE_DA) {
    reasons.push(`Suspicious pickup-point price: ${zrPickupPointRate} DA`);
  }
  return reasons;
}

export function compareDeliveryRates(
  dbRates: DbDeliveryRateRow[],
  zrSummary: ZrExpressRatesSummary,
): DeliveryRatesComparisonReport {
  const zrWilayas: ZrExpressTerritoryRateSummary[] = [];
  const zrCommunes: ZrExpressTerritoryRateSummary[] = [];
  let excludedUnknownRecords = 0;

  for (const entry of zrSummary.rates) {
    if (isUnknownTerritory(entry)) {
      excludedUnknownRecords += 1;
      continue;
    }
    const level = (entry.territoryLevel ?? "").trim().toLowerCase();
    if (level === "wilaya") {
      zrWilayas.push(entry);
    } else if (level === "commune") {
      zrCommunes.push(entry);
    }
  }

  // Group ZR wilayas by normalized name and exact lowercase name
  const byExactLower = new Map<string, ZrExpressTerritoryRateSummary[]>();
  const byNormalized = new Map<string, ZrExpressTerritoryRateSummary[]>();

  for (const zr of zrWilayas) {
    const rawName = (zr.territoryName ?? "").trim();
    const exactKey = rawName.toLowerCase();
    const normKey = normalizeTerritoryName(rawName);

    const exactList = byExactLower.get(exactKey) ?? [];
    exactList.push(zr);
    byExactLower.set(exactKey, exactList);

    const normList = byNormalized.get(normKey) ?? [];
    normList.push(zr);
    byNormalized.set(normKey, normList);
  }

  const duplicateNormalizedNames = [...byNormalized.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([normalizedName, list]) => ({
      normalizedName,
      territoryNames: list.map((item) => item.territoryName ?? "").filter(Boolean),
    }));

  const matchedZrIds = new Set<string>();
  const comparisons: RateComparisonRow[] = [];

  for (const dbRow of dbRates) {
    const exactKey = dbRow.wilaya.trim().toLowerCase();
    const normKey = normalizeTerritoryName(dbRow.wilaya);

    const exactMatches = byExactLower.get(exactKey) ?? [];
    const normMatches = byNormalized.get(normKey) ?? [];

    let candidate: ZrExpressTerritoryRateSummary | null = null;
    let matchedBy: "exact" | "normalized" | null = null;
    let matchStatus: RateMatchStatus = "missing";
    const suspiciousReasons: string[] = [];

    if (normMatches.length > 1) {
      matchStatus = "ambiguous";
      suspiciousReasons.push(
        `Multiple ZR Express wilayas match "${dbRow.wilaya}" (${normMatches.map((m) => m.territoryName).join(", ")})`,
      );
    } else if (exactMatches.length === 1) {
      candidate = exactMatches[0];
      matchedBy = "exact";
      matchStatus = "exact";
    } else if (normMatches.length === 1) {
      candidate = normMatches[0];
      matchedBy = "normalized";
      matchStatus = "normalized";
    }

    if (candidate) {
      if (
        candidate.territoryCode !== null &&
        String(candidate.territoryCode).padStart(2, "0") !== dbRow.wilayaCode
      ) {
        matchStatus = "ambiguous";
        suspiciousReasons.push(
          `Territory code mismatch: DB ${dbRow.wilayaCode} vs ZR ${candidate.territoryCode}`,
        );
      } else {
        matchedZrIds.add(candidate.territoryId || `${candidate.territoryName}`);
      }
    }

    const zrHomeRate =
      candidate && typeof candidate.prices.home === "number" ? candidate.prices.home : null;
    const zrPickupPointRate =
      candidate && typeof candidate.prices["pickup-point"] === "number"
        ? candidate.prices["pickup-point"]
        : null;

    const missingDeliveryTypes: Array<"home" | "pickup-point"> = [];
    if (candidate) {
      if (zrHomeRate === null) missingDeliveryTypes.push("home");
      if (zrPickupPointRate === null) missingDeliveryTypes.push("pickup-point");
    }

    if (candidate && matchStatus !== "ambiguous") {
      const priceReasons = getSuspiciousReasons(zrHomeRate, zrPickupPointRate);
      if (priceReasons.length > 0) {
        suspiciousReasons.push(...priceReasons);
        matchStatus = "needs_review";
      }
    }

    comparisons.push({
      wilayaCode: dbRow.wilayaCode,
      destination: dbRow.wilaya,
      currentHomeRate: dbRow.homeDeliveryDa,
      zrHomeRate,
      homeDifference: zrHomeRate !== null ? zrHomeRate - dbRow.homeDeliveryDa : null,
      currentStopDeskRate: dbRow.bureauDeliveryDa,
      zrPickupPointRate,
      stopDeskDifference:
        zrPickupPointRate !== null ? zrPickupPointRate - dbRow.bureauDeliveryDa : null,
      matchStatus,
      matchedBy,
      zrTerritoryId: candidate?.territoryId ?? null,
      zrTerritoryName: candidate?.territoryName ?? null,
      zrTerritoryCode: candidate?.territoryCode ?? null,
      missingDeliveryTypes,
      suspiciousReasons,
    });
  }

  const unmatchedDbDestinations = comparisons
    .filter((c) => c.matchStatus === "missing")
    .map((c) => ({ wilayaCode: c.wilayaCode, destination: c.destination }));

  const unmatchedZrWilayas = zrWilayas
    .filter((zr) => !matchedZrIds.has(zr.territoryId || `${zr.territoryName}`))
    .map((zr) => ({
      territoryId: zr.territoryId,
      territoryCode: zr.territoryCode,
      territoryName: zr.territoryName,
    }));

  const missingDeliveryTypes = comparisons
    .filter((c) => c.missingDeliveryTypes.length > 0)
    .map((c) => ({
      wilayaCode: c.wilayaCode,
      destination: c.destination,
      missing: c.missingDeliveryTypes,
    }));

  const suspiciousRates = comparisons
    .filter((c) => c.suspiciousReasons.length > 0)
    .map((c) => ({
      wilayaCode: c.wilayaCode,
      destination: c.destination,
      reasons: c.suspiciousReasons,
      zrHomeRate: c.zrHomeRate,
      zrPickupPointRate: c.zrPickupPointRate,
    }));

  const communeDeliveryTypes = new Set<string>();
  let withHomePrice = 0;
  let withPickupPointPrice = 0;
  for (const c of zrCommunes) {
    for (const dt of Object.keys(c.prices)) communeDeliveryTypes.add(dt);
    if (typeof c.prices.home === "number") withHomePrice += 1;
    if (typeof c.prices["pickup-point"] === "number") withPickupPointPrice += 1;
  }

  const communesSummary: ZrCommuneRatesSummary = {
    totalCommuneRecords: zrCommunes.length,
    deliveryTypes: [...communeDeliveryTypes].sort(),
    withHomePrice,
    withPickupPointPrice,
    note:
      zrCommunes.length > 0
        ? `${zrCommunes.length} commune-level rate records are returned by ZR Express. Current checkout uses wilaya-level pricing with a free-text commune field; supporting commune-level pricing later would require a structured commune selector mapped to ZR territory IDs.`
        : "No commune-level rate records were returned.",
  };

  return {
    summary: {
      dbTotal: dbRates.length,
      zrTotalRecords: zrSummary.totalTerritories,
      zrWilayaRecords: zrWilayas.length,
      zrCommuneRecords: zrCommunes.length,
      excludedUnknownRecords,
      matchedExact: comparisons.filter((c) => c.matchStatus === "exact").length,
      matchedNormalized: comparisons.filter((c) => c.matchStatus === "normalized").length,
      ambiguous: comparisons.filter((c) => c.matchStatus === "ambiguous").length,
      missing: comparisons.filter((c) => c.matchStatus === "missing").length,
      needsReview: comparisons.filter((c) => c.matchStatus === "needs_review").length,
    },
    comparisons,
    unmatchedDbDestinations,
    unmatchedZrWilayas,
    duplicateNormalizedNames,
    missingDeliveryTypes,
    suspiciousRates,
    communesSummary,
  };
}
