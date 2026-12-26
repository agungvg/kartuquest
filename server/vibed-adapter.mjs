// KartuQuest → Vibed Cards API adapter (server-side only).
//
// The Vibed API key must never reach the browser. Run this behind your own
// backend (any Node host) and expose only your own authenticated routes to
// the KartuQuest client.
//
// Modes:
//   - No VIBED_API_KEY set  -> demo simulation shapes (livemode:false), so the
//     public demo works with zero credentials and zero money movement.
//   - vbd_test_… key        -> real Vibed sandbox (fake $1,000, dummy cards).
//   - vbd_live_… key        -> live. Card issue charges $20.10 and top-ups
//     charge amount + 3% from the prepaid API balance. Only enable after the
//     user has explicitly agreed to pay; re-read GET /pricing first.
//
// Docs: https://vibed.cards/developers/docs (checked 2026-12-26)
import crypto from "node:crypto";

const BASE = "https://vibed.cards/api/v1";

export function mode() {
  const key = process.env.VIBED_API_KEY || "";
  if (!key) return "simulation";
  if (key.startsWith("vbd_test_")) return "sandbox";
  if (key.startsWith("vbd_live_")) return "live";
  return "unknown-key-format";
}

async function call(path, { method = "GET", body, idempotencyKey } = {}) {
  const key = process.env.VIBED_API_KEY;
  if (!key) throw new Error("VIBED_API_KEY not set — adapter is in simulation mode");
  const res = await fetch(BASE + path, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Vibed ${method} ${path} -> ${res.status}`);
    err.status = res.status;
    err.data = data; // e.g. 402 INSUFFICIENT_BALANCE, 409 CARD_NOT_ACTIVE
    throw err;
  }
  return data;
}

/** Public pricing — no key needed. Always re-read before a live charge. */
export async function getPricing() {
  const res = await fetch(BASE + "/pricing");
  if (!res.ok) throw new Error(`Vibed pricing -> ${res.status}`);
  return res.json();
}

/** Issue a virtual card for one KartuQuest user. Phone required (standard card). */
export async function issueCard({ userId, email, name, phone }) {
  if (mode() === "simulation") {
    return {
      livemode: false, simulation: true,
      card: { id: `pp_test_demo_${Date.now().toString(36)}`, status: "active", type: "standard",
              wallet_method: "link", first_topup_min_usd: 10, client_ref: userId, activation_pending: true },
      charged_usd: 0,
    };
  }
  return call("/cards", {
    method: "POST",
    idempotencyKey: `kartuquest-card-${userId}`,
    body: { client_ref: userId, email, name, phone },
  });
}

/** Top up a card. First top-up >= $10, later >= $9. Answers 202 processing;
 *  completion arrives as the topup.completed webhook. */
export async function topupCard({ cardId, amountUsd, idempotencyKey }) {
  if (mode() === "simulation") {
    return { livemode: false, simulation: true, card_id: cardId, amount_usd: amountUsd, status: "processing", charged_usd: 0 };
  }
  return call(`/cards/${encodeURIComponent(cardId)}/topup`, {
    method: "POST",
    idempotencyKey: idempotencyKey || `kartuquest-topup-${cardId}-${Date.now()}`,
    body: { amount: amountUsd },
  });
}

export async function getCard(cardId) {
  if (mode() === "simulation") return { livemode: false, simulation: true, id: cardId, status: "active", activation_pending: false };
  return call(`/cards/${encodeURIComponent(cardId)}`);
}

export async function setFrozen(cardId, frozen) {
  if (mode() === "simulation") return { livemode: false, simulation: true, id: cardId, status: frozen ? "frozen" : "active" };
  return call(`/cards/${encodeURIComponent(cardId)}/${frozen ? "freeze" : "unfreeze"}`, { method: "POST", body: {} });
}

/** Apple Pay / Google Pay link. Fresh each time; show only to the cardholder. */
export async function walletCode(cardId) {
  if (mode() === "simulation") return { livemode: false, simulation: true, id: cardId, status: "link", wallet_link: null };
  return call(`/cards/${encodeURIComponent(cardId)}/wallet-code`, { method: "POST", body: {} });
}

/** Verify a Vibed webhook: hex HMAC-SHA256 of the raw body. */
export function verifyWebhook(rawBody, signatureHex) {
  const secret = process.env.VIBED_WEBHOOK_SECRET;
  if (!secret || !signatureHex) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signatureHex));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
