<p align="center">
  <img src="docs/banner.svg" alt="XAHAU Command Center — Real-Time Xahau Telemetry, Hooks &amp; Rewards Studio, Rust Vault, Docker Node &amp; MCP Hub" width="100%" />
</p>

<p align="center">
  <a href="https://petebiggam357.github.io/xahau-command-center/"><img src="https://img.shields.io/badge/website-Live%20Showcase-fbbf24?style=for-the-badge" alt="Live Showcase" /></a>
  <a href="https://github.com/petebiggam357/xahau-command-center/releases"><img src="https://img.shields.io/badge/version-v0.1.1--beta-f59e0b?style=for-the-badge" alt="Version" /></a>
  <a href="#xahau-network-support"><img src="https://img.shields.io/badge/network-Xahau%2021337%20%E2%80%A2%20Testnet%2021338-22d3ee?style=for-the-badge" alt="Network" /></a>
  <a href="#cross-platform-packaging"><img src="https://img.shields.io/badge/platforms-Linux%20%E2%80%A2%20Windows%20%E2%80%A2%20macOS-34d399?style=for-the-badge" alt="Platforms" /></a>
  <a href="#security--vault-architecture"><img src="https://img.shields.io/badge/security-Rust%20Argon2id%20%E2%80%A2%20PQC%20%E2%80%A2%20MCP-a78bfa?style=for-the-badge" alt="Security" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-64748b?style=for-the-badge" alt="License" /></a>
</p>

<p align="center">
  <strong>Command the live Xahau Network in real time — zero custody, local-first, and agent-ready.</strong><br/>
  Desktop App (<code>.AppImage</code>, <code>.exe</code>, <code>.dmg</code>) • Hooks / Rewards / URITokens / Remit • 3D Consensus Globe • Rust Argon2id Vault • 1-Click Docker <code>xahaud</code> • Built-In MCP Server
</p>

---

## Overview

**XAHAU Command Center** is a cross-platform desktop application (Linux `.AppImage`, Windows `.exe`, macOS `.dmg`) engineered to make the live **Xahau Network** (`NetworkID 21337` Mainnet & `21338` Testnet / JSHooks Devnet) visually tangible and agent-ready in real time—combining an embedded loopback-only **Agent & MCP Hub** (18 tiered MCP tools + slide-over Copilot drawer), a 60fps consensus & transaction visualization engine, a lit **3D Holographic Validator Globe** with Fresnel atmosphere & traveling consensus arcs, **Xahau Native Protocol Support** (**Balance Rewards `ClaimReward`**, **Multi-Slot Smart Contract Hooks `SetHook`/`HookGrants`/`Invoke`/`CronSet`**, **Evernode `EVR` Host Inspector**, **XLS-35 `URIToken*`**, **XLS-55 `Remit`**, **XLS-56 `SetRemarks`**, and **Burn2Mint `Import`**), live **Token Discovery & Pro DEX OHLCV Charts** (`XAH/USD` + on-ledger CLOB orderbooks), an encrypted Rust Argon2id multi-wallet vault (`xahau-vault-sidecar`) with **built-in Owner Reserve & Dust Sweeper**, **strict Locked Privacy Shield & configurable Auto-Lock Timeout**, a 1-click Docker **`xahaud`** node manager with `xahaud.cfg` diff studio, and embedded SQLite analytics with CoinTracker/Koinly tax CSV export.

<div align="center">

![XAHAU Command Center Animated Feature Tour](docs/media/xahau-command-center-tour.gif)

*Full 1080p Launch Promo Video: [`docs/media/xahau-command-center-promo.mp4`](docs/media/xahau-command-center-promo.mp4)*

</div>

### Visual Screenshot Tour

| Command Deck (Consensus, Particle River & L1 Hooks Heartbeat) | Wallets, Balance Rewards & Pro DeFi Studio (Rust Argon2id Vault) |
| :---: | :---: |
| ![Command Deck](docs/media/screenshots/01-command-deck.png) | ![Wallets & DeFi](docs/media/screenshots/02-wallets-defi.png) |

| 3D Holographic Xahau Validator & Consensus Globe | Tokens & Pro DEX Charts (EVR / XAH/USD OHLCV & CLOB) |
| :---: | :---: |
| ![3D Holographic Globe](docs/media/screenshots/03-3d-globe.png) | ![Tokens & Pro DEX](docs/media/screenshots/04-tokens-dex.png) |

