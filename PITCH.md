# KartuQuest — Pitch (Vibed Hackathon, Cards track)

**One line:** Budgeting people quit. Quests people finish. KartuQuest turns
daily spending decisions into a swipe game whose reward is a real virtual card
on Solana.

## Problem
First-time Solana users in Indonesia have no reason to return tomorrow, and no
easy place to spend a small USDC balance. Card products start with forms and
fees; consumer apps win with a 10-second loop.

## Product
- 12-mission daily deck, guest mode, drag/button/keyboard swipe.
- Right = load a Food/Transport/Games/Shopping envelope; left = save. $50 demo
  budget forces trade-offs; XP, tiers, streak, coins.
- Pack every 6 decisions: 6 collectible skins (46% common → 1% Legendary),
  duplicates convert to coins. Skins wear on the virtual card.
- Virtual-card panel with exact Vibed pricing quotes ($20.10 card, 3% top-up,
  $10 first minimum), freeze toggle, simulated issue/top-up/webhook log —
  honestly labeled simulation until sandbox access.
- Share-card PNG export for the growth loop.

## Vibed depth
White-label Cards API is the core, not a logo: issue (`POST /cards`), top-up
(`POST /cards/{id}/topup` + `topup.completed` webhook), freeze/unfreeze,
wallet-code for Apple Pay / Google Pay, signed webhooks, idempotency,
`client_ref`, partner fee 0–3%. Adapter is in-repo and sandbox-ready.

## Judging fit
Real users: guest-first game loop + share cards + streak. Product quality:
mobile-first, playable above the fold, tested logic (12 tests). Vibed depth:
full card lifecycle. Solana: USDC-funded virtual card. Originality: Indonesian
daily-life missions (kopi susu, ojek, KRL, nasi padang) as the spending deck.

## Honest limits
Public demo = simulation (no sandbox key yet — application pending owner tap).
No live card, balance or users are claimed. Next step after acceptance: sandbox
key → real sandbox cards + simulated purchases → demo video with real users.
