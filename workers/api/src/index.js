const PRODUCTS = Object.freeze({
  challenge: Object.freeze({ amountAgorot: 9900, name: "Challenge" }),
  personal: Object.freeze({ amountAgorot: 14900, name: "Personal" }),
});

const ALLOWED_ORIGINS = new Set([
  "https://irk-computers.com",
  "https://www.irk-computers.com",
]);

function corsHeaders(origin) {
  const headers = new Headers({
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key",
    "Access-Control-Max-Age": "86400",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return headers;
}

function json(data, status = 200, origin = null) {
  const headers = corsHeaders(origin);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  return new Response(JSON.stringify(data), { status, headers });
}

function isUuid(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function handleCreateOrder(request, env, origin) {
  if (!env.DB) {
    return json({ error: "service_not_configured", message: "Order storage is not configured yet." }, 503, origin);
  }

  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ error: "unsupported_media_type" }, 415, origin);
  }

  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (!isUuid(idempotencyKey)) {
    return json({ error: "invalid_idempotency_key" }, 400, origin);
  }

  // Enforce the body limit on actual bytes; Content-Length may be absent.
  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return json({ error: "invalid_request_body" }, 400, origin);
  }
  if (new TextEncoder().encode(rawBody).byteLength > 2048) {
    return json({ error: "payload_too_large" }, 413, origin);
  }

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: "invalid_json" }, 400, origin);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "invalid_request" }, 400, origin);
  }

  const product = body.product;
  if (typeof product !== "string" || !Object.hasOwn(PRODUCTS, product)) {
    return json({ error: "invalid_product", allowed_products: Object.keys(PRODUCTS) }, 400, origin);
  }

  const selected = PRODUCTS[product];
  const existing = await env.DB.prepare(
    "SELECT order_id, product, amount_agorot, currency, status, created_at FROM orders WHERE idempotency_key = ?"
  ).bind(idempotencyKey).first();

  if (existing) {
    if (existing.product !== product) {
      return json({ error: "idempotency_conflict" }, 409, origin);
    }
    return json({ order: existing, reused: true }, 200, origin);
  }

  const orderId = crypto.randomUUID();
  try {
    await env.DB.prepare(
      "INSERT INTO orders (order_id, idempotency_key, product, amount_agorot, currency, status) VALUES (?, ?, ?, ?, 'ILS', 'pending')"
    ).bind(orderId, idempotencyKey, product, selected.amountAgorot).run();
  } catch (error) {
    // A concurrent retry may have inserted the same idempotency key.
    const retry = await env.DB.prepare(
      "SELECT order_id, product, amount_agorot, currency, status, created_at FROM orders WHERE idempotency_key = ?"
    ).bind(idempotencyKey).first();
    if (retry && retry.product === product) {
      return json({ order: retry, reused: true }, 200, origin);
    }
    return json({ error: "order_creation_failed" }, 500, origin);
  }

  const order = await env.DB.prepare(
    "SELECT order_id, product, amount_agorot, currency, status, created_at FROM orders WHERE order_id = ?"
  ).bind(orderId).first();

  return json({ order, reused: false }, 201, origin);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return new Response(null, { status: 403, headers: corsHeaders(null) });
      }
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "origin_not_allowed" }, 403);
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ status: "ok", service: "irk-computers-api", storage_configured: Boolean(env.DB) }, 200, origin);
    }

    if (request.method === "POST" && url.pathname === "/api/orders") {
      return handleCreateOrder(request, env, origin);
    }

    return json({ error: "not_found" }, 404, origin);
  },
};
