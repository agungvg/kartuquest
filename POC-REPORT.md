# KartuQuest — Proof-of-Concept Report

Date: 2026-12-26 · Builder: Agung Premana (Lyso), Indonesia, solo

## What was proven (executed, not claimed)
1. **Playable loop** — 12 missions, swipe right/left (drag, buttons, arrow
   keys), $50 envelope budget with over-budget refusal, XP/tiers/streak/coins,
   pack every 6 decisions, 6-skin gacha (weights sum 100, Legendary 1%),
   duplicate→coins. Verified in headless Chrome screenshots (desktop + mobile).
2. **Exact Vibed pricing math** — $25 top-up → $0.75 fee, $25.75 charged, card
   receives $25; new card + $10 first top-up = $30.40 total; minimums enforced
   ($10 first / $9 later). Source: vibed.cards/developers/docs, 2026-12-26.
3. **Simulation honesty** — issue/top-up return `livemode:false`,
   `simulation:true`, `pp_test_demo_*` ids, `charged_usd:0`; UI badges say
   DEMO SIMULATION. No fake transaction, balance or user count anywhere.
4. **Adapter readiness** — `server/vibed-adapter.mjs` implements issue, top-up,
   get, freeze/unfreeze, wallet-code, pricing, HMAC webhook verification;
   simulation mode without a key, sandbox with `vbd_test_`, live with
   `vbd_live_`. Key is server-only by design.
5. **Tests** — `node tests/logic.test.mjs` → 12/12 passed (deck composition,
   swipe semantics, budget refusal, pack/gacha, pricing, simulation labels).

## What is NOT proven yet
- Real Vibed sandbox calls (needs application acceptance + sandbox key).
- Live card issuance (charges $20.10 + top-up; needs explicit payment decision).
- Real-user traction (demo just published; no users claimed).

## Reproduce
```bash
python3 -m http.server 8000
node tests/logic.test.mjs
```
Swipe 6 missions → pack earned → rip pack → wear skin → issue simulated
virtual card → simulate $25 top-up → quote shows $25.75 / card gets $25.
