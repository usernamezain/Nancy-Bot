# Nancy Bot — Phase 7: First Plugins (menu, ping, help, runtime)

## Goal
Establish the dynamic plugin loader system, install the first-phase utility commands (`.ping`, `.help`, `.menu`, `.runtime`), and verify that all commands route correctly through the parser.

## User Inputs (Captured)
- Choose to install all first-phase utility plugins

## Steps
- [x] Create `lib/utils.js` message normalizer for passing data consistently to plugins
- [x] Create `core/PluginLoader.js` to dynamically load plugins from `plugins/` directory recursively
- [x] Integrate plugin loading into bot startup in `index.js`
- [x] Link dynamic plugin execution check into `handler/MasterHandler.js` and `handler/UserHandler.js`
- [x] Solicit user input regarding which plugins to load first
- [x] Create `ping` plugin under `plugins/utility/ping/index.js`
- [x] Create `runtime` plugin under `plugins/utility/runtime/index.js`
- [x] Create `help` plugin under `plugins/utility/help/index.js`
- [x] Create `menu` plugin under `plugins/utility/menu/index.js`
- [x] Verify compilation and run validation checks

## Output Files
- `lib/utils.js` (Done)
- `core/PluginLoader.js` (Done)
- `plugins/utility/ping/index.js` (Done)
- `plugins/utility/runtime/index.js` (Done)
- `plugins/utility/help/index.js` (Done)
- `plugins/utility/menu/index.js` (Done)
- `index.js` (Updated)
- `handler/MasterHandler.js` (Updated)
- `handler/UserHandler.js` (Updated)

## Status: COMPLETE
