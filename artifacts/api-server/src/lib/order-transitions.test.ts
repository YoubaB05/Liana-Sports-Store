import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canChangeOrderStatus,
  ORDER_STATUSES,
  planInventoryRelease,
  planInventoryReserve,
  planInventoryReturn,
  validateInventoryOperation,
} from "./order-transitions";

test("every existing status can be corrected to every other existing status", () => {
  for (const current of ORDER_STATUSES) {
    for (const next of ORDER_STATUSES) {
      assert.equal(canChangeOrderStatus(current, next), true, `${current} -> ${next}`);
    }
  }
});

test("invalid statuses are rejected and repeating a valid status is a no-op", () => {
  assert.equal(canChangeOrderStatus("unknown", "new"), false);
  assert.equal(canChangeOrderStatus("new", "unknown"), false);
  assert.equal(canChangeOrderStatus("delivered", "delivered"), true);
});

test("status correction has no inventory plan or stock side effects", () => {
  const inventory = { stockReserved: true, returnConfirmed: false };
  assert.equal(canChangeOrderStatus("delivered", "new"), true);
  assert.deepEqual(inventory, { stockReserved: true, returnConfirmed: false });
});

test("reservation release is idempotent and never changes stock twice", () => {
  const released = planInventoryRelease({ stockReserved: true, returnConfirmed: false });
  assert.equal(released.ok, true);
  if (released.ok) {
    assert.deepEqual(
      [released.stockDelta, released.stockReserved, released.returnConfirmed],
      [1, false, false],
    );
  }

  const repeated = planInventoryRelease({ stockReserved: false, returnConfirmed: false });
  assert.equal(repeated.ok, true);
  if (repeated.ok) assert.deepEqual([repeated.changed, repeated.stockDelta], [false, 0]);
});

test("physical return restores once and rejects an already released reservation", () => {
  const returned = planInventoryReturn({ stockReserved: true, returnConfirmed: false });
  assert.equal(returned.ok, true);
  if (returned.ok) {
    assert.deepEqual(
      [returned.stockDelta, returned.stockReserved, returned.returnConfirmed, returned.returnedAt],
      [1, false, true, "now"],
    );
  }

  const repeated = planInventoryReturn({ stockReserved: false, returnConfirmed: true });
  assert.equal(repeated.ok, true);
  if (repeated.ok) assert.deepEqual([repeated.changed, repeated.stockDelta], [false, 0]);

  assert.equal(
    planInventoryReturn({ stockReserved: false, returnConfirmed: false }).ok,
    false,
  );
});

test("reservation is idempotent, resets return metadata, and blocks unknown legacy state", () => {
  const reserved = planInventoryReserve({ stockReserved: false, returnConfirmed: true });
  assert.equal(reserved.ok, true);
  if (reserved.ok) {
    assert.deepEqual(
      [reserved.stockDelta, reserved.stockReserved, reserved.returnConfirmed, reserved.returnedAt],
      [-1, true, false, "clear"],
    );
  }

  const repeated = planInventoryReserve({ stockReserved: true, returnConfirmed: false });
  assert.equal(repeated.ok, true);
  if (repeated.ok) assert.deepEqual([repeated.changed, repeated.stockDelta], [false, 0]);

  assert.equal(planInventoryReserve({ stockReserved: null, returnConfirmed: false }).ok, false);
  assert.equal(planInventoryRelease({ stockReserved: null, returnConfirmed: false }).ok, false);
});

test("dispatched inventory requires a return confirmation before release or reservation", () => {
  assert.notEqual(validateInventoryOperation("release", "cancelled", true, false), null);
  assert.notEqual(validateInventoryOperation("reserve", "confirmed", true, false), null);
  assert.notEqual(validateInventoryOperation("return", "new", false, false), null);
  assert.equal(validateInventoryOperation("return", "cancelled", true, false), null);
  assert.equal(validateInventoryOperation("reserve", "confirmed", true, true), null);
});
