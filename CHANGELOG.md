# Changelog

All notable changes to **XAHAU Command Center** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.1.1-beta] — 2026-12-05

### Fixed & Added — Windows `write EPIPE` Crash Fix & Static MSVC Runtime, 1-Click In-Place Docker `xahaud` Upgrader, Post-Quantum Node Readiness Audit & macOS-14 CI Pin
- **Windows `.exe` `write EPIPE` Crash Fix & Static MSVC Runtime (`+crt-static`):**
  - Added `rust-vault/.cargo/config.toml` statically linking the MSVC C Runtime (`+crt-static`) into `xahau-vault-sidecar.exe` so Windows machines without VC++ Redistributable never fail to spawn the Rust vault sidecar.
  - Hardened `RustVaultSidecarClient` (`electron/rustVaultClient.ts`) with `stdin`/`stdout`/`stderr`/`error`/`exit` listeners, safe write error callbacks, and fast-fail `unavailable` detection — eliminating uncaught `Error: write EPIPE` crashes.
  - Added automatic graceful fallback in `WalletVaultService` to the built-in Node `AES-256-GCM + scrypt` vault engine if the Rust sidecar cannot start, and updated `scripts/stage-sidecar.mjs` to purge stale cross-OS binaries before packaging.
- **1-Click In-Place Docker `xahaud` Image Upgrader & `--user 0:0` Mount Preservation (*My Node Ops*):**
  - Added `docker:upgradeImage` (**Pull & Upgrade Image**) with official `ghcr.io/xahau/xahaud` tag presets (`:latest`, `:release`, `:dev`, or custom tag) that pulls the target image and recreates `xahau-command-node` in place with `--user 0:0` — zero `xahaud.cfg` or `NuDB`/`RocksDB` ledger loss and zero host-drive UID permission errors.
- **Post-Quantum Node & Vault Readiness Audit (*My Node Ops*):**
  - Added a live **Post-Quantum Node & Vault Readiness Audit (Xahau `21337`)** card summarizing Rust Argon2id + AES-256-GCM 128-bit PQ vault posture, `xahaud` version & loopback admin isolation, and a 1-click jump to the Wallets PQ Public-Key Exposure Scanner.
- **macOS CI Runner Pin (`macos-14`) & GitHub Pages Showcase Sync:**
  - Pinned `macos-14` in `.github/workflows/build.yml` to avoid `macos-latest` runner queue cancellations, and synced `docs/index.html` (live at `https://petebiggam357.github.io/xahau-command-center/`) to `v0.1.1-beta`.

---

## [0.1.0-beta] — 2026-12-01

### Added — Beta Graduation: Hardened Multi-OS CI (macOS `.dmg` Fix), Local Copilot Xahau Routing, JSHooks Devnet Playground & Balance Rewards Trend Analytics
- **Natural-Language Local Copilot Routing for All 4 Xahau-Native MCP Tools (*Agent & MCP Hub*):**
  - Upgraded the zero-API-key Local Copilot (`xahau-command-router-v1`) to route plain-English prompts directly to `xahau_rewards_status`, `xahau_reserve_audit`, `xahau_hook_state_decode`, and `xahau_draft_claim_reward` (Tier 3 Human-in-the-Loop modal).
- **1-Click JSHooks & Xahau Testnet Hook Playground (*Hooks & Rewards Studio*):**
  - Added a quick-launch playground bar inside **SetHook, Recipes & State** with 1-click **Switch to JSHooks Devnet (`21338`)**, **1-Click Faucet Fund**, and **Load Starter Recipe** so Hook developers can test `SetHook` / `Invoke` end-to-end with zero Mainnet XAH risk.
- **Balance Rewards (`ClaimReward`) Income & Cumulative Trend (*Analytics & Tray*):**
  - Added a live **Balance Rewards Income** card summarizing recorded `ClaimReward` events in XAH & USD with a cumulative SVG sparkline, automatically tagged for CoinTracker/Koinly tax CSV exports.
- **Hardened Multi-OS Release CI (`.github/workflows/build.yml`):**
  - Added `CSC_IDENTITY_AUTO_DISCOVERY: false`, explicit job timeouts (`timeout-minutes: 30`), and per-ref concurrency guards so Linux `.AppImage`, Windows `.exe`, and macOS `.dmg` all build and attach reliably on tag releases.

---

## [0.0.4-alpha] — 2026-12-01

