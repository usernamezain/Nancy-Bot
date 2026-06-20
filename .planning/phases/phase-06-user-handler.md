# Nancy Bot — Phase 6: Per-User Message Handler + Expiry

## Goal
Implement isolated command routing and prefix customization for user sessions. Implement a background subscription expiry checker with warning alerts and owner commands to extend access and broadcast messages.

## User Inputs (Captured)
- Expiry checker interval: startup + every 6 hours
- Warning alert window: 3 days before expiration

## Steps
- [x] Create `lib/db/userDb.js` as an SQLite database factory to store user settings in isolated databases
- [x] Create `handler/UserHandler.js` to route messages inside personal sessions, allowing custom prefixes and owner control overrides
- [x] Create `lib/expiryChecker.js` to run on boot and every 6 hours to handle expirations and warning messages
- [x] Integrate `startExpiryChecker` into connection open callback in `index.js`
- [x] Implement `.expiry PHONE DAYS` owner command to dynamically extend access duration
- [x] Implement `.broadcast MSG` owner command to message all active users with rate limit spacing
- [x] Connect `handleUserMessage` in `core/SessionManager.js`
- [x] Verify database loading and check warning flags functionality

## Output Files
- `lib/db/userDb.js` (Done)
- `handler/UserHandler.js` (Done)
- `lib/expiryChecker.js` (Done)
- `index.js` (Updated)
- `core/SessionManager.js` (Updated)
- `handler/MasterHandler.js` (Updated)

## Status: COMPLETE
