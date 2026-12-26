# KartuQuest — Demo Video Script (≤3 minutes, per hackathon rules)

**0:00–0:10 Hook (phone, deck already on screen)**
"Budgeting apps get deleted. Games get opened every day. This is KartuQuest —
swipe today, spend anywhere." Swipe kopi susu right.

**0:10–0:45 The loop**
Swipe 6 missions fast: ojek right, game pass left ("save it"), nasi padang
right… Show budget bar filling, envelopes, XP. Pack-earned toast + confetti.

**0:45–1:10 Gacha**
Rip the Quest Pack. Reveal skin + rarity. "Skins dress your actual virtual
card." Wear the skin.

**1:10–1:55 The virtual card (honest)**
Scroll to card panel. "This demo is a labeled simulation — no fake money."
Issue simulated card (`pp_test_demo_`, livemode:false). Quote a $25 top-up:
"Vibed pricing is public: card $20.10, top-up 3% on top, card receives the
full $25." Simulate top-up → processing → topup.completed → balance updates.
Freeze/unfreeze.

**1:55–2:30 Under the hood**
Show `server/vibed-adapter.mjs`: server-only key, idempotency, client_ref,
webhook HMAC. "Sandbox key drops in with zero code change; live is a key swap
plus funded USDC balance." Show 12/12 tests passing.

**2:30–3:00 Close**
Download share-card PNG. "Indonesia-first missions, guest mode in 10 seconds,
a daily reason to return — and a virtual card on Solana underneath.
KartuQuest, Cards track."