### Added — Xahau Reserve & Dust Sweeper, Multi-Slot Hook Chain (`0–9`) & `HookGrants`, Evernode Host Inspector, Burn2Mint (`Import`) Proof Decoder & 18 MCP Tools
- **Built-In Xahau Owner Reserve & Dust Sweeper (*Wallets & DeFi*):**
  - Added a dedicated **Reserve Sweeper** sub-tab that audits every owned ledger object (`0.2 XAH` owner reserve each) on any tracked wallet—surfacing zero-balance trustlines, dust token balances (return-to-issuer flow), stale open DEX offers, matured/expired escrows, and burnable XLS-35 URITokens with 1-click Human-in-the-Loop signing.
- **Multi-Slot Hook Chain Manager (`Slots 0–9`) & `HookGrants` Builder (*Hooks & Rewards Studio*):**
  - Upgraded `SetHook` across `install`, `reference`, and `delete` modes to target any Hook chain slot (`0–9`, automatically padding untouched preceding slots with no-op `{ Hook: {} }` entries) and attach cross-account `HookGrants` (`HookHash` + optional `Authorize` r-address).
- **Evernode (`EVR`) Host & HookState Telemetry Inspector (*Hooks & Rewards Studio*):**
  - Added an **Evernode (`EVR`) Host** sub-tab that queries any Evernode host or registry r-address directly via native Xahau RPC (`account_info`, `account_lines`, `account_objects`, `account_namespace`) to display host status, `XAH`/`EVR` balances, installed Hooks, Evernode lease URITokens, verified domain, and smart-decoded HookState rows.
- **Burn2Mint (`Import` / `tt = 97`) Proof & Blob Inspector (*Xahau Primitives* + *Inspector Drawer*):**
  - Added a **Burn2Mint (`Import`)** tab in **Xahau Primitives** to fetch on-ledger `Import` transactions or decode raw hex XPOP `Blob` proofs (`ImportVLSequence`, byte length, embedded JSON keys, and minted amount), plus an automatic **Burn2Mint Proof Card** inside the Deep Inspector Drawer.
- **4 New Xahau-Native MCP Tools (14 → 18 Tiered Tools):**
  - Added `xahau_rewards_status`, `xahau_hook_state_decode`, `xahau_reserve_audit` (Tier 1 Read-Only), and `xahau_draft_claim_reward` (Tier 3 Human-in-the-Loop modal draft) to the loopback MCP server (`127.0.0.1:18491/mcp`).
- **100% Xahau Brand Polish & Showcase Media Sync:**
  - Updated Command Deck Particle River lanes (`IOU / Remit`, `Hooks / Cron`, `URITokens`), Live Tape filter (`XAH`), My Node Ops (`xahaud` / `user@your-xahau-node`), and Xahau Academy (`Xahau Glossary`), and refreshed all 8 GitHub screenshots, animated tour GIF, and 1080p promo video.

---

## [0.0.3-alpha] — 2026-11-28

### Added — Zero-Bytecode HookHash Installer, Smart HookState Decoder, Multi-Wallet Rewards Matrix, XLS-56 SetRemarks, Live Hook Heartbeat & Xahau Codec Workbench
- **Zero-Bytecode `HookHash` Reference Installer, Hook Recipes & Smart `HookState` Decoder (*Hooks & Rewards Studio*):**
  - Added `SetHook` **Reference HookHash** mode (`mode: 'reference'`) to install already-deployed on-ledger Hooks with tiny fees and custom install-time `HookParameters`, alongside `.wasm` bytecode upload and 4 one-click **Hook Configuration Recipes** (Auto-Split, Payment Firewall, Cron Auto-Task, URIToken Guard).
  - Upgraded the `account_namespace` inspector with an automatic **Smart `HookState` Decoder** table rendering `UTF-8` strings, clickable 20-byte `r-addresses`, Xahau `XFL` 64-bit floats, and `uint64` counters.
- **Multi-Wallet Vault Rewards Sweeper Matrix & OS Claim Alerts (*Hooks & Rewards Studio*):**
  - Scans all tracked wallets in parallel, totals vault-wide accrued XAH, displays per-wallet 30-day cycle progress with 1-click sequential `ClaimReward` buttons, and triggers an optional native OS desktop notification whenever any tracked wallet hits `Claim Ready NOW`.
