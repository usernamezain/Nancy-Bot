# Nancy Bot — Phase 4: User Registry + Registration System

## Goal
Set up a master user registry database using Sequelize and SQLite. Enable users to register via `.register` and let the owner manage them with `.approve`, `.reject`, `.ban`, `.unban`, `.users` and `.stats`.

## User Inputs (Captured)
- Expiry Default: 30 days
- Admin command target: `config.OWNER_NUMBER` (`923124030056`)

## Steps
- [x] Create `lib/db/master.js` to manage the Sequelize database connection and User schema
- [x] Integrate database initialization `initDatabase` at startup in `index.js`
- [x] Implement `.register` command in `handler/MasterHandler.js` to add pending requests to the DB and alert the owner
- [x] Implement `.approve PHONE` owner command to activate users and set expiration to 30 days
- [x] Implement `.reject PHONE` owner command to mark request as rejected
- [x] Implement `.ban PHONE` owner command to ban users
- [x] Implement `.unban PHONE` owner command to restore users
- [x] Implement `.users` owner command to output registered users list formatted with status indicators
- [x] Update `.stats` owner command to pull database statistics dynamically
- [x] Test schema synchronization and command routing logic

## Output Files
- `lib/db/master.js` (Done)
- `handler/MasterHandler.js` (Updated)
- `index.js` (Updated)

## Status: COMPLETE
