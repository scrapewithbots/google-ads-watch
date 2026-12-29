# google-adword-bot Product Overview

## What this product is

`google-adword-bot` is a Windows-focused Electron desktop application that automates Google search/ad interactions through a Chromium browser controlled by Puppeteer.

At a high level, the product:

- launches a desktop UI for configuring bot behavior and managing data
- persists settings locally on the machine
- validates a license with Keygen before allowing normal use
- spins up a Puppeteer-driven browser session
- searches Google for configured keywords
- detects and clicks targeted Google ads
- records round-by-round click analytics in SQLite
- streams runtime logs and statistics to a dedicated log window

The codebase is split into a main-process automation engine and a React renderer UI.

## Primary user journey

1. User opens the Electron app.
2. The app loads settings and click history from local storage/database.
3. The user validates or activates a license.
4. The user configures proxies, browser fingerprints, websites, keywords, and bot behavior.
5. The user starts the bot from the dashboard.
6. The bot runs multiple rounds, searching Google and clicking matching ads.
7. The app records statistics and exposes them in the dashboard and analytics screens.

## Type system and interfaces

The codebase shares type definitions between main and renderer through several type files.

### Main-process types (`src/main/types/types.ts`)

Defines the contract between main and renderer:

- `TCondition`: bot runtime states (`IDLE`, `RUNNING`, `STOPPED`, `STARTING`, `SCHEDULED`)
- `TBotClientEvents`: events sent from main to renderer (CONDITION, LOG, WAITING, STATISTICS, CLICK_STATS, INIT_DATA)
- `TBotServerEvents`: commands from renderer to main (`START`, `STOP`, `CLEAR_DB`)
- `TUIServerEvents`: window control actions (MINIMIZE, MAXIMIZE, CLOSE) for both MAIN_WINDOW and LOG_WINDOW
- `TChannels`: allowed IPC channels (`MAIN`, `GET_SETTINGS`, `SAVE_SETTINGS`, `BOT`, `WINDOW_LOADED`, `UI`, `INIT_DATA`)
- `TSettingsType`: persistable settings categories (`PROXIES`, `DESKTOP_UA`, `MOBILE_UA`, `SCREEN_RESOLUTION`, `WEBSITES`, `KEYWORDS`, `BOT_SETTINGS`)
- `IClickStats`: complete per-click data model including campaignId, roundNo, website, keyword, clicked flag, proxy, userAgent, screenResolution, isProductAds, error, date, and Sequelize timestamps
- `TMainServerEvents`: currently handles `LICENSE_VALIDATED` with licenseKey payload

### Bot-specific types (`src/main/adword-bot/types.ts`)

- `IUserAgent`: user agent string with mobile flag
- `IProxy`: proxy configuration with type, host, port, optional credentials
- `IBotSettings`: comprehensive bot configuration covering rounds, delays, keyword sequencing, proxy mode, search engine, mobile mode, shopping ads, image disabling, incognito, English conversion, 2Captcha settings, browser info/detection flags, and target-all-websites
- `IConfig`: aggregated runtime configuration combining all settings lists and flags

### Renderer types

Renderer contexts have their own type files that mirror main-process contracts for IPC payloads and local state shapes.

## Core product surfaces

### Main app window

The main renderer window contains:

- Dashboard
- Settings
- Proxies
- Analytics

It also exposes the primary bot controls:

- Start
- Stop
- Schedule
- Clear temporary or permanent stats

### Log window

A second Electron window renders live logs and operational status. It shows:

- waiting time
- bot condition
- campaign ID
- app version
- disk space
- running time
- round progress
- console feed of runtime messages

### License screen

Before normal usage, the app can present a license gate backed by Keygen. It supports:

- validating a license key against Keygen
- activating a machine against a license
- showing current license metadata and expiration state

## Main-process architecture

The main process is the application orchestrator.

### Entry points

- `src/main/index.ts` bootstraps the app.
- `src/main/adword-bot/index.ts` implements the bot lifecycle.
- `src/main/adword-bot/BotWorkFlow.ts` handles browser/session setup.
- `src/main/adword-bot/AdsWorkflow.ts` handles ad discovery and click execution.
- `src/main/adword-bot/botSpecificFunctions.ts` handles CAPTCHA, modal, consent, and SERP-blocking checks.