- **XLS-56 `SetRemarks` Studio & Decoded Remarks Inspector (*Xahau Primitives* + *Inspector Drawer*):**
  - Added full `SetRemarks` (`tt = 94`) transaction builder with 1-click `AccountRoot` `ObjectID` lookup, `tfImmutable` support, and mutable remark deletion.
  - Deep Inspector Drawer automatically extracts and displays **XLS-56 On-Ledger Remarks Badges** on inspected accounts and objects.
- **Visual SVG Hook Execution Flow Diagram & Live Layer-1 Hook Heartbeat (*Command Deck* + *Inspector Drawer*):**
  - Added an interactive **SVG Hook Execution Flow Diagram** (`Trigger Tx → WASM Hook → [ACCEPT / ROLLBACK] → Emitted Tx`) with instruction count and state-delta metrics in the Inspector Drawer.
  - Added a live **Layer-1 Hook Heartbeat Strip** inside the Command Deck Mempool Radar counting live `ACCEPT`, `ROLLBACK`, `EMITTED`, and `CRON` / `SETHOOK` activity with clickable inspection pills.
- **Xahau Developer Codec "Swiss-Army Knife" Workbench (*RPC Console & Time Machine*):**
  - Added a third tab inside Developer RPC Console with live **XFL 64-Bit Float Encoder/Decoder** (BE + LE hex + int64), **20-Byte AccountID ↔ Classic `r-Address` Converter**, **`HookOn` 256-Bit Bitmask Decoder**, and **UTF-8 ↔ Hex** tools.
- **Automated Multi-OS GitHub Releases (`.github/workflows/build.yml`):**
  - Added Rust `Swatinem/rust-cache@v2` caching and automatic GitHub Release notes generation so every `v*` tag compiles and publishes Linux `.AppImage`, Windows `.exe`, macOS `.dmg`, and `SHA256SUMS-*.txt`.

---

## [0.0.2-alpha] — 2026-11-28

### Added — Native Xahau Smart Contracts, Live Rewards Countdown, Manifest Validators & Xahau Gold Theme
- **Full Layer-1 Hooks Lifecycle (`SetHook`, `CronSet`, Hook Execution Tracer):**
  - **WebAssembly Hook Deployer & Deleter (`SetHook`):** Load any compiled `.wasm` file directly in **Hooks & Rewards Studio**, compute its SHA-512Half `HookHash` preview, visually select trigger transaction types via the auto-computed inverted **256-bit `HookOn` Bitmask Builder** (correctly handling non-inverted `ttINVOKE` bit 99), configure `HookNamespace`, `hsfOverride`, and `hsfNSDelete`, or delete Hook slot 0 in one click.
  - **Scheduled Layer-1 Cron (`CronSet` / XLS-75):** Schedule repeating autonomous on-ledger `Cron` ticks (`StartTime`, `RepeatCount`, `DelaySeconds`) or cancel active Crons (`tfCronUnset`).
  - **Deep Inspector Hook Execution & `EmitDetails` Tracer:** Inspecting any Hook-triggered or Hook-emitted transaction automatically decodes `meta.HookExecutions` (`ACCEPT`/`ROLLBACK`, decoded UTF-8 `HookReturnString`, instruction count, emit count, state deltas) and `EmitDetails` with clickable `EmitParentTxnID` hopping.
  - **Structured Governance & `UNLReport` Viewer:** Renders live `unl_report` + `server_info` metrics and clickable Active Validator Seat cards alongside an optional Raw JSON toggle.
- **Live 30-Day Balance Rewards Countdown & Claimable XAH Calculator:**
  - Calculates exact 30-day (`2,592,000s`) reward cycle progress, `Claim Ready NOW` / `Xd Yh Zm left` countdown, last/next claim dates, and estimated claimable XAH directly from `RewardLgrFirst`, `RewardTime`, and `RewardAccumulator`.
  - Adds a live clickable **4% APY Status Pill** directly in the Wallets & DeFi account header.
- **Manifest-Verified Xahau Validators & Live On-Ledger Token USD Pricing:**
  - Decodes base64 binary validator manifests from `vl.xahau.org` / `vl.xahau-test.net` via `xahau-binary-codec` to display real verified operator domains and manifest sequence numbers in **Validator Constellation**.
  - Computes live on-ledger `XAH` mid-prices, bid/ask spreads, and live `USD` valuations (`book_offers` × `XAH/USD` spot) for any Xahau token in **Tokens & DEX Explorer**.
