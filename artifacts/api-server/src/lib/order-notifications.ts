import type { Order } from "@workspace/db";
import { logger } from "./logger";

export type OrderNotificationChannel = "telegram" | "whatsapp";

export interface OrderNotificationHandler {
  channel: OrderNotificationChannel;
  onOrderCreated: (order: Order) => Promise<void>;
}

const notificationHandlers: OrderNotificationHandler[] = [];

/**
 * Registers an async notification handler (e.g. Telegram bot or WhatsApp Cloud API)
 * to run after a new order is saved to PostgreSQL.
 */
export function registerOrderNotificationHandler(
  handler: OrderNotificationHandler,
): void {
  notificationHandlers.push(handler);
}

/**
 * Invokes all registered notification handlers in a non-blocking, fail-safe manner.
 * Future Telegram/WhatsApp integrations can register via `registerOrderNotificationHandler`
 * without altering the order-creation route or database transaction.
 */
export async function notifyOrderCreated(order: Order): Promise<void> {
  if (notificationHandlers.length === 0) {
    logger.debug(
      { orderNumber: order.orderNumber },
      "Order saved; no external notification channels configured yet",
    );
    return;
  }

  await Promise.allSettled(
    notificationHandlers.map(async ({ channel, onOrderCreated }) => {
      try {
        await onOrderCreated(order);
      } catch (err) {
        logger.error(
          { err, channel, orderNumber: order.orderNumber },
          "Order notification handler failed",
        );
      }
    }),
  );
}
