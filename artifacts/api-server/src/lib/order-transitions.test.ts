import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getValidNextStatuses,
  planOrderTransition,
  type InventoryOrderState,
} from "./order-transitions.ts";

const newOrder = (overrides: Partial<InventoryOrderState> = {}): InventoryOrderState => ({
  status: "new",
  stockReserved: true,
  returnConfirmed: false,
  ...overrides,
});

test("normal fulfillment transitions keep the original stock reservation", () => {
  const confirmed = planOrderTransition(newOrder(), "confirmed", false);
  assert.equal(confirmed.ok, true);
  if (confirmed.ok) assert.equal(confirmed.inventoryAction, "none");

  const shipped = planOrderTransition(newOrder({ status: "confirmed" }), "shipped", false);
  assert.equal(shipped.ok, true);
  if (shipped.ok) assert.deepEqual([shipped.inventoryAction, shipped.stockReserved], ["none", true]);
});

test("only valid forward transitions are allowed and cancelled is terminal", () => {
  assert.deepEqual(getValidNextStatuses("new"), ["confirmed", "cancelled"]);
  assert.deepEqual(getValidNextStatuses("confirmed"), ["shipped", "cancelled"]);
  assert.deepEqual(getValidNextStatuses("shipped"), ["delivered", "refused"]);
  assert.deepEqual(getValidNextStatuses("cancelled"), []);

  assert.equal(planOrderTransition(newOrder({ status: "cancelled", stockReserved: false }), "refused", false).ok, false);
  assert.equal(planOrderTransition(newOrder({ status: "shipped" }), "cancelled", false).ok, false);
});

test("cancellation restores reserved stock once; repeated updates cannot restore again", () => {
  const cancelled = planOrderTransition(newOrder(), "cancelled", false);
  assert.equal(cancelled.ok, true);
  if (cancelled.ok) {
    assert.deepEqual([cancelled.inventoryAction, cancelled.stockReserved, cancelled.returnConfirmed], ["restore", false, false]);
  }

  const repeated = planOrderTransition(newOrder({ status: "cancelled", stockReserved: false }), "cancelled", false);
  assert.equal(repeated.ok, true);
  if (repeated.ok) assert.equal(repeated.inventoryAction, "none");
});

test("refused shipments retain reservation until physical return confirmation", () => {
  const refused = planOrderTransition(newOrder({ status: "shipped" }), "refused", false);
  assert.equal(refused.ok, true);
  if (refused.ok) assert.deepEqual([refused.inventoryAction, refused.stockReserved], ["none", true]);

  const returned = planOrderTransition(newOrder({ status: "refused" }), "refused", true);
  assert.equal(returned.ok, true);
  if (returned.ok) {
    assert.deepEqual([returned.inventoryAction, returned.stockReserved, returned.returnConfirmed, returned.returnedAt], ["restore", false, true, "now"]);
  }

  const duplicate = planOrderTransition(
    newOrder({ status: "refused", stockReserved: false, returnConfirmed: true }),
    "refused",
    true,
  );
  assert.equal(duplicate.ok, true);
  if (duplicate.ok) assert.deepEqual([duplicate.inventoryAction, duplicate.returnConfirmed, duplicate.returnedAt], ["none", true, "preserve"]);
});

test("return confirmation is rejected for cancelled or inconsistently released orders", () => {
  assert.equal(
    planOrderTransition(newOrder({ status: "cancelled", stockReserved: false }), "cancelled", true).ok,
    false,
  );
  assert.equal(
    planOrderTransition(newOrder({ status: "refused", stockReserved: false }), "refused", true).ok,
    false,
  );
});

test("reopening a refused order reserves stock again only after confirmed return", () => {
  const refused = newOrder({ status: "refused", stockReserved: false, returnConfirmed: true });
  const reopened = planOrderTransition(refused, "confirmed", false);
  assert.equal(reopened.ok, true);
  if (reopened.ok) {
    assert.deepEqual([reopened.inventoryAction, reopened.stockReserved, reopened.returnConfirmed, reopened.returnedAt], ["reserve", true, false, "clear"]);
  }
  assert.equal(
    planOrderTransition(newOrder({ status: "refused" }), "confirmed", false).ok,
    false,
  );
});

test("concurrent duplicate return confirmations restore stock once after the order lock serializes reads", async () => {
  let current = newOrder({ status: "refused" });
  let restoredUnits = 0;
  let lock = Promise.resolve();

  const confirm = async () => {
    let release!: () => void;
    const previous = lock;
    lock = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    try {
      const plan = planOrderTransition(current, "refused", true);
      assert.equal(plan.ok, true);
      if (plan.ok) {
        if (plan.inventoryAction === "restore") restoredUnits += 3;
        current = { ...current, stockReserved: plan.stockReserved, returnConfirmed: plan.returnConfirmed };
      }
    } finally {
      release();
    }
  };

  await Promise.all([confirm(), confirm()]);
  assert.equal(restoredUnits, 3);
  assert.deepEqual([current.stockReserved, current.returnConfirmed], [false, true]);
});