| XLS-35 URIToken Studio & Collection Batch Minter | Hooks, Balance Rewards Sweeper, SetHook & CronSet Studio |
| :---: | :---: |
| ![URIToken Studio](docs/media/screenshots/05-uritoken-studio.png) | ![Hooks & Rewards Studio](docs/media/screenshots/06-hooks-rewards.png) |

| My Node Ops, Node Health Doctor & 1-Click Docker `xahaud` | Xahau Academy — 6 Interactive 60fps Protocol Animations |
| :---: | :---: |
| ![My Node Ops](docs/media/screenshots/07-node-ops.png) | ![Xahau Academy Animations](docs/media/screenshots/08-xahau-academy-animations.png) |

---

## Xahau Network Support

| Network Preset | Chain `NetworkID` | Primary WebSocket Endpoints | Explorer / Faucet |
| :--- | :---: | :--- | :--- |
| **Xahau Mainnet** | `21337` | `wss://xahau.network/`, `wss://xahau.org/` | [xahscan.com](https://xahscan.com) • `vl.xahau.org` |
| **Xahau Testnet** | `21338` | `wss://xahau-test.net/` | [test.xahscan.com](https://test.xahscan.com) • `https://xahau-test.net/accounts` |
| **Xahau JSHooks Devnet** | `21338` | `wss://jshooks.xahau-test.net/`, `wss://xahau-test.net/` | [test.xahscan.com](https://test.xahscan.com) • Faucet enabled |
| **Custom / Local `xahaud`** | Auto-detected | `ws://127.0.0.1:6006/` (or any saved profile) | Auto-detected from `server_info` |

> **Automatic `NetworkID` Protection:** Every transaction prepared for Xahau Mainnet (`21337`) or Testnet (`21338`) automatically reads `network_id` from `server_info`, injects `NetworkID` into `tx_json`, and serializes using the official `xahau` binary codec (`xahau-binary-codec`).

---

## Core Modules

| Module | What You See & Control |
| :--- | :--- |
| **Agent & MCP Hub (`Ctrl+J` Top Bar Drawer)** | Slide-over command drawer accessible from any screen without cluttering the 13-tab sidebar. Includes an embedded **Loopback-Only MCP JSON-RPC 2.0 Server (`127.0.0.1:18491/mcp`)** secured by a rotatable 256-bit Bearer token with 1-click Claude Desktop / Cursor / Antigravity JSON config & `curl` test, **18 Zero-Trust Tiered Tools** (**Tier 1** Read-Only Telemetry/`xahaud` RPC including `xahau_rewards_status`, `xahau_hook_state_decode`, `xahau_reserve_audit`, `account_namespace` & `unl_report`, **Tier 2** Cockpit UI & Docker Node Automation, **Tier 3** Human-in-the-Loop Tx Drafting including `xahau_draft_claim_reward` that ONLY opens the Signing Modal and NEVER signs autonomously), an **In-App Xahau Agent Copilot** supporting a **Built-in Local Copilot (Zero API Key)** (`xahau-command-router-v1`) plus BYO **Ollama / OpenAI / Anthropic Claude / Google Gemini** (OS-keyring-encrypted API key), and a live seed-redacted **Tool Audit Log**. |
| **Command Deck** | 60fps delta-time HTML5 Canvas **Live Consensus Core** (`OPEN → ESTABLISH → 80% QUORUM → VALIDATED`), 6-lane **Transaction Particle River** classifying `XAH Payment`, `IOU / Remit`, `DEX Orderbook`, `Hooks / Cron`, `URIToken`, `Rewards / Gov / Remarks`, `TrustLine`, and `Escrow / Check`, **Live Mempool & Open-Ledger Fee-Pressure Radar** with **Live Layer-1 Hooks & Cron Heartbeat Strip** (`ACCEPT` / `ROLLBACK` / `EMITTED` / `CRON` counters + clickable tx inspect pills), **Whale Radar** (with optional WebAudio synth chime), scrolling **Validated Ledger Chain**, live **XAH/USD HUD Ticker**, toggleable **Live FPS / Latency / Heap Perf HUD**, **Saved Custom `xahaud` Endpoint Profiles**, and click-to-inspect live transaction tape with **Interactive Account Fund-Flow Graph**, **SVG Hook Execution Flow Diagram (`HookExecutions` / `EmitDetails`)**, and **XLS-56 Decoded `Remarks` Badges** in the Inspector Drawer. |
| **3D Holographic Globe** | Lazy-loaded interactive **Three.js WebGL2** validator & peer topology globe featuring lit bathymetric ocean specular shading, topographic continent relief & glowing city/hub light clusters, a custom **GLSL Fresnel Atmosphere Shader**, deep-space starfield & tilted orbital telemetry rings, **3D Xahau UNL Validator Beacons**, **traveling photon packets** along geodesic consensus arcs, a **3D Ledger-Close Quorum Shockwave Ring**, live **hover tooltips**, **All / UNL / Validators / Peers** layer filters, smooth zoom/reset controls, and click-to-inspect right-side **Node Details drawer**. |
| **Validator Constellation** | Live Xahau UNL Validator List (`vl.xahau.org` / `vl.xahau-test.net`) with **binary manifest domain decoding** (verifying operator domains & manifest sequences directly via `xahau-binary-codec`), UNL filters, agreement scores, `xahaud` version breakdown, live `validationReceived` vote pulses, and **Xahau Amendment Voting Radar** queried directly from `xahaud` `feature` RPC (tracking `Hooks`, `URIToken`, `BalanceRewards`, `Remit`, `Import`, `Cron`, `Remarks`, `GovernanceGame`, etc.). |
| **Tokens & DEX Explorer** | Curated Xahau ecosystem tokens (`EVR` Evernode, GateHub `USD`/`EUR`/`XRP`) + **Live on Stream** real-time token discovery capturing multi-token `OfferCreate`/`Payment`/`Remit`/`TrustSet` stream assets with canonical 40-hex currency encoding & direct on-ledger RPC discovery (`gateway_balances` + `account_info` + `book_offers` against native `XAH`), **live on-ledger XAH & USD mid-price derivation** (`book_offers` × `XAH/USD` spot), **Pinned / Custom Token** persistence, **Pro Interactive OHLCV Trading Charts & Technical Indicators** (`XAH/USD` via Bitrue / CoinGecko; Candlesticks, Heikin-Ashi, Area, EMA/SMA/Bollinger/VWAP/RSI/MACD), **Issuer Risk Flags**, **Xahau CLOB Best Bid/Ask & Spread Summary**, **60fps Depth Wall**, and **XAH/USD Price Target Alerts**. |
| **Token Launcher & Batch Airdrop** | Guided **Classic Xahau IOU** launcher (Issuer + Distributor two-wallet architecture), 1-click presets, live 3-char / 160-bit 40-hex currency validation, `TransferRate` & `TickSize` encoding, governance flags (`DefaultRipple`, `Clawback`, `RequireAuth`, `NoFreeze`), live **`xahau.toml`** generation & linting, and **CSV Batch Airdrop Studio** with downloadable receipt CSV. |
| **URIToken Studio (`XLS-35`)** | 100% native Xahau **XLS-35 URIToken** studio supporting **1-of-1 `URITokenMint`** (256-byte URI check, `tfBurnable`, optional SHA-512Half `Digest` & instant list price), **Collection Batch Minter** with exact `0.2 XAH` owner reserve math, **Owned URIToken Manager** (`URITokenCreateSellOffer`, `URITokenCancelSellOffer`, `URITokenBuy`, `URITokenBurn`), and an XLS-35 Pre-Launch Checklist. |
| **Wallets, Rewards & Pro DeFi Studio** | Process-isolated **Rust Argon2id + AES-256-GCM (128-bit PQ-Safe) + Zeroize Vault (`xahau-vault-sidecar`)** with **Strict Vault Lock Privacy Shield** and persisted **Auto-Lock Timeout** (`1m / 5m / 15m / 30m / 60m / 2h / Never`). Includes **Built-In Xahau Owner Reserve & Dust Sweeper** (reclaim trapped `0.2 XAH` reserves from empty trustlines, dust balances, stale DEX offers, matured escrows & burnable URITokens), **Live 30-Day Balance Rewards Countdown Pill & 1-Click `ClaimReward`**, **Quick Hook `Invoke`**, live **`URIToken` & `Hook` object parsing** + inline `URITokenMint`/`SellOffer`/`Burn`, **Live Post-Quantum Public-Key Exposure Scanner**, **SHA-512 Integrity-Sealed `.xahauvault` Backup/Restore**, **Offline Printable Cold Recovery Sheet**, **1-Click Account Security & Reserve Audit (.md)**, **Open-SDK Hardware & Cold Wallet Hub** (**Ledger WebHID USB**, **Trezor**, **Keystone 3 Pro**, **Tangem**, **D'CENT / Ellipal**, **Xaman**), **Smart Address Book & Destination-Tag Guard**, **X-Address decode**, **Escrow Vesting**, **Payment Channels**, **RegularKey Rotation**, **Multi-Sign**, and **1-Click Xahau Testnet Playground**. |
| **Hooks & Rewards Studio** | Complete native Xahau smart-contract & rewards cockpit: **Live 30-Day Balance Rewards Countdown, Progress Bar & Claimable XAH Calculator** + **Multi-Wallet Vault Rewards Sweeper Matrix** (scan all tracked wallets at once, total accrued XAH, claim sequentially, and fire OS Desktop Alerts when ready), **Multi-Slot Hook Chain Manager (`Slots 0–9`) & `HookGrants` Builder** with **Zero-Bytecode `HookHash` Reference Installer & `.wasm` Uploader (`SetHook`)**, **1-Click Hook Configuration Recipes** & interactive inverted **`HookOn` bitmask builder**, **Hook `Invoke` Builder**, **Smart `HookState` Namespace Decoder** (auto-decoding `UTF-8`, 20-byte `r-addresses`, `XFL` 64-bit floats & `uint64`), **Scheduled Layer-1 Cron (`CronSet` / XLS-75)**, **Evernode (`EVR`) Host & HookState Telemetry Inspector**, and **Structured Governance Game / `UNLReport` Validator Seat Cards**. |
| **Xahau Primitives Studio** | Native **XLS-55 `Remit`** atomic multi-asset push builder (bundle XAH + multiple IOUs + optional `Inform` Hook in one transaction), **XLS-56 `SetRemarks`** on-ledger object tagger (with 1-click AccountRoot ObjectID lookup, `tfImmutable` & mutable deletion), **Burn2Mint (`Import` / `tt = 97`) Proof & Blob Inspector** (also integrated into the Deep Inspector Drawer), 1-click issuer **`AccountSet`** flags & regulated **`Clawback`**, and **`/.well-known/xahau.toml`** generator, linter & 1-click on-ledger `Domain` linker. |
| **RPC Console & Time Machine** | Interactive **`xahaud` JSON-RPC / WebSocket Playground** (`server_info`, `fee`, `account_info`, `account_objects`, `unl_report`, `book_offers` on `XAH/EVR`, `gateway_balances`, `ledger_entry`), **Ledger Time Machine** to step across historical validated ledgers, and an embedded **Xahau Developer Codec Workbench** (**XFL 64-bit Float Encoder/Decoder**, **20-Byte AccountID ↔ `r-Address` Converter**, **`HookOn` 256-Bit Bitmask Inspector**, and **UTF-8 ↔ Hex** utility). |
| **My Node Ops & Docker (`xahaud`)** | **1-Click Cross-Platform Docker `xahaud` Launcher & In-Place Image Upgrader** (`ghcr.io/xahau/xahaud:latest` / `:release` / `:dev` tag picker, `--user 0:0` mount preservation with zero config/ledger loss, container `xahau-command-node`, Mainnet `21337` / Testnet `21338`, loopback-only host admin `127.0.0.1:5005`, peer port `21337`), **Post-Quantum Node & Vault Readiness Audit**, **Automatic Node Health Doctor & 5-Stage Sync Tracker**, **Custom Storage Drive & Folder Picker** (`fs.statfs` free-space monitoring), **Visual `xahaud.cfg` & `validators-xahau.txt` Diff Studio** with timestamped `.bak` auto-backups, SSH-tunneled admin telemetry, and **Auto-Detecting Local/Docker Log Tailer**. |
| **Analytics, Themes & Diagnostics** | Embedded **WebAssembly SQLite (`command-center.sqlite`)** recording ledger throughput & tracked wallet transaction journals, **Portfolio Net Worth Trend & Asset Allocation**, **1-click CoinTracker/Koinly Tax CSV** & raw CSV export, **5 HUD Themes** (defaulting to signature **Xahau Gold**, plus Cyber Cyan, Emerald Matrix, Solar Amber & Midnight HC), **Redacted Diagnostics Export** (auto-strips seeds), **OS System Tray Mode**, **30s Background Node Watchdog**, and **Seamless In-Place App Updater** (`SHA-256` verification + atomic Linux `.AppImage` swap with `.prev.bak` rollback). |
| **Xahau Academy (Education)** | 100% native Xahau interactive academy with **12 Xahau-focused lessons** (NetworkID `21337`, Balance Rewards, Layer-1 Hooks, XLS-75 `CronSet`, XLS-35 URITokens, XLS-55 Remit, Governance Game & `xahaud`), **6 Interactive 60fps Xahau Protocol Animations** (including interactive `accept`/`rollback`/`emit` Hook Lifecycle & 30-day Balance Rewards Accumulator), **mastery progress tracking**, **Interactive Reserve & Fee Simulator** (`1 XAH` base + `0.2 XAH` owner reserve), **24-term searchable Xahau Glossary**, and curated official Xahau docs & explorer links. |

---

## System Architecture

```mermaid
flowchart LR
  subgraph EXT["Xahau Network, External MCP Clients, Docker & Hardware"]
    PUB["Xahau WS Clusters (Mainnet 21337 / Testnet 21338 / JSHooks)"]
    DIR["vl.xahau.org UNL, Xahscan, CoinGecko & Bitrue Spot/OHLC APIs"]
    MCPCLI["External MCP Agents (Claude Desktop / Cursor / Antigravity)"]
    DOCKER["Local Docker Engine (xahaud Container — Port 21337)"]
    DRIVE["Custom Storage Drive (Internal NVMe / External SSD)"]
    HW["Ledger WebHID, Trezor Bridge/WebUSB, Keystone/Tangem/Xaman Cold QR"]
  end

  subgraph RUST["Process-Isolated Rust Sidecar (Zero Network)"]
    RV["xahau-vault-sidecar (Argon2id + AES-256-GCM + Zeroize)"]
  end

  subgraph MAIN["Electron Main Process (Isolated Security Boundary)"]
    STREAM["Resilient WS Failover Pool + 25s Stall Watchdog"]
    MCP["Loopback MCP Server (127.0.0.1:18491) + AI Copilot Runtime"]
    VAULT["Vault Orchestrator (xahau SDK + NetworkID Auto-Inject)"]
    DOCKSVC["DockerNodeService (xahaud.cfg + Drive Picker + Config Diff)"]
    SQL["SQLite Analytics (sql.js) + CSV Export"]
    TRAY["System Tray Watchdog + AutoUpdater"]
  end

  subgraph UI["Renderer Cockpit (React + TS + 60fps Canvas2D + Three.js)"]
    DECK["Command Deck + 3D Fresnel Globe + Validators + Token Search"]
    AGENT["Top-Bar Slide-Over Agent & MCP Hub Drawer (Ctrl+J)"]
    WALLET["Wallets, ClaimReward, Token Launcher, URITokens & Hooks"]
    NODE["My Node Ops (xahaud) + Analytics + Xahau Academy"]
  end

  PUB --> STREAM
  DIR --> STREAM
  MCPCLI -- "Bearer Auth (127.0.0.1)" --> MCP
  MCP <--> STREAM
  MCP <--> VAULT
  MCP <--> DOCKSVC
  MCP <--> AGENT
  DOCKER --> DOCKSVC
  DRIVE --> DOCKSVC
  HW --> WALLET
  RV <--> VAULT
  STREAM --> SQL
  STREAM --> TRAY
  VAULT --> STREAM
  STREAM --> DECK
  STREAM --> WALLET
  DOCKSVC --> NODE
  SQL --> NODE
```

---

## Quick Start

### Option 1: Launch a Packaged Release (`v0.1.1-beta`)

Download the package for your operating system from the **Releases** page:

- **Linux (`.AppImage`):**
  ```bash
  chmod +x XAHAU-Command-Center-0.1.1-beta-linux-x86_64.AppImage
  ./XAHAU-Command-Center-0.1.1-beta-linux-x86_64.AppImage
  ```
  > **Ubuntu / Debian tip:** If AppArmor user-namespace restrictions or missing FUSE2 prevent direct launch, run with `--appimage-extract-and-run --no-sandbox`. On first AppImage launch, the desktop dock icon is automatically registered in `~/.local/share/icons` and `~/.local/share/applications`.
- **Windows (`.exe`):** Run `XAHAU-Command-Center-0.1.1-beta-win-x64-setup.exe` (installer) or `XAHAU-Command-Center-0.1.1-beta-win-x64-portable.exe` (standalone portable binary).
- **macOS (`.dmg`):** Open `XAHAU-Command-Center-0.1.1-beta-mac-arm64.dmg` (Apple Silicon) and drag **XAHAU Command Center** to Applications.

#### Verify Release Checksums (SHA-256)

Every release attaches per-platform SHA-256 manifests (`SHA256SUMS-linux.txt`, `SHA256SUMS-win.txt`, `SHA256SUMS-mac.txt`) so you can cryptographically verify your download before running:

```bash
# Linux (Ubuntu / Debian)
sha256sum -c SHA256SUMS-linux.txt

# macOS
shasum -a 256 -c SHA256SUMS-mac.txt

# Windows (PowerShell)
Get-FileHash .\XAHAU-Command-Center-0.1.1-beta-win-x64-setup.exe -Algorithm SHA256
```

### Option 2: Run From Source (Development)

**Prerequisites:** Node.js `>=18.19` (Node 20 LTS recommended), `npm`, and Rust (`cargo` / `rustc`) for compiling the native vault sidecar.

```bash
npm install
npm run build:rust
npm run dev
```

### Verification & Tests

```bash
cargo test --manifest-path rust-vault/Cargo.toml  # 2 Rust Argon2id + ed25519/secp256k1 unit tests
npm run typecheck                                 # Strict TS checks for renderer & Electron
npm test                                          # 144 Vitest tests across 23 suites
npm run build                                     # Vite + esbuild + staged Rust sidecar
```

---

## Managing Your Own `xahaud` Node

Open **My Node Ops** in the left navigation rail:

1. **Choose a Storage Drive / Folder:** In **1-Click Docker Node**, click **Browse Drive / Folder…** to pick any fast internal NVMe, secondary hard drive, or external SSD for your `NuDB` / `RocksDB` ledger database. Free disk space is checked live (`fs.statfs`) with low-space warnings (`< 30 GB`).
2. **1-Click Local Docker `xahaud` Node:** Pick Network (`Mainnet 21337` / `Testnet 21338` / `Devnet`), Hardware Sizing (`16 GB` / `32 GB` / `64 GB+`), and Backend (`NuDB` / `RocksDB`), then click **Provision & Launch**. Admin RPC (`127.0.0.1:5005`) and WS (`127.0.0.1:6006`) are bound strictly to loopback, while peer gossip runs on port `21337`.
3. **Visual `xahaud.cfg` Diff Studio:** Edit `xahaud.cfg` and `validators-xahau.txt` with live red/green unified line diffs and automatic timestamped `.bak` backups before saving.
4. **Remote VPS (Secure SSH Tunnel):**
   ```bash
   ssh -N -L 5005:127.0.0.1:5005 -L 6006:127.0.0.1:6006 user@your-xahau-node
   ```
   Leave the app pointed at `http://127.0.0.1:5005`, click **Poll Node**, or enable the **30s Background Node Watchdog** under **Analytics & Tray**.

---

## Cross-Platform Packaging

```bash
npm run dist:linux   # -> release/XAHAU-Command-Center-0.1.1-beta-linux-x86_64.AppImage
npm run dist:win     # -> release/XAHAU-Command-Center-0.1.1-beta-win-x64-{setup,portable}.exe
npm run dist:mac     # -> release/XAHAU-Command-Center-0.1.1-beta-mac-arm64.dmg
```

---

## Keyboard Shortcuts & Performance

| Control | Action |
| :--- | :--- |
| `Ctrl+J` / `Cmd+J` | Toggle **Agent & MCP Command Hub** slide-over drawer (Copilot Chat, Local MCP Server & Audit Log) |
| `Ctrl+K` / `Cmd+K` | Open Universal Command Palette (inspect address, tx hash, ledger, or switch modules) |
| `Ctrl+B` / `Cmd+B` | Toggle Full-Bleed Widescreen Focus Mode (collapse/expand left navigation rail) |
| `Alt+1` … `Alt+9` | Instant keyboard jump between primary modules (Command, Wallets, Globe, Validators, Tokens, Launcher, URIToken Studio, Hooks & Credit, Node Ops) |
| `Esc` | Close Command Palette, Signing Modal, Agent/MCP Drawer, Quick-Start, or Inspector Drawer |
| Top Bar **Agent / MCP** | Open the Agent & MCP Hub drawer from any screen (with live green dot when MCP Server is listening) |
| Top Bar **?** | Re-open the Quick-Start Guide & 1-Click Xahau Testnet Playground anytime |
| Top Bar **Volume** | Toggle optional subtle WebAudio synth ping for Whale Radar & Watchlist hits |
| Top Bar **Gauge** | Toggle live **FPS / tx/s / WS Latency / JS Heap MB** Performance HUD |
| Top Bar **Pause** | Freeze live animations while background telemetry, SQLite logging & alerts keep running |
| Top Bar **Sparkles** | Toggle **Reduced Motion** mode for low-power laptops |

- **Cold-Boot & Binary Size Optimization:** All 12 secondary decks are code-split via `React.lazy()` so startup only parses the Command Deck, `dist-electron/main.js` is minified with `esbuild`, duplicate bundled `node_modules` are pruned from `app.asar`, and installers trim unused Chromium locales.

---

## Security & Vault Architecture

- **Process-Isolated Rust Cryptographic Vault (`rust-vault/xahau-vault-sidecar`) & Strict Lock Privacy:** Secret seeds are encrypted at rest in `userData/wallet-vault-rust.enc.json` (`0600` permissions) using **Argon2id** (`64 MiB, 3 iterations`) + **AES-256-GCM** (retaining **128-bit post-quantum security** against Grover's algorithm). Decrypted keys live exclusively inside the separate native Rust process in `Zeroizing` buffers that deterministically wipe RAM to `0x00` on lock, timeout, or exit.
- **Zero-Trust Loopback MCP Server & Human-in-the-Loop Agent Guardrails:** The optional MCP server binds strictly to `127.0.0.1:18491`, requires a rotatable 256-bit Bearer token (timing-safe comparison), allowlists read-only `xahaud` RPCs, enforces `VAULT_LOCKED` on portfolio/draft tools, redacts seeds from audit logs, and **never signs or broadcasts transactions autonomously**.
- **SHA-512 Integrity-Sealed `.xahauvault` Backups & Live PQ Exposure Scanner:** Export and restore portable encrypted backups sealed with a **SHA-512 cryptographic integrity hash** (compatible with both `.xahauvault` and `.xrplvault` formats), audit every account for on-ledger `SigningPubKey` exposure, or print an offline Cold Recovery Sheet.
- **Exchange Destination-Tag Guard & X-Address Support:** Automatically warns before sending to known exchanges or saved tagged contacts without a Destination Tag, and natively decodes X-Addresses.
- **Hardened Electron Session:** Strict CSP, `contextIsolation: true`, `nodeIntegration: false`, renderer `sandbox: true`, top-level navigation lock (`will-navigate`), and permission denial (permitting only Ledger USB `0x2c97` over WebHID and Trezor `0x1209`/`0x534c` over WebUSB).
- **Human-in-the-Loop Pre-Flight Gate:** Every transaction runs live `Sequence`, `NetworkID` (`21337`/`21338`), `Fee` cap, unfunded-reserve, and `lsfRequireDestTag` checks before presenting a network-aware confirmation modal.

---

## Support & Donations

**XAHAU Command Center** is 100% free and open-source. If you find it useful and want to support ongoing development, you can send an optional **XAH / Xahau** tip or donation to:

```text
rNTfyfJaYFbcqSwTKxNwTC322zFziC5LiE
```

*(Classic Xahau / XRPL address — no Destination Tag required.)*

---

## Contributing & Security

- **Contributing Guide:** See [CONTRIBUTING.md](CONTRIBUTING.md) for local Rust + Electron dev setup, testing checklist, and PR guidelines.
- **Security Policy:** See [SECURITY.md](SECURITY.md) for responsible disclosure and release binary verification instructions.

---

## License

Licensed under the [MIT License](LICENSE).
