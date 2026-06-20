# Nancy Bot — Phase 5: Session Manager + Pairing

## Goal
Implement the Session Manager and link it with the master database. Support multi-session start, stop, unpairing, kicking, and background restoration of active sessions on bot boot. Users can pair by typing `.pair` on the main session.

## User Inputs (Captured)
- Expiry Default: 30 days
- Pairing Code DM trigger: `.pair` command

## Steps
- [x] Create `core/SessionManager.js` to manage multi-session sockets, pairing code DMs, status events, and session cleanup
- [x] Register `.pair` command in `handler/MasterHandler.js` to allow active users to request a pairing code
- [x] Register `.kick PHONE` / `.unpair PHONE` owner commands in `handler/MasterHandler.js` to force end sessions and clear directory auth state
- [x] Hook `restoreAllSessions` into `index.js` when the main socket connection opens
- [x] Test session start, stop, database loading, and code generation flow

## Output Files
- `core/SessionManager.js` (Done)
- `handler/MasterHandler.js` (Updated)
- `index.js` (Updated)

## Status: COMPLETE
