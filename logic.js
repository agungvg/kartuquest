// KartuQuest core logic — pure, testable in Node and browser.
(function (global) {
  "use strict";

  // Vibed Cards API public pricing (vibed.cards/developers/docs, checked 2026-12-26).
  // Live values must be re-read from GET /api/v1/pricing before any real charge.
  const VIBED_PRICING = {
    cardIssueUsd: 20.1,
    topupFeePercent: 3,
    topupFixedFeeUsd: 0,
    firstTopupMinUsd: 10,
    topupMinUsd: 9,
    onlineCard: { cardIssueUsd: 10.05, topupFeePercent: 3.8, topupFixedFeeUsd: 0.1, topupMinUsd: 5 },
    partnerFeeMaxPercent: 3,
  };

  const ENVELOPES = ["Food", "Transport", "Games", "Shopping"];

  const MISSIONS = [
    { id: "kopi", emoji: "☕", title: "Kopi susu before work", place: "Warung kopi, Jakarta", envelope: "Food", amount: 3, xp: 40, tag: "Daily fuel" },
    { id: "ojek", emoji: "🛵", title: "Ojek ride across town", place: "Ride-hailing app", envelope: "Transport", amount: 4, xp: 40, tag: "Skip the macet" },
    { id: "gamepass", emoji: "🎮", title: "Game pass top-up", place: "Mobile game store", envelope: "Games", amount: 6, xp: 60, tag: "Ranked weekend" },
    { id: "nasi", emoji: "🍛", title: "Nasi padang lunch", place: "Rumah makan", envelope: "Food", amount: 5, xp: 50, tag: "Rendang day" },
    { id: "krl", emoji: "🚆", title: "KRL commuter week", place: "Transit card", envelope: "Transport", amount: 7, xp: 70, tag: "Commuter arc" },
    { id: "skin", emoji: "✨", title: "Limited hero skin", place: "In-game shop", envelope: "Games", amount: 9, xp: 90, tag: "FOMO check" },
    { id: "sneakers", emoji: "👟", title: "Sneaker drop deposit", place: "Online store", envelope: "Shopping", amount: 12, xp: 110, tag: "Big swipe" },
    { id: "boba", emoji: "🧋", title: "Boba for the squad", place: "Tea shop", envelope: "Food", amount: 6, xp: 55, tag: "Treat friends" },
    { id: "tol", emoji: "🛣️", title: "Toll + parking day", place: "E-toll top-up", envelope: "Transport", amount: 5, xp: 45, tag: "Road day" },
    { id: "concert", emoji: "🎟️", title: "Indie gig ticket", place: "Ticket platform", envelope: "Shopping", amount: 11, xp: 100, tag: "Live music" },
    { id: "dlc", emoji: "🕹️", title: "Indie game DLC", place: "Game library", envelope: "Games", amount: 8, xp: 75, tag: "Backlog +1" },
    { id: "market", emoji: "🧺", title: "Weekend market run", place: "Pasar pagi", envelope: "Shopping", amount: 10, xp: 85, tag: "Fresh haul" },
  ];

  const SKINS = [
    { id: "warung", name: "Warung Classic", rarity: "Common", weight: 46, color: "#f4b942", ink: "#3a2a05", motif: "☕" },
    { id: "ojek", name: "Ojek Green Rush", rarity: "Common", weight: 30, color: "#1faa72", ink: "#eafff5", motif: "🛵" },
    { id: "senja", name: "Senja Jakarta", rarity: "Rare", weight: 14, color: "#ff6b4a", ink: "#fff3ec", motif: "🌇" },
    { id: "batik", name: "Batik Circuit", rarity: "Rare", weight: 6, color: "#146c94", ink: "#e8f7ff", motif: "◆" },
    { id: "garuda", name: "Garuda Gold", rarity: "Epic", weight: 3, color: "#c9920e", ink: "#fff8e1", motif: "🦅" },
    { id: "solana", name: "Solana Sunrise", rarity: "Legendary", weight: 1, color: "#123332", ink: "#7ef0c1", motif: "◎" },
  ];

  function round2(n) { return Math.round(n * 100) / 100; }

  function createState(budgetUsd) {
    return {
      budgetUsd: budgetUsd == null ? 50 : budgetUsd,
      index: 0,
      spentUsd: 0,
      savedUsd: 0,
      xp: 0,
      coins: 0,
      envelopes: { Food: 0, Transport: 0, Games: 0, Shopping: 0 },
      decisions: [],
      packs: 0,
      collection: [],
      streak: 1,
    };
  }

  // direction: "spend" (swipe right, allocate to virtual-card envelope) | "save" (swipe left)
  function applySwipe(state, mission, direction) {
    if (!mission) return { ok: false, error: "NO_MISSION" };
    if (direction !== "spend" && direction !== "save") return { ok: false, error: "BAD_DIRECTION" };
    if (state.decisions.some((d) => d.id === mission.id)) return { ok: false, error: "ALREADY_DECIDED" };
    if (direction === "spend" && state.spentUsd + mission.amount > state.budgetUsd) {
      return { ok: false, error: "OVER_BUDGET", remainingUsd: round2(state.budgetUsd - state.spentUsd) };
    }
    const next = JSON.parse(JSON.stringify(state));
    next.index += 1;
    if (direction === "spend") {
      next.spentUsd = round2(next.spentUsd + mission.amount);
      next.envelopes[mission.envelope] = round2(next.envelopes[mission.envelope] + mission.amount);
      next.xp += mission.xp;
      next.coins += Math.max(1, Math.round(mission.amount));
    } else {
      next.savedUsd = round2(next.savedUsd + mission.amount);
      next.xp += 25;
      next.coins += 2;
    }
    next.decisions.push({ id: mission.id, direction, amount: mission.amount, envelope: mission.envelope });
    // One collectible pack every 6 decisions — the loop that brings users back daily.
    if (next.decisions.length % 6 === 0) next.packs += 1;
    return { ok: true, state: next };
  }

  function rollSkin(rng) {
    const r = (rng || Math.random)();
    const total = SKINS.reduce((s, x) => s + x.weight, 0);
    let acc = 0;
    for (const skin of SKINS) {
      acc += skin.weight / total;
      if (r < acc) return skin;
    }
    return SKINS[0];
  }

  function openPack(state, rng) {
    if (state.packs <= 0) return { ok: false, error: "NO_PACKS" };
    const skin = rollSkin(rng);
    const next = JSON.parse(JSON.stringify(state));
    next.packs -= 1;
    const owned = next.collection.includes(skin.id);
    if (!owned) next.collection.push(skin.id);
    else next.coins += 15; // duplicate converts to coins, never a dead pull
    return { ok: true, state: next, skin, duplicate: owned };
  }

  function tierFor(xp) {
    if (xp >= 700) return "Garuda";
    if (xp >= 450) return "Senja";
    if (xp >= 250) return "Rush";
    if (xp >= 100) return "Warung";
    return "Newcomer";
  }

  // Exact Vibed top-up quote. Returns error instead of a quote below the minimums.
  function quoteTopup(amountUsd, isFirstTopup) {
    const amount = Number(amountUsd);
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "BAD_AMOUNT" };
    const min = isFirstTopup ? VIBED_PRICING.firstTopupMinUsd : VIBED_PRICING.topupMinUsd;
    if (amount < min) return { ok: false, error: "BELOW_MINIMUM", minUsd: min };
    const fee = round2((amount * VIBED_PRICING.topupFeePercent) / 100 + VIBED_PRICING.topupFixedFeeUsd);
    return {
      ok: true,
      amountUsd: round2(amount),
      feeUsd: fee,
      chargedUsd: round2(amount + fee),
      cardGetsUsd: round2(amount),
      note: "Card receives the full amount; the 3% fee is charged on top (Vibed Cards API pricing).",
    };
  }

  function quoteNewCard(firstTopupUsd) {
    const topup = quoteTopup(firstTopupUsd, true);
    if (!topup.ok) return topup;
    return {
      ok: true,
      cardIssueUsd: VIBED_PRICING.cardIssueUsd,
      firstTopup: topup,
      totalChargedUsd: round2(VIBED_PRICING.cardIssueUsd + topup.chargedUsd),
    };
  }

  // Local DEMO simulation of the Vibed sandbox shape. This is NOT a Vibed sandbox
  // call and issues nothing real: ids are pp_test_demo_*, livemode is false, and
  // the UI labels it as simulation until a real sandbox key exists.
  function simulateIssueCard(clientRef, nowMs) {
    const stamp = (nowMs || Date.now()).toString(36);
    return {
      livemode: false,
      simulation: true,
      card: {
        id: "pp_test_demo_" + stamp,
        status: "active",
        type: "standard",
        wallet_method: "link",
        first_topup_min_usd: VIBED_PRICING.firstTopupMinUsd,
        client_ref: clientRef || "guest",
        activation_pending: true,
        last4: "4242",
        balance_usd: 0,
      },
      charged_usd: 0,
      note: "Demo simulation only — no card issued, no USDC moved. Real flow: POST /api/v1/cards with a Vibed sandbox key (vbd_test_) from the server.",
    };
  }

  function simulateTopup(card, amountUsd) {
    const isFirst = !card || !(card.balance_usd > 0);
    const quote = quoteTopup(amountUsd, isFirst);
    if (!quote.ok) return quote;
    return {
      ok: true,
      livemode: false,
      simulation: true,
      card_id: card ? card.id : null,
      amount_usd: quote.amountUsd,
      charged_usd: 0,
      would_charge_usd: quote.chargedUsd,
      status: "processing",
      note: "Demo simulation — in Vibed sandbox this answers 202 processing and lands with a topup.completed webhook.",
    };
  }

  const api = {
    VIBED_PRICING, ENVELOPES, MISSIONS, SKINS,
    createState, applySwipe, rollSkin, openPack, tierFor,
    quoteTopup, quoteNewCard, simulateIssueCard, simulateTopup, round2,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.KartuQuest = api;
})(typeof window !== "undefined" ? window : globalThis);
