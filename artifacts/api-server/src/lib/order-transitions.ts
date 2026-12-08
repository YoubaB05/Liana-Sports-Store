export type InventoryOrderStatus =
  | "new"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "refused"
  | "cancelled";

export interface InventoryOrderState {
  status: InventoryOrderStatus;
  stockReserved: boolean;
  returnConfirmed: boolean;
}

export type InventoryAction = "none" | "restore" | "reserve";

const INVENTORY_ORDER_STATUSES = new Set<InventoryOrderStatus>([
  "new", "confirmed", "shipped", "delivered", "refused", "cancelled",
]);

export function isInventoryOrderStatus(status: string): status is InventoryOrderStatus {
  return INVENTORY_ORDER_STATUSES.has(status as InventoryOrderStatus);
}

export type OrderTransitionPlan =
  | { ok: false; error: string }
  | {
      ok: true;
      inventoryAction: InventoryAction;
      stockReserved: boolean;
      returnConfirmed: boolean;
      returnedAt: "preserve" | "clear" | "now";
    };

const VALID_TRANSITIONS: Record<InventoryOrderStatus, ReadonlySet<InventoryOrderStatus>> = {
  new: new Set(["confirmed", "cancelled"]),
  confirmed: new Set(["shipped", "cancelled"]),
  shipped: new Set(["delivered", "refused"]),
  delivered: new Set(),
  refused: new Set(["confirmed"]),
  cancelled: new Set(),
};

export function getValidNextStatuses(status: InventoryOrderStatus): InventoryOrderStatus[] {
  return [...VALID_TRANSITIONS[status]];
}

export function planOrderTransition(
  order: InventoryOrderState,
  nextStatus: InventoryOrderStatus,
  confirmReturn: boolean,
): OrderTransitionPlan {
  if (confirmReturn && nextStatus !== "refused") {
    return { ok: false, error: "Le retour physique ne peut être confirmé que pour une commande refusée." };
  }

  if (nextStatus !== order.status && !VALID_TRANSITIONS[order.status].has(nextStatus)) {
    return {
      ok: false,
      error: `Transition de statut invalide : ${order.status} → ${nextStatus}.`,
    };
  }

  if (confirmReturn) {
    if (order.returnConfirmed) {
      return {
        ok: true,
        inventoryAction: "none",
        stockReserved: order.stockReserved,
        returnConfirmed: true,
        returnedAt: "preserve",
      };
    }
    if (order.status !== "refused" || !order.stockReserved) {
      return { ok: false, error: "Le stock réservé est introuvable pour confirmer ce retour." };
    }
    return {
      ok: true,
      inventoryAction: "restore",
      stockReserved: false,
      returnConfirmed: true,
      returnedAt: "now",
    };
  }

  if (nextStatus === order.status) {
    return {
      ok: true,
      inventoryAction: "none",
      stockReserved: order.stockReserved,
      returnConfirmed: order.returnConfirmed,
      returnedAt: "preserve",
    };
  }

  if (nextStatus === "cancelled") {
    if (!order.stockReserved) {
      return { ok: false, error: "Le stock réservé est introuvable pour annuler cette commande." };
    }
    return {
      ok: true,
      inventoryAction: "restore",
      stockReserved: false,
      returnConfirmed: false,
      returnedAt: "clear",
    };
  }

  if (order.status === "refused" && nextStatus === "confirmed") {
    if (!order.returnConfirmed || order.stockReserved) {
      return { ok: false, error: "Confirmez d’abord le retour physique avant de rouvrir cette commande." };
    }
    return {
      ok: true,
      inventoryAction: "reserve",
      stockReserved: true,
      returnConfirmed: false,
      returnedAt: "clear",
    };
  }

  return {
    ok: true,
    inventoryAction: "none",
    stockReserved: order.stockReserved,
    returnConfirmed: order.returnConfirmed,
    returnedAt: "preserve",
  };
}
