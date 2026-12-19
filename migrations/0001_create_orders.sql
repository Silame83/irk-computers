-- Initial order storage for Profile Makeover.
-- Amounts are stored in agorot (minor units): ₪99 = 9900, ₪149 = 14900.
-- Never store payment-card data in this database.

CREATE TABLE IF NOT EXISTS orders (
  order_id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  product TEXT NOT NULL CHECK (product IN ('challenge', 'personal')),
  amount_agorot INTEGER NOT NULL CHECK (amount_agorot IN (9900, 14900)),
  currency TEXT NOT NULL DEFAULT 'ILS' CHECK (currency = 'ILS'),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'cancelled')),
  payment_provider TEXT,
  payment_reference TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
