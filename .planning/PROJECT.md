# Nancy Bot

## What This Is

Nancy is a multi-user WhatsApp Bot-as-a-Service platform. One bot runs on a Hostinger VPS and can serve multiple users simultaneously — each user pairs their own WhatsApp number and gets a private session. The owner (Mughal Dev) controls everything: who can use the bot, open/close public access, approve/ban users, and set expiry.

## Core Value

Nancy must stay connected 24/7 — sessions survive restarts, network drops, and server reboots without users needing to re-pair.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Single number acts as both Nancy's identity and owner's number (923124030056)
- [ ] Open/close mode toggle — owner can open Nancy to all or restrict to self only
- [ ] User registration system — users send .register to request access
- [ ] Owner approve/ban/kick users via WhatsApp commands
- [ ] Pairing code system — approved users get code to link their personal number
- [ ] Per-user isolated sessions saved to sessions/PHONE/ (multi-file auth state)
- [ ] Per-user isolated SQLite databases in databases/PHONE.db
- [ ] Sessions auto-restore on bot restart — no re-pairing needed
- [ ] 30-day expiry system — owner can extend or expire users
- [ ] Plugin system — plugins added one by one on approval
- [ ] Developer-friendly structure with templates and clear folder layout
- [ ] Hostinger VPS ready with PM2 process management

### Out of Scope

- Payment gateway integration — owner marks paid manually (for now)
- Web dashboard — all control via WhatsApp commands
- Multiple bot numbers — one number only (923124030056)

## Context

- Based on Pookie Bot patterns (proven, working code) — copy lib/ modules directly
- MughalBot's circuit breaker + exponential backoff for reconnection reliability
- Owner and bot use the SAME number: 923124030056
- Owner's real personal number: 923121492602 → now acting as Nancy's number too
- Default mode: CLOSED (private) — only owner can use on start
- Prefix: . (dot)
- Bot display name: Nancy
- Powered by: Mughal Dev

## Constraints

- **Stack**: Node.js + @whiskeysockets/baileys (same as Pookie) — proven working
- **Database**: Sequelize + SQLite — no external DB server required on VPS
- **Sessions**: useMultiFileAuthState — Pookie's exact pattern, known to persist
- **Deploy**: Hostinger VPS + PM2 — must survive server reboots
- **Plugins**: Added one by one — no bulk plugin dump, owner approves each

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Same number for owner + bot | User has one SIM, simplifies setup | — Pending |
| Copy Pookie lib/ modules | Already proven to work perfectly | — Pending |
| SQLite over MongoDB | No external server needed on basic VPS plan | — Pending |
| Closed by default | Security — owner controls who gets access | — Pending |
| 30-day expiry | Gives owner control over paid/free users | — Pending |

---
*Last updated: 2026-06-21 after initialization*
