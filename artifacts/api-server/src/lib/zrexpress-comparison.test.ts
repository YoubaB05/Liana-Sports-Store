import assert from "node:assert/strict";
import { test } from "node:test";
import type { ZrExpressRatesSummary } from "./zrexpress";
import {
  compareDeliveryRates,
  type DbDeliveryRateRow,
} from "./zrexpress-comparison";

function makeSummary(
  entries: Array<{
    territoryId: string;
    territoryCode: number | null;
    territoryName: string | null;
    territoryLevel: string | null;
    prices: Record<string, number>;
  }>,
): ZrExpressRatesSummary {
  return {
    totalTerritories: entries.length,
    deliveryTypes: ["home", "pickup-point", "return"],
    territoryLevels: ["wilaya", "commune"],
    rates: entries.map((e) => ({
      ...e,
      deliveryPrices: Object.entries(e.prices).map(([deliveryType, price]) => ({
        deliveryType,
        price,
      })),
    })),
  };
}

test("exact and normalized matching, ignoring return price, and separating communes/Unknown", () => {
  const dbRates: DbDeliveryRateRow[] = [
    { wilayaCode: "16", wilaya: "Alger", homeDeliveryDa: 500, bureauDeliveryDa: 400 },
    { wilayaCode: "06", wilaya: "Béjaïa", homeDeliveryDa: 700, bureauDeliveryDa: 550 },
    { wilayaCode: "28", wilaya: "M'Sila", homeDeliveryDa: 700, bureauDeliveryDa: 550 },
    { wilayaCode: "58", wilaya: "El Meniaa", homeDeliveryDa: 700, bureauDeliveryDa: 550 },
  ];
  const dbSnapshot = JSON.stringify(dbRates);

  const zr = makeSummary([
    {
      territoryId: "id-16",
      territoryCode: 16,
      territoryName: "Alger",
      territoryLevel: "wilaya",
      prices: { home: 550, "pickup-point": 350, return: 200 },
    },
    {
      territoryId: "id-06",
      territoryCode: 6,
      territoryName: "bejaia",
      territoryLevel: "wilaya",
      prices: { home: 750, "pickup-point": 500, return: 250 },
    },
    {
      territoryId: "id-28",
      territoryCode: 28,
      territoryName: "Msila",
      territoryLevel: "wilaya",
      prices: { home: 800, "pickup-point": 550 },
    },
    {
      territoryId: "id-58",
      territoryCode: 58,
      territoryName: "El Menia",
      territoryLevel: "wilaya",
      prices: { home: 1200, "pickup-point": 800 },
    },
    // Commune should NOT match wilaya DB rows
    {
      territoryId: "id-commune-1",
      territoryCode: null,
      territoryName: "Alger Centre",
      territoryLevel: "commune",
      prices: { home: 400, "pickup-point": 300 },
    },
    // Unknown should be excluded
    {
      territoryId: "id-unknown",
      territoryCode: null,
      territoryName: "Unknown",
      territoryLevel: "unknown",
      prices: { home: 999 },
    },
  ]);

  const report = compareDeliveryRates(dbRates, zr);

  // Ensure input DB rows were never mutated
  assert.equal(JSON.stringify(dbRates), dbSnapshot);

  assert.equal(report.summary.dbTotal, 4);
  assert.equal(report.summary.zrWilayaRecords, 4);
  assert.equal(report.summary.zrCommuneRecords, 1);
  assert.equal(report.summary.excludedUnknownRecords, 1);
  assert.equal(report.summary.matchedExact, 1);
  assert.equal(report.summary.matchedNormalized, 3);

  const alger = report.comparisons[0];
  assert.equal(alger.matchStatus, "exact");
  assert.equal(alger.zrHomeRate, 550);
  assert.equal(alger.homeDifference, 50);
  assert.equal(alger.zrPickupPointRate, 350);
  assert.equal(alger.stopDeskDifference, -50);

  const bejaia = report.comparisons[1];
  assert.equal(bejaia.matchStatus, "normalized");
  assert.equal(bejaia.zrHomeRate, 750);

  assert.equal(report.communesSummary.totalCommuneRecords, 1);
  assert.equal(report.communesSummary.withHomePrice, 1);
  assert.equal(report.communesSummary.withPickupPointPrice, 1);
});

test("flags ambiguous duplicate normalized names, missing destinations, missing delivery types, and suspicious 10 DA pickup-point", () => {
  const dbRates: DbDeliveryRateRow[] = [
    { wilayaCode: "31", wilaya: "Oran", homeDeliveryDa: 700, bureauDeliveryDa: 550 },
    { wilayaCode: "11", wilaya: "Tamanrasset", homeDeliveryDa: 700, bureauDeliveryDa: 550 },
    { wilayaCode: "37", wilaya: "Tindouf", homeDeliveryDa: 700, bureauDeliveryDa: 550 },
    { wilayaCode: "25", wilaya: "Constantine", homeDeliveryDa: 700, bureauDeliveryDa: 550 },
  ];

  const zr = makeSummary([
    // Suspicious 10 DA pickup-point
    {
      territoryId: "id-31",
      territoryCode: 31,
      territoryName: "Oran",
      territoryLevel: "wilaya",
      prices: { home: 700, "pickup-point": 10 },
    },
    // Duplicate normalized name -> ambiguous
    {
      territoryId: "id-11-a",
      territoryCode: 11,
      territoryName: "Tamanrasset",
      territoryLevel: "wilaya",
      prices: { home: 1200 },
    },
    {
      territoryId: "id-11-b",
      territoryCode: 11,
      territoryName: "Tamenrasset",
      territoryLevel: "wilaya",
      prices: { home: 1300 },
    },
    // Missing pickup-point delivery type
    {
      territoryId: "id-25",
      territoryCode: 25,
      territoryName: "Constantine",
      territoryLevel: "wilaya",
      prices: { home: 650 },
    },
    // Extra ZR wilaya not in DB
    {
      territoryId: "id-99",
      territoryCode: 99,
      territoryName: "Test Territory",
      territoryLevel: "wilaya",
      prices: { home: 500 },
    },
  ]);

  const report = compareDeliveryRates(dbRates, zr);

  const oran = report.comparisons.find((c) => c.wilayaCode === "31")!;
  assert.equal(oran.matchStatus, "needs_review");
  assert.equal(oran.zrPickupPointRate, 10);
  assert.equal(oran.suspiciousReasons.length, 1);

  const tamanrasset = report.comparisons.find((c) => c.wilayaCode === "11")!;
  assert.equal(tamanrasset.matchStatus, "ambiguous");

  const tindouf = report.comparisons.find((c) => c.wilayaCode === "37")!;
  assert.equal(tindouf.matchStatus, "missing");
  assert.equal(tindouf.zrHomeRate, null);
  assert.equal(tindouf.zrPickupPointRate, null);

  const constantine = report.comparisons.find((c) => c.wilayaCode === "25")!;
  assert.equal(constantine.matchStatus, "exact");
  assert.equal(constantine.zrPickupPointRate, null);
  assert.deepEqual(constantine.missingDeliveryTypes, ["pickup-point"]);

  assert.equal(report.unmatchedDbDestinations.length, 1);
  assert.equal(report.unmatchedDbDestinations[0].wilayaCode, "37");
  assert.equal(report.unmatchedZrWilayas.length, 3);
  assert.ok(report.unmatchedZrWilayas.some((w) => w.territoryName === "Test Territory"));
  assert.equal(report.duplicateNormalizedNames.length, 1);
  assert.equal(report.suspiciousRates.length, 2); // Oran (10 DA) + Tamanrasset (ambiguous)
});
