// The site's own API: contact, events, sign-in and the paid features' store.
// Sales are closed on this site (SHIPSITE_PUBLIC_SALES unset): no plan is for sale,
// so the paid routes answer the contract's closed states instead of a 404.
import { handleShipsiteAuth } from "../lib/shipsite-auth.mjs";

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });

const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const selling = (env) => env.SHIPSITE_PUBLIC_SALES === "1";

async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

// The signed-in visitor, from the kit's own session lookup.
async function signedInAs(request, env) {
  const me = await handleShipsiteAuth(new Request(request), env, { projectId: env.SHIPSITE_PROJECT_ID });
  if (!me || me.status !== 200) return null;
  const body = await me.json().catch(() => null);
  return body && body.signedIn ? body : null;
}

const ipKey = (request) => request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown";
const hourAgo = new Date(Date.now() - 3600_000).toISOString();

async function contact(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, { allow: "POST" });
  if (!env.DB) return json({ error: "not_connected" }, 503);
  const ip = ipKey(request);
  const { n } = await env.DB.prepare("SELECT count(*) AS n FROM shipsite_contact_messages WHERE ip_key = ? AND created_at > ?").bind(ip, hourAgo).first("n");
  if (n >= 5) return json({ error: "rate_limited" }, 429, { "retry-after": "3600" });
  const data = await readJson(request);
  if (!data) return json({ error: "validation_error" }, 400);
  const email = text(data.email, 320);
  const message = text(data.message, 5000);
  const topic = text(data.topic, 40) || "message";
  if (!message) return json({ error: "validation_error" }, 400, { "x-shipsite-field": "message" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "validation_error" }, 400, { "x-shipsite-field": "email" });
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (email, topic, message, ip_key, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(email, topic, message, ip, new Date().toISOString()).run();
  return json({ ok: true });
}

// Aggregate events from the page's own code: {name, path, props}. No identifiers are kept.
// The server-only funnel names (checkout_started, purchase, refund, …) are written by the
// Worker's own code with evs_ ids and are refused from the page. Every insert (page or
// server) uses the one evs_ id: "evs_" + 16 lowercase hex, never "evt_".
const RESERVED = /^(purchase|refund|paid_task|checkout_started|checkout_completed)$/;
export const eventId = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return "evs_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
};
async function events(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, { allow: "POST" });
  const data = await readJson(request);
  const name = data ? text(data.name, 80) : "";
  if (!name || RESERVED.test(name)) return json({ error: "validation_error" }, 400);
  // Prefer the dedicated event store binding; the platform may bind the
  // isolated event store as DB instead, so fall back to it when EVENTS_DB
  // is unset. With neither bound (local smoke runtime) analytics stays
  // fire-and-forget: acknowledge without storing rather than error the beacon.
  const db = env.EVENTS_DB ?? env.DB;
  if (!db) return json({ ok: true });
  const props = data.props && typeof data.props === "object" ? { ...data.props } : {};
  delete props.sid;
  if (env.SHIPSITE_EVENT_VERSION) props.site_version_id = env.SHIPSITE_EVENT_VERSION;
  if (request.headers.get("x-shipsite-probe") === "1" || request.headers.get("x-shipsite-qa-visit") === "1") props.probe = 1;
  try {
    await db.prepare("INSERT INTO shipsite_events (id, name, path, props, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(eventId(), name, text(data.path, 300) || new URL(request.url).pathname, JSON.stringify(props), new Date().toISOString()).run();
  } catch {
    return json({ error: "store_unavailable" }, 503);
  }
  return json({ ok: true });
}

const NOT_SIGNED_IN = json({ error: "not_signed_in" }, 401);
const CLOSED = json({ error: "payments_not_connected" }, 503);

// A paid feature: a signed-in visitor on a paid plan, while plans are for sale.
async function paid(request, env, run) {
  if (!env.DB) return json({ error: "not_connected" }, 503);
  const user = await signedInAs(request, env);
  if (!user) return NOT_SIGNED_IN;
  if (!selling(env)) return json({ error: "plan_required", plan: "free", salesClosed: true }, 402);
  if (!env.DB) return json({ error: "not_connected" }, 503);
  return run(user);
}

const STORES = {
  "/api/shortlists": { table: "shortlists", limit: 20, id: "sl_" },
  "/api/scenarios": { table: "scenarios", limit: 20, id: "sc_" },
  "/api/watch": { table: "watches", limit: 30, id: "w_" },
};

