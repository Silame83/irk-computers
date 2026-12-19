# I.R.K Computers API

Cloudflare Worker for Profile Makeover order creation.

## Endpoints

- `GET /health` — service health and whether D1 is bound.
- `POST /api/orders` — create or retrieve an idempotent pending order.

Example request:

```http
POST /api/orders
Content-Type: application/json
Idempotency-Key: 9e2c0d42-4d0e-4f0d-8b0c-8a6e0c9d2a11

{"product":"challenge"}
```

The server determines the price. Client-supplied prices are not accepted.
Allowed products:

- `challenge` — 9900 agorot (₪99)
- `personal` — 14900 agorot (₪149)

## Create D1

1. In Cloudflare Dashboard, open **Workers & Pages → D1 SQL Database**.
2. Create a database named `irk-computers-orders`.
3. Copy its database ID into `d1_databases[0].database_id` in this directory's `wrangler.jsonc`.
4. Apply migrations from the repository root using Wrangler, or use the D1 console to run `migrations/0001_create_orders.sql`.
5. Deploy this Worker from `workers/api` using Wrangler.

## Bind the Worker

The D1 binding must be named `DB`. Configure the production route/domain as `api.irk-computers.com` after the zone and Worker are ready.

## Security notes

- No cardholder data is stored.
- Prices are calculated server-side.
- CORS is restricted to the production website origins.
- Requests require a UUID `Idempotency-Key` to avoid duplicate orders.
- The API does not yet create payment sessions or mark orders paid. Payment status must only be updated by a verified payment-provider callback in a later implementation.
- Add Cloudflare rate limiting/WAF rules before public launch.
- Do not collect customer personal data until the privacy notice and retention policy are ready.
