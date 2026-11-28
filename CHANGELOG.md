# Changelog

All notable changes to **XAHAU Command Center** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