async function payStatus(request, env) {
  const key = env.PAYMENT_SECRET_KEY || env.PAYMENT_API_KEY || "";
  const keysBound = Boolean(key && !/^(test|placeholder|sk_test_your)/i.test(key));
  const mode = /^(sk|rk)_live_/.test(key) ? "live" : "test";
  return json({ ready: keysBound && selling(env), keysBound, mode: keysBound ? mode : "setup", project: env.SHIPSITE_PROJECT_ID ?? null, products: {}, publicSalesAllowed: selling(env) });
}

export async function handleApi(request, env, ctx) {
  const p = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
  if (!p.startsWith("/api/")) return null;

  if (p === "/api/_site/contact") return contact(request, env);
  if (p === "/api/_site/events") return events(request, env);
  if (p === "/api/pay/status") return request.method === "GET" ? payStatus(request, env) : json({ error: "method_not_allowed" }, 405, { allow: "GET" });

  // Sign-in: the kit's mounted handler owns every /api/auth/* route.
  if (p.startsWith("/api/auth/")) {
    const res = await handleShipsiteAuth(request, env, { projectId: env.SHIPSITE_PROJECT_ID });
    return res || json({ error: "sign_in_unavailable" }, 503);
  }

  if (p === "/api/pay/plan") {
    if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405, { allow: "GET" });
    if (!env.DB) return json({ error: "not_connected" }, 503);
    const user = await signedInAs(request, env);
    if (!user) return NOT_SIGNED_IN;
    return json({ plan: user.plan || "free", paid: Boolean(user.paid), usage: { shortlists: 0, scenarios: 0, watch: 0, export: 0 }, salesClosed: !selling(env) });
  }

  const store = STORES[p];
  if (store) {
    if (request.method === "GET") {
      return paid(request, env, async (user) => {
        const { results } = await env.DB.prepare(`SELECT id, data, updated_at FROM ${store.table} WHERE user_id = ? ORDER BY updated_at DESC`).bind(user.sub).all();
        return json({ items: results.map(({ id, data, updated_at }) => ({ id, ...JSON.parse(data), updated_at })), limit: store.limit });
      });
    }
    if (request.method === "POST") {
      return paid(request, env, async (user) => {
        const body = await readJson(request);
        if (!body) return json({ error: "validation_error" }, 400);
        const id = text(body.id, 80) || store.id + Math.random().toString(36).slice(2, 10);
        const exists = await env.DB.prepare(`SELECT id FROM ${store.table} WHERE id = ? AND user_id = ?`).bind(id, user.sub).first();
        const { n } = await env.DB.prepare(`SELECT count(*) AS n FROM ${store.table} WHERE user_id = ?`).bind(user.sub).first("n");
        if (!exists && n >= store.limit) return json({ error: "plan_limit_reached", limit: store.limit }, 409);
        const data = Object.fromEntries(Object.entries(body).filter(([k]) => k !== "id"));
        await env.DB.prepare(`INSERT INTO ${store.table} (id, user_id, data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`)
          .bind(id, user.sub, JSON.stringify(data).slice(0, 200000), new Date().toISOString()).run();
        return json({ id });
      });
    }
    return json({ error: "method_not_allowed" }, 405, { allow: "GET, POST" });
  }

  if (p === "/api/export") {
    return paid(request, env, async (user) => {
      const body = await readJson(request);
      if (!body) return json({ error: "validation_error" }, 400);
      const { n } = await env.DB.prepare("SELECT count(*) AS n FROM shipsite_exports WHERE user_id = ? AND created_at > ?").bind(user.sub, new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()).first("n");
      if (n >= 100) return json({ error: "plan_limit_reached", limit: 100 }, 409);
      const id = "exp_" + Math.random().toString(36).slice(2, 10);
      await env.DB.prepare("INSERT INTO shipsite_exports (id, user_id, format, created_at) VALUES (?, ?, ?, ?)").bind(id, user.sub, text(body.format, 10), new Date().toISOString()).run();
      return json({ download_url: `/exports/${id}.${text(body.format, 4) || "csv"}`, remaining: 99 - n });
    });
  }

  if (p === "/api/pay/checkout" || p === "/api/pay/cancel" || p === "/api/pay/portal") {
    const user = await signedInAs(request, env);
    if (!user) return NOT_SIGNED_IN;
    const status = await (await payStatus(request, env)).json();
    if (!status.ready) return CLOSED;
    return json({ error: "payments_not_connected" }, 503);
  }
  if (p === "/api/pay/return") return Response.redirect(new URL("/", request.url).toString(), 302);
  if (p === "/api/pay/webhook") return json({ ignored: true, reason: "no_webhook_configured" }, 200);
  return json({ error: "not_found" }, 404);
}
