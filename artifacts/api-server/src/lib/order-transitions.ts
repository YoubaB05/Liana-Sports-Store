export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "shipped",
  "delivered",
  "refused",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface InventoryOrderState {
  stockReserved: boolean | null;
  returnConfirmed: boolean;
}

export type InventoryOperation = "release" | "return" | "reserve";

export type InventoryOperationPlan =
  | { ok: false; error: string }
  | {
      ok: true;
      changed: boolean;
      stockDelta: -1 | 0 | 1;
      stockReserved: boolean;
      returnConfirmed: boolean;
      returnedAt: "preserve" | "clear" | "now";
    };

export function isOrderStatus(status: string): status is OrderStatus {
  return ORDER_STATUSES.includes(status as OrderStatus);
}

export function canChangeOrderStatus(current: string, next: string): boolean {
  return isOrderStatus(current) && isOrderStatus(next);
}

export function validateInventoryOperation(
  operation: InventoryOperation,
  status: string,
  hasDispatched: boolean,
  returnConfirmed: boolean,
): string | null {
  if (!isOrderStatus(status)) return "Order status is invalid.";

  if (operation === "release" && hasDispatched && !returnConfirmed) {
    return "Confirm the physical return before releasing dispatched inventory.";
  }
  if (operation === "return" && !hasDispatched) {
    return "A physical return can only be confirmed for a dispatched order.";
  }
  if (operation === "reserve") {
    if (status !== "new" && status !== "confirmed") {
      return "Reopen the order as new or confirmed before reserving inventory.";
    }
    if (hasDispatched && !returnConfirmed) {
      return "Confirm the physical return before reserving inventory again.";
    }
  }

  return null;
}

function unknownInventoryState(): InventoryOperationPlan {
  return {
    ok: false,
    error: "Inventory state is unknown. Reconcile this order before changing stock.",
  };
}

export function planInventoryRelease(
  state: InventoryOrderState,
): InventoryOperationPlan {
  if (state.stockReserved === null) return unknownInventoryState();
  if (!state.stockReserved) {
    return {
      ok: true,
      changed: false,
      stockDelta: 0,
      stockReserved: false,
      returnConfirmed: state.returnConfirmed,
      returnedAt: "preserve",
    };
  }
  return {
    ok: true,
    changed: true,
    stockDelta: 1,
    stockReserved: false,
    returnConfirmed: state.returnConfirmed,
    returnedAt: "preserve",
  };
}

export function planInventoryReturn(
  state: InventoryOrderState,
): InventoryOperationPlan {
  if (state.stockReserved === null) return unknownInventoryState();
  if (state.returnConfirmed && !state.stockReserved) {
    return {
      ok: true,
      changed: false,
      stockDelta: 0,
      stockReserved: false,
      returnConfirmed: true,
      returnedAt: "preserve",
    };
  }
  if (!state.stockReserved) {
    return {
      ok: false,
      error: "Inventory was already released; a physical return cannot restore it again.",
    };
  }
  return {
    ok: true,
    changed: true,
    stockDelta: 1,
    stockReserved: false,
    returnConfirmed: true,
    returnedAt: "now",
  };
}

export function planInventoryReserve(
  state: InventoryOrderState,
): InventoryOperationPlan {
  if (state.stockReserved === null) return unknownInventoryState();
  if (state.stockReserved) {
    return {
      ok: true,
      changed: false,
      stockDelta: 0,
      stockReserved: true,
      returnConfirmed: state.returnConfirmed,
      returnedAt: "preserve",
    };
  }
  return {
    ok: true,
    changed: true,
    stockDelta: -1,
    stockReserved: true,
    returnConfirmed: false,
    returnedAt: "clear",
  };
}
