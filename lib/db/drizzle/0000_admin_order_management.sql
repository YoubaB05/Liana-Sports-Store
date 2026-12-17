ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS stock_reserved boolean,
  ADD COLUMN IF NOT EXISTS return_confirmed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS returned_at timestamptz,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS order_status_history (
  id serial PRIMARY KEY,
  order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  previous_status text NOT NULL,
  new_status text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  admin_actor text NOT NULL DEFAULT 'Admin',
  reason text
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS orders_archived_created_idx
  ON orders (archived_at, created_at, id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS order_status_history_order_changed_idx
  ON order_status_history (order_id, changed_at, id);