- **Genuine Xahau Academy & Native 60fps Protocol Animations:**
  - Rewrote all 12 built-in lessons, 24-term searchable Glossary, and 12 official Xahau links to cover Xahau NetworkID (`21337`/`21338`), Reserves (`1 XAH` / `0.2 XAH`), Balance Rewards, Layer-1 Hooks, XLS-75 `CronSet`, XLS-35 URITokens, XLS-55 Remit, Governance Game, and self-hosted `xahaud` nodes.
  - Replaced XRPL-only AMM/Vault animations with interactive 60fps Xahau scenes for **Layer-1 Hooks Lifecycle (`accept()` / `rollback()` / `emit()`)** and **Native ~4% APY Balance Rewards Accumulator**.
- **Signature "Xahau Gold" Default HUD Theme:**
  - Introduced **Xahau Gold** (`xahau-gold`) as the default cockpit theme (with Cyber Cyan, Emerald Matrix, Solar Amber, and Midnight High-Contrast selectable in **Analytics & Settings**).

---

## [0.0.1-alpha] — 2026-11-28

### Added — Initial XAHAU Command Center Alpha Release
- **Native Xahau Network Support (`NetworkID 21337` Mainnet & `21338` Testnet / JSHooks Devnet):**
  - Connects directly to Xahau public WebSocket clusters (`wss://xahau.network/`, `wss://xahau.org/`, `wss://xahau-test.net/`, `wss://jshooks.xahau-test.net/`) or custom local `xahaud` nodes (`ws://127.0.0.1:6006/`).
  - Automatic Xahau **`NetworkID`** injection (`21337` Mainnet / `21338` Testnet) during transaction preflight and signing via the official `xahau` SDK (`xahau-binary-codec`).
  - Live **Xahau Testnet Faucet** integration (`https://xahau-test.net/accounts`).
  - Live **XAH/USD** spot pricing (CoinGecko / Bitrue) and interactive OHLCV technical charts (`15m / 1h / 4h / 1d` with EMA, SMA, Bollinger Bands, VWAP, RSI & MACD).
  - Live Xahau **dUNL Validator List** (`vl.xahau.org` / `vl.xahau-test.net`) and direct `xahaud` `feature` RPC amendment voting radar.
- **Xahau Native Protocol Primitives:**
  - **Balance Rewards (`ClaimReward`):** 1-click Opt-In & Claim XAH ~4% APY Balance Rewards right inside Wallets & DeFi.
  - **XLS-35 URITokens (`URITokenMint`, `URITokenBurn`, `URITokenCreateSellOffer`, `URITokenCancelSellOffer`, `URITokenBuy`):** Full transaction builders plus portfolio `URIToken` parsing from `account_objects`.
  - **Smart Contract Hooks & Cron (`SetHook`, `Invoke`, `CronSet`, `Cron`):** Live particle-river classification, Hook parameter builder (`Invoke`), and portfolio Hook counter.
  - **XLS-55 Remit (`Remit`):** Atomic multi-asset push payment transaction builder & live token extraction.
- **Process-Isolated Rust Cryptographic Vault (`xahau-vault-sidecar`):**
  - Argon2id (`64 MiB, t=3, p=1`) + AES-256-GCM (128-bit PQ-safe) + `zeroize::Zeroizing` RAM wiping.
  - Strict Vault Lock Privacy Shield, persisted Auto-Lock Timeout (`1m–2h / Never`), SHA-512 sealed `.xahauvault` backup/restore, Post-Quantum exposure scanner, and Hardware / Air-Gapped Cold QR signers.
- **Zero-Trust Loopback Agent & MCP Hub (`127.0.0.1:18491/mcp`):**
  - 14 tiered MCP tools (`read`, `automation`, `draft`) with rotatable 256-bit Bearer auth, built-in zero-key Xahau Local Copilot (`xahau-command-router-v1`), and BYO Ollama / OpenAI / Anthropic / Gemini support.
- **1-Click Local Docker `xahaud` Node Ops & SQLite Analytics:**
  - Provisions `ghcr.io/xahau/xahaud:latest` (`xahau-command-node`, peer port `21337`, loopback Admin RPC `127.0.0.1:5005`), generates `xahaud.cfg` & `validators-xahau.txt`, custom storage drive picker, embedded SQLite analytics, tax CSV export, and seamless in-place AppImage/binary updater.