### Main responsibilities

- creates the main and log windows
- initializes IPC communication between windows
- loads persisted settings through `electron-settings`
- syncs the SQLite click-stats table
- relays bot events, logs, and statistics to the renderer
- handles start/stop/clear-db UI commands
- handles window control IPC for minimize/maximize/close

## Renderer architecture

The renderer is a React app with context-based state management.

### Core providers

- `UiProvider` manages sidebar/menu state and window-control IPC.
- `SettingsProvider` loads and persists settings rows and bot settings.
- `BotProvider` tracks runtime status, stats, click history, app version, disk space, and machine ID.
- `MainProvider` sends main-process license events.
- `KeygenLicenseProvider` stores license validation results.

### Component hierarchy

The application uses React Context for state management with a provider hierarchy:

```text
UiProvider
  MainProvider
    KeygenLicenseProvider
      SettingsProvider
        BotProvider
          App
```

### Important UI modules

- `Dashboard` shows bot state and click history.
- `Settings` organizes bot settings, browser fingerprints, websites, and keywords.
- `Proxies` manages proxy entries and parsing.
- `Analytics` aggregates click stats by website.
- `Logs` displays console output and live bot state.
- `LicenseScreen` handles license validation/activation.

## Data storage

### Local settings

The app uses `electron-settings` for structured, per-machine configuration storage. Key settings groups include:

- `PROXIES`
- `DESKTOP_UA`
- `MOBILE_UA`
- `SCREEN_RESOLUTION`
- `WEBSITES`
- `KEYWORDS`
- `BOT_SETTINGS`
- `LICENSE_DETAILS`

### SQLite analytics database

The SQLite database lives in the user app data directory and stores `ClickStats` rows through Sequelize.

Each click stat records:

- campaign ID
- round number
- website
- keyword
- clicked or not
- proxy
- user agent
- screen resolution
- ad type
- error text
- timestamp

This data powers the dashboard grid and analytics screen.

## Scheduling mechanism

The app supports delayed bot execution through a scheduler in the dashboard toolbar:

- User opens a date/time picker dialog via `react-datepicker`
- Sets a future execution time
- `BotProvider` enters `SCHEDULED` state and starts a countdown interval
- When the scheduled time arrives, it automatically sends `START` to the main process
- User can cancel the schedule, returning state to `IDLE`
- The scheduler validates all required settings before accepting a schedule time, same as immediate start

## Bot workflow

The bot is a multi-step Puppeteer workflow designed to simulate browser activity and detect ads in Google search results.

### Browser launch configuration

The bot creates a fresh Chromium instance per round using `rebrowser-puppeteer` with specific anti-detection measures:

- `--disable-blink-features=AutomationControlled` flag to reduce bot detection
- Uses a bundled Chrome binary path in production (`resources/chrome-win64/chrome.exe`)
- Development path resolves to `src/resources/chrome-win64/chrome.exe`
- Each round gets a clean profile directory in appData that is emptied before launch
- Window positioned at (850, 0) for visibility during operation

### Setup phase

For each round, the bot may:

- clear the profile directory
- update available disk space in the UI
- start Chromium with optional proxy arguments
- create a normal or incognito tab
- authenticate the proxy if credentials are present
- disable images if enabled
- install mouse-movement helpers
- set a randomized user agent
- set a randomized screen resolution

### Search phase

The bot navigates to the selected Google domain and then:

- solves reCAPTCHA if encountered
- closes modal dialogs and consent prompts
- handles language conversion prompts
- handles location prompts
- submits the configured keyword
- checks whether Google blocks the SERP page
- optionally scrolls the search results page

### Ad detection phase

The app distinguishes between:

- product ads vs. text ads
- modern UI vs. legacy UI
- target-all-websites mode vs. selected-websites mode

It then scans ad containers, matches them against configured websites, and marks found/ignored results visually in the page.

### Click phase

When a match is found, the bot:

- highlights the target ad
- clicks the ad link
- waits for navigation or a new tab
- validates that the destination is not a network error page
- scrolls the destination page
- returns to the SERP or closes the new tab
- stores the click result in SQLite

