# KartuQuest — Swipe today. Spend anywhere.

![KartuQuest logo](assets/logo.png)

A swipe-first spending game for Indonesia that turns daily missions into a real
**virtual card** on Solana, built for the **Vibed Hackathon (Cards track)** on
Vibed's white-label Cards API.

**Live demo:** https://agungvg.github.io/kartuquest/ · **Repo:** https://github.com/agungvg/kartuquest

**Play:** guest mode, no wallet. Twelve daily missions — swipe right to load a
mission into a spending envelope (Food / Transport / Games / Shopping), swipe
left to save it. A $50 demo budget makes every swipe a trade-off. Every six
decisions earns a collectible card-skin pack; skins dress your virtual card.
Finish the deck, download a share-card PNG, come back tomorrow for the streak.

## Honest status

This public demo is a **labeled simulation**. No card is issued, no USDC moves,
no transaction exists. The simulation mirrors the Vibed sandbox response shapes
(`pp_test_*` ids, `livemode:false`, activation pending after first top-up,
202-processing top-ups landing via a `topup.completed` webhook) and quotes
**exact public Vibed pricing**: virtual card $20.10 one-time, top-up fee 3% on
top (card receives the full amount), first top-up minimum $10, later minimum $9
— source: https://vibed.cards/developers/docs (checked 2026-12-26). Re-read
`GET /api/v1/pricing` before any live charge.

The real integration is ready in [`server/vibed-adapter.mjs`](server/vibed-adapter.mjs):
server-only API key, idempotency keys, `client_ref`, issue / top-up / get /
freeze / wallet-code, and HMAC-SHA256 webhook verification. With a free Vibed
sandbox key (`vbd_test_`, fake $1,000 balance) the same adapter runs real
sandbox cards; live is a key swap plus a funded USDC API balance, only with
explicit user payment.

## Run locally

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node tests/logic.test.mjs     # 12 logic tests
```

No build step, no dependencies. `logic.js` is pure and shared by browser + tests.

## Structure

- `index.html` / `style.css` / `app.js` — mobile-first playable app (drag swipe,
  buttons, arrow keys, confetti, share-card PNG via canvas)
- `logic.js` — missions, envelopes, gacha rarities, Vibed pricing quotes, simulation
- `server/vibed-adapter.mjs` — Vibed Cards API adapter (simulation / sandbox / live)
- `tests/logic.test.mjs` — 12 tests
- `screenshots/` — desktop + mobile PNGs

## Why Indonesia, why a game

Indonesia lives on mobile wallets and QRIS; budgeting apps get deleted, games
get opened daily. KartuQuest makes the first Solana dollar a daily quest, then
gives it somewhere real to spend: a virtual card for Apple Pay / Google Pay.
Partner fee (0–3% on loads, set in the Vibed dashboard) is the business model.

Built solo by Agung Premana (Lyso), Indonesia. Vibed Hackathon:
https://vibed.cards/hackathon
