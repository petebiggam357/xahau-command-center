# Changelog

All notable changes to **XAHAU Command Center** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