### Round completion

Every round ends with:

- click-stat persistence
- UI statistics updates
- browser teardown
- profile cleanup
- disk-space refresh

## Utility layer

The main process includes a comprehensive utility module (`src/main/adword-bot/util.ts`) supporting bot operations:

### XPath operations

- `getElementByXpath`: strict single-element lookup, throws on 0 or multiple matches
- `getElementsByXpath`: multi-element lookup for ad scanning
- `isElementExistsByXpath`: existence check with 1-second timeout, graceful on "Waiting failed" errors

### Visual feedback

- `centerAndBorder`: scrolls element into view and applies colored borders with transitions for debugging/visibility
- `center`: simple scroll-to-center helper
- `debugElement`: logs element text content and class list with red border highlighting

### Page interaction

- `moveMouse`: calculates element bounding box center and moves mouse with 100 interpolation steps
- `installMouseHelper`: injects a visual mouse pointer tracker into the page DOM for debugging clicks
- `autoScroll`: smooth scrolls to bottom of page in 100px increments
- `manualScroll`: performs a single scroll jump by specified pixel amount
- `disableImagesOnPage`: sets request interception to abort image resource types

### Evaluation utilities

- `evaluateWrapper`: generic wrapper around `elementOrPage.evaluate` using string-based function injection
- `createWaitingPopup`: injects a DOM overlay showing countdown timer during delays
- `waitAndThrowErrorIfTimedOut`: Promise-based timeout rejector for race conditions (used with CAPTCHA solving)

### Randomization

- `randomNum`: integer randomization between min/max bounds for keyword selection, proxy selection, and delay calculation

## Configuration model

### Configuration validation

The `initiateConfigurations` function in `Settings.ts` performs strict validation:

- Requires at least one enabled mobile user agent
- Requires at least one enabled desktop user agent
- Requires at least one enabled screen resolution
- Requires at least one enabled keyword
- Requires at least one enabled website (unless `targetAllWebsites` is true)
- Requires at least one enabled proxy
- Validates all boolean toggles have been explicitly set (not undefined/null) by requiring user interaction with each setting at least once

Validation failures throw descriptive errors that surface in the UI as alerts.

### Bot settings

The bot settings control runtime behavior such as:

- number of rounds
- min/max wait times
- keyword sequencing strategy
- search engine domain
- mobile vs. desktop mode
- shopping ads only mode
- image blocking
- incognito mode
- convert to English
- built-in 2Captcha usage
- browser info screen
- SERP scrolling
- target-all-websites mode

### Browser fingerprints

The app manages lists of:

- desktop user agents
- mobile user agents
- screen resolutions

These are used to vary browser characteristics across rounds.

### Proxy management

Proxy entries support:

- HTTP/HTTPS/socks protocols
- host/port
- optional username/password
- active/inactive toggles
- bulk import parsing

## Delay and timing mechanism

The `Delay` class (`src/main/adword-bot/delay.ts`) provides a countdown-based wait system:

- Waits a configurable number of seconds between bot actions
- Uses `readline` cursor manipulation for CLI countdown display
- Sends `WAITING` events to the log window every second so the UI shows real-time countdown
- All delays are randomized within the min/max range configured per round for human-like pacing
- Used extensively between: CAPTCHA checks, modal closures, page navigation, ad clicks, and scrolls

## IPC and event flow

The app relies on Electron IPC for coordination.

### Server-to-renderer event classes

- `CONDITION`
- `LOG`
- `WAITING`
- `STATISTICS`
- `CLICK_STATS`
- `INIT_DATA`

### Renderer-to-main commands

- `START`
- `STOP`
- `CLEAR_DB`
- settings read/write commands
- UI window commands
- license validation event

The preload script exposes a constrained `localApi` bridge so the renderer can only use approved channels.

## Build and packaging

The project uses:

- Electron
- React
- TypeScript
- electron-vite for development/build orchestration
- electron-builder for packaging

Packaging notes:

- Windows builds are first-class
- the app bundles a local Chrome binary path in production
- the packaged app includes unpacked resources such as `resources/**`

## License system architecture

The app implements machine-based licensing through Keygen (`api.keygen.sh`):

