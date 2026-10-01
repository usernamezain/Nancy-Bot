# Testing Patterns

**Analysis Date:** 2026-07-16

## Test Framework

**Runner:**
- Not detected (no automated test runner configured in dependencies).

**Assertion Library:**
- None.

**Run Commands:**
- Automated commands are not applicable.
- Manual test runtime launch:
```bash
npm run dev
```

## Test File Organization

**Location:**
- Not applicable.

**Naming:**
- Not applicable.

## Mocking

**Framework:**
- None.

**Patterns:**
- Mocking is not used in the codebase. All connection logic interacts directly with the live WhatsApp WebSocket servers (via Baileys) or SQLite files.

## Coverage

**Requirements:**
- None enforced.

## Test Types

**Unit Tests:**
- Not implemented.

**Integration Tests:**
- Not implemented.

**Manual Verification Flow:**
- The primary mechanism of testing is manual execution. Developers verify functionality using the following test matrix:

### 1. Connection & Pairing Flow
1. Start the bot on a terminal using `npm run dev`.
2. Enter the target pairing phone number.
3. Open WhatsApp on the pairing device, select "Link with phone number instead", and input the printed 8-digit code.
4. Verify that the terminal logs `NANCY BOT CONNECTED` and the device successfully registers credentials in the `sessions/` directory.

### 2. User Onboarding & Approval
1. Send `.register` from an unapproved number to the main bot.
2. Confirm the main bot sends a registration alert to the owner.
3. As owner, run `.approve <number>` and verify the DB state updates to `active` in the master table.
4. Verify the user receives a confirmation text containing a `.pair` instruction.

### 3. Expiration & Warn Loop
1. Run background expiry monitoring (automatically triggered every 6 hours).
2. Set user expiration date to a historical date in the master DB.
3. Run the monitor and verify that:
   - The user session is terminated and stopped in memory.
   - The user's session folder under `sessions/<phone>` is deleted.
   - Both the user and owner receive WhatsApp alerts.

---

*Testing analysis: 2026-07-16*
