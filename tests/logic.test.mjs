import assert from "node:assert/strict";
import { createRequire } from "node:module";
const K = createRequire(import.meta.url)("../logic.js");

let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok -", name); }

test("deck has 12 missions across 4 envelopes", () => {
  assert.equal(K.MISSIONS.length, 12);
  assert.deepEqual([...new Set(K.MISSIONS.map((m) => m.envelope))].sort(), [...K.ENVELOPES].sort());
});

test("swipe right loads envelope, xp and coins", () => {
  const s0 = K.createState(50);
  const r = K.applySwipe(s0, K.MISSIONS[0], "spend");
  assert.equal(r.ok, true);
  assert.equal(r.state.spentUsd, 3);
  assert.equal(r.state.envelopes.Food, 3);
  assert.equal(r.state.xp, 40);
  assert.equal(s0.spentUsd, 0, "original state untouched");
});

test("swipe left saves and still earns xp", () => {
  const r = K.applySwipe(K.createState(50), K.MISSIONS[6], "save");
  assert.equal(r.state.savedUsd, 12);
  assert.equal(r.state.spentUsd, 0);
  assert.equal(r.state.xp, 25);
});

test("over-budget spend is refused, save still allowed", () => {
  let s = K.createState(10);
  s = K.applySwipe(s, K.MISSIONS[6], "save").state; // $12 saved
  const big = K.applySwipe(s, K.MISSIONS[9], "spend"); // $11 > $10 budget
  assert.equal(big.ok, false);
  assert.equal(big.error, "OVER_BUDGET");
});

test("duplicate decision and bad direction refused", () => {
  let s = K.createState(50);
  s = K.applySwipe(s, K.MISSIONS[0], "spend").state;
  assert.equal(K.applySwipe(s, K.MISSIONS[0], "save").error, "ALREADY_DECIDED");
  assert.equal(K.applySwipe(s, K.MISSIONS[1], "up").error, "BAD_DIRECTION");
});

test("pack earned every 6 decisions, duplicate converts to coins", () => {
  let s = K.createState(500);
  for (let i = 0; i < 6; i++) s = K.applySwipe(s, K.MISSIONS[i], "save").state;
  assert.equal(s.packs, 1);
  const first = K.openPack(s, () => 0); // rng 0 -> first skin
  assert.equal(first.ok, true);
  assert.equal(first.duplicate, false);
  s = { ...first.state, packs: 1 };
  const coinsBefore = s.coins;
  const second = K.openPack(s, () => 0);
  assert.equal(second.duplicate, true);
  assert.equal(second.state.coins, coinsBefore + 15);
  assert.equal(K.openPack(K.createState(50)).error, "NO_PACKS");
});

test("rarity weights sum to 100 and legendary is 1%", () => {
  assert.equal(K.SKINS.reduce((a, s) => a + s.weight, 0), 100);
  assert.equal(K.rollSkin(() => 0.999).rarity, "Legendary");
  assert.equal(K.rollSkin(() => 0).rarity, "Common");
});

test("top-up quote matches Vibed pricing: $25 -> $25.75 charged, card gets $25", () => {
  const q = K.quoteTopup(25, false);
  assert.equal(q.ok, true);
  assert.equal(q.feeUsd, 0.75);
  assert.equal(q.chargedUsd, 25.75);
  assert.equal(q.cardGetsUsd, 25);
});

test("top-up minimums enforced: first $10, later $9", () => {
  assert.equal(K.quoteTopup(9.99, true).error, "BELOW_MINIMUM");
  assert.equal(K.quoteTopup(10, true).ok, true);
  assert.equal(K.quoteTopup(8.99, false).error, "BELOW_MINIMUM");
  assert.equal(K.quoteTopup(9, false).ok, true);
  assert.equal(K.quoteTopup(-5, false).error, "BAD_AMOUNT");
});

test("new card quote: $20.10 issue + $10.30 first top-up = $30.40", () => {
  const q = K.quoteNewCard(10);
  assert.equal(q.ok, true);
  assert.equal(q.totalChargedUsd, 30.4);
});

test("simulation is honestly labeled and charges nothing", () => {
  const issue = K.simulateIssueCard("guest", 123456789);
  assert.equal(issue.livemode, false);
  assert.equal(issue.simulation, true);
  assert.match(issue.card.id, /^pp_test_demo_/);
  assert.equal(issue.charged_usd, 0);
  const top = K.simulateTopup({ id: issue.card.id, balance_usd: 0 }, 25);
  assert.equal(top.charged_usd, 0);
  assert.equal(top.would_charge_usd, 25.75);
  assert.equal(K.simulateTopup({ id: "x", balance_usd: 0 }, 5).error, "BELOW_MINIMUM");
});

test("tiers progress with xp", () => {
  assert.equal(K.tierFor(0), "Newcomer");
  assert.equal(K.tierFor(300), "Rush");
  assert.equal(K.tierFor(800), "Garuda");
});

console.log(`\n${passed} tests passed`);