### Account and product constants

- `KEYGEN_ACCOUNT_ID`: `77316037-4e03-4c00-ba56-c70f7da09323`
- `KEYGEN_PRODUCT_ID`: `db4a727b-32f1-42f6-82ce-66a906be9123`

### Validation flow

1. On load, the app retrieves stored license details from `electron-settings`
2. LicenseScreen auto-validates on mount if a key exists
3. Validation POSTs to `/licenses/actions/validate-key` with the license key and machine fingerprint (device ID)
4. Success enters a 10-second countdown before unlocking the main app
5. Development mode bypasses validation entirely

### Activation flow

1. User enters an activation code
2. App POSTs to `/machines` with the license relationship and machine fingerprint
3. On success, re-runs validation to confirm activation
4. Displays license metadata: key, name, status, expiry, created date
5. Shows days remaining with color coding (green >10, red <10, red expired)

### KeygenLicenseObject schema

The type system fully models Keygen's JSON API response:

- `data`: license object with id, type, attributes, relationships, links
- `attributes`: name, key, expiry, status, uses, suspension state, scheme, encryption, floating, strict, protection, maxMachines, maxProcesses, maxUses, heartbeat/checkIn requirements, timestamps, metadata
- `relationships`: account, product, policy, group, user, machines, tokens, entitlements
- `meta`: validation timestamp, valid boolean, detail message, code, scope

## Analytics aggregation

The `Analytics` screen computes per-website statistics from click history:

- Groups rows by unique website names
- For each website calculates: total clicks, successful clicks, failed clicks
- Sorts by most recent activity (descending by date)
- Displays favicon from Google's favicon service
- Shows last round timestamp and last click outcome
- "N/A" website name represents round crashes (where no website was reached)

## Important external services and libraries

- `puppeteer-extra` and `rebrowser-puppeteer` for browser automation
- `puppeteer-extra-plugin-recaptcha` for CAPTCHA handling
- `electron-settings` for local configuration
- `sequelize` + `sqlite3` for analytics storage
- Keygen for license validation/activation
- `console-feed` for live log rendering
- Material UI / MUI for most UI components

## Preload and security architecture

The preload script (`src/preload/index.ts`) creates a constrained IPC bridge:

### Allowed channels

Only these channels can cross the context isolation boundary:

- `MAIN`
- `GET_SETTINGS`
- `SAVE_SETTINGS`
- `BOT`
- `WINDOW_LOADED`
- `UI`
- `INIT_DATA`

### API shape

The `localApi` exposed to the renderer provides:

- `send(channel, data)`: outbound IPC with channel validation
- `on(channel, func)`: persistent listener registration
- `once(channel, func)`: single-use listener
- `off(channel, func)`: listener removal

Invalid channel usage is silently logged to console rather than thrown, providing defense in depth.

### Context isolation

The app runs with `contextIsolation: true` and `sandbox: false`. The preload is the only bridge between renderer and main process. Node integration is disabled in renderer windows.

## Observed product constraints

- The bot requires non-empty enabled lists for keywords, user agents, screen resolutions, proxies, and optionally websites.
- The dashboard validates readiness before launching.
- The app expects a valid license for normal use outside development mode.
- The bot depends on Google SERP structure and may break if Google changes markup.
- Proxy mode, HMA mode, and CAPTCHA handling are sensitive to environment setup.

## High-level assessment

This is not a generic scraper; it is a full operator console for browser-based Google ad interaction automation.

Its architecture is centered on:

- local machine persistence
- a browser automation pipeline
- live telemetry into the UI
- per-round analytics and historical reporting
- licensing control and machine fingerprinting

## Suggested next improvements

- formalize a product-level README/overview for end users
- document all settings schema fields in one place
- add a runtime flow diagram
- separate compliance notes from operational docs
- add a troubleshooting section for proxy, CAPTCHA, and Google-blocking failures
- document the evaluateWrapper pattern and its security implications
- add migration path away from deprecated `@material-ui/core` (v4) to MUI v5
- add schema documentation for `ClickStats` database model
- add search engine domain reference (the lists file contains 100+ Google ccTLD domains)
- document HMA VPN integration requirements and WinAppDriver dependency
