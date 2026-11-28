import type { NavTab } from './types';

export type EducationCategory =
  | 'fundamentals'
  | 'defi'
  | 'security'
  | 'nodeops'
  | 'command-center';

export interface EducationExternalLink {
  label: string;
  url: string;
  description: string;
  group: 'Official Docs' | 'Learning & Dev' | 'Explorers & Data' | 'Node & Open Source';
}

export interface EducationLesson {
  id: string;
  category: EducationCategory;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  readMinutes: number;
  title: string;
  summary: string;
  appTab?: NavTab;
  appCta?: string;
  keyTakeaways: string[];
  sections: Array<{
    heading: string;
    body: string;
  }>;
  proTip: string;
  links: Array<{ label: string; url: string }>;
}

export interface GlossaryTerm {
  term: string;
  category: 'Protocol' | 'DeFi' | 'Security' | 'Node Ops';
  definition: string;
}

export const EDUCATION_CATEGORY_META: Record<
  EducationCategory,
  { label: string; badgeClass: string }
> = {
  fundamentals: {
    label: 'Xahau Fundamentals',
    badgeClass: 'bg-amber-500/15 border-amber-400/40 text-amber-200',
  },
  defi: {
    label: 'Hooks, Rewards & DEX',
    badgeClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200',
  },
  security: {
    label: 'Security & Custody',
    badgeClass: 'bg-violet-500/15 border-violet-400/40 text-violet-200',
  },
  nodeops: {
    label: 'Governance & xahaud Ops',
    badgeClass: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200',
  },
  'command-center': {
    label: 'Command Center Mastery',
    badgeClass: 'bg-fuchsia-500/15 border-fuchsia-400/40 text-fuchsia-200',
  },
};

export const EDUCATION_LESSONS: EducationLesson[] = [
  {
    id: 'xahau-consensus-networkid',
    category: 'fundamentals',
    level: 'Beginner',
    readMinutes: 4,
    title: 'Xahau Consensus, NetworkID (21337) & 3.5s Finality',
    summary:
      'How Xahau delivers deterministic 3–5 second finality with zero Proof-of-Work mining, plus why NetworkID protects every signed transaction from cross-chain replay.',
    appTab: 'command',
    appCta: 'Watch Live Consensus Core',
    keyTakeaways: [
      'Xahau closes ledgers every ~3.5 seconds via Federated Byzantine Agreement with an 80% UNL supermajority.',
      'Every transaction on Xahau Mainnet MUST include NetworkID: 21337 (Testnet & JSHooks Devnet use 21338) to prevent replay attacks against XRPL.',
      'Once a ledger reaches 80% UNL validation, settlement is final and irreversible—no block reorgs.',
    ],
    sections: [
      {
        heading: 'Purpose-Built Smart Contract Sidechain in the XRPL Ecosystem',
        body: 'Xahau is a standalone Layer-1 ledger powered by the xahaud engine (an evolution of rippled) featuring native WebAssembly Hooks, Balance Rewards, XLS-35 URITokens, XLS-55 Remit, and on-ledger Governance. Its native gas and reserve asset is XAH (1 XAH = 1,000,000 drops).',
      },
      {
        heading: 'Why NetworkID Matters on Every Transaction',
        body: 'Because Xahau shares classic r-address encoding with XRPL, Xahau enforces XLS-32 NetworkID (> 1024) inside every signed transaction blob. XAHAU Command Center automatically injects NetworkID 21337 (Mainnet) or 21338 (Testnet/Devnet) during preflight so your transactions never fail with telNETWORK_ID_MAKES_TX_NON_CANONICAL.',
      },
    ],
    proTip:
      'Use the Top HUD Network Switcher to hop between Mainnet (21337), Testnet (21338), and JSHooks Devnet without restarting the app.',
    links: [
      { label: 'Xahau Official Documentation', url: 'https://docs.xahau.network/' },
      { label: 'Xahau Network Portal', url: 'https://xahau.network/' },
    ],
  },
  {
    id: 'xahau-reserves-and-fees',
    category: 'fundamentals',
    level: 'Beginner',
    readMinutes: 4,
    title: 'XAH Account Reserves (1 XAH Base / 0.2 XAH Owner) & Fee Burn',
    summary:
      'Understand Xahau’s ultra-low account activation reserve, per-object owner reserve, and how dynamic fee escalation defeats spam.',
    appTab: 'wallets',
    appCta: 'Inspect Your Reserve Breakdown',
    keyTakeaways: [
      'Activating a new Xahau account requires a base reserve of just 1 XAH (governed dynamically by the Governance Game).',
      'Each ledger object you own (TrustLine, Open DEX Offer, URIToken, Hook, Cron, or Escrow) locks only 0.2 XAH until removed.',
      'Standard transactions cost 10 drops (0.00001 XAH), while Hook execution fees scale proportionally to WASM instruction count.',
    ],
    sections: [
      {
        heading: 'Accessible Layer-1 Account Activation',
        body: 'Xahau lowered the base reserve to 1 XAH and incremental owner reserve to 0.2 XAH so everyday users, developers, and Hook-powered apps can onboard accounts at negligible capital cost while still preventing unbounded ledger bloat.',
      },
      {
        heading: 'Dynamic Fee Escalation & Hook Compute Metering',
        body: 'When open-ledger demand spikes, xahaud automatically raises the open-ledger fee auction so spam floods become uneconomical while regular users still pay fractions of a cent. When a transaction invokes a WebAssembly Hook, xahaud meters the Hook’s worst-case instruction count and requires an appropriately sized Fee.',
      },
    ],
    proTip:
      'Close unused TrustLines, cancel stale DEX offers, or burn unwanted URITokens to immediately reclaim 0.2 XAH per object back into spendable balance.',
    links: [
      { label: 'Xahau Reserves & Fees Docs', url: 'https://docs.xahau.network/' },
      { label: 'Xahscan Live Metrics', url: 'https://xahscan.com/' },
    ],
  },
  {
    id: 'xahau-balance-rewards',
    category: 'defi',
    level: 'Beginner',
    readMinutes: 5,
    title: 'Native ~4% APY Balance Rewards (ClaimReward & Accumulator)',
    summary:
      'How Xahau rewards active XAH holders natively at Layer 1 with zero staking lockups, zero slashing, and monthly self-custodial ClaimReward minting.',
    appTab: 'vaults',
    appCta: 'Open Balance Rewards & Countdown',
    keyTakeaways: [
      'Your first ClaimReward transaction opts your account into the on-ledger RewardAccumulator (setting RewardLgrFirst and RewardTime).',
      'Rewards accrue based on your time-weighted average XAH balance (Area-Under-the-Curve) with zero lockup—your XAH remains 100% liquid.',
      'After each ~30-day RewardDelay (2,592,000 seconds), submitting ClaimReward mints your accrued XAH directly to your wallet.',
    ],
    sections: [
      {
        heading: 'Area-Under-the-Curve Fair Accounting',
        body: 'Instead of gaming snapshot dates, Xahau tracks RewardAccumulator = Σ(balance × ledgers_elapsed) whenever your account balance changes. When you claim after 30 days, the protocol divides your accumulator by elapsed ledgers to find your true average balance and mints your proportional share (~4% annualized target).',
      },
      {
        heading: 'Self-Custodial & Hardware-Wallet Friendly',
        body: 'You never delegate custody to a validator or lock funds in a third-party contract. Even cold storage and Ledger hardware accounts can opt in and claim monthly directly from XAHAU Command Center’s Hooks & Rewards Studio.',
      },
    ],
    proTip:
      'Watch the live 30-day countdown pill right in your Wallet header—as soon as it turns green (CLAIM READY NOW), one click previews and submits ClaimReward.',
    links: [
      { label: 'Xahau Balance Rewards Spec', url: 'https://docs.xahau.network/features/protocol-reference/transactions/transaction-types/claimreward' },
    ],
  },
  {
    id: 'xahau-layer1-hooks',
    category: 'defi',
    level: 'Intermediate',
    readMinutes: 6,
    title: 'Layer-1 WebAssembly Hooks (SetHook, Invoke, accept / rollback / emit)',
    summary:
      'Master Xahau’s signature smart-contract engine: lightweight WebAssembly modules attached directly to accounts that inspect, approve, reject, or emit transactions at consensus speed.',
    appTab: 'vaults',
    appCta: 'Open SetHook & Invoke Studio',
    keyTakeaways: [
      'Hooks are small, deterministic WebAssembly (.wasm) programs installed onto any Xahau account via SetHook.',
      'A 256-bit HookOn bitmask controls exactly which transaction types wake up a Hook (Payment, Invoke, Remit, Cron, etc.).',
      'Every Hook ends by calling accept(), rollback(), or emitting autonomous child transactions via emit()—all visible in the Inspector Drawer.',
    ],
    sections: [
      {
        heading: 'Before-Execution Logic & Atomic Rollbacks',
        body: 'Unlike EVM chains where contracts only run when called directly, a Xahau Hook can intercept both incoming and outgoing transactions on your account. A Carbon-Split Hook can automatically route 1% of every incoming payment to a charity wallet, or a Firewall Hook can call rollback() to reject unauthorized withdrawals before balances ever change.',
      },
      {
        heading: 'HookState Namespaces & Emitted Transactions',
        body: 'Each Hook stores persistent key-value data inside a 32-byte HookNamespace (inspectable via account_namespace RPC). Hooks can also emit new on-ledger transactions (tagged with EmitDetails and EmitParentTxnID) that validators automatically execute in subsequent ledgers.',
      },
    ],
    proTip:
      'Click any Hook-triggered transaction in the Live Stream or Inspector Drawer to see its decoded HookExecutions trace (ACCEPT/ROLLBACK, return string, instruction count, and parent EmitDetails).',
    links: [
      { label: 'Hooks Builder Online IDE', url: 'https://hooks-builder.xrpl.org/' },
      { label: 'Xahau Hooks Developer Docs', url: 'https://docs.xahau.network/' },
    ],
  },
  {
    id: 'xahau-cronset-xls75',
    category: 'defi',
    level: 'Intermediate',
    readMinutes: 4,
    title: 'Scheduled On-Ledger Automation with CronSet (XLS-75)',
    summary:
      'Trigger recurring Hook executions directly inside Xahau consensus without running off-chain bots, cron servers, or keeper networks.',
    appTab: 'vaults',
    appCta: 'Open CronSet Scheduler',
    keyTakeaways: [
      'CronSet schedules up to 256 future on-ledger Cron ticks defined by StartTime, RepeatCount, and DelaySeconds.',
      'Validators deterministically execute each Cron pseudo-transaction when ledger close time reaches the scheduled timestamp.',
      'Pairing CronSet with a Hook whose HookOn includes Cron enables trustless DCA, vesting releases, payroll, and recurring reward claims.',
    ],
    sections: [
      {
        heading: 'Zero Off-Chain Keepers Required',
        body: 'Traditional smart-contract chains cannot wake themselves up on a timer—they rely on centralized keeper bots that can go offline. Xahau’s XLS-75 amendment embeds a native scheduler right into Layer 1 so time-triggered logic executes reliably as long as the network produces ledgers.',
      },
      {
        heading: 'Clean Cancellation & Reserve Reclaim',
        body: 'An active Cron object reserves 0.2 XAH. Once RepeatCount reaches zero—or whenever you submit CronSet with tfCronUnset (Flags: 1)—the Cron object is removed and your 0.2 XAH owner reserve unlocks automatically.',
      },
    ],
    proTip:
      'Remember to check the "Cron" box in the HookOn bitmask grid when deploying your Hook via SetHook so your Hook actually triggers when the scheduled Cron fires!',
    links: [
      { label: 'Xahau Protocol Reference', url: 'https://docs.xahau.network/' },
    ],
  },
  {
    id: 'xahau-uritokens-xls35',
    category: 'defi',
    level: 'Beginner',
    readMinutes: 5,
    title: 'XLS-35 URITokens: Ultra-Lean Native NFTs on Xahau',
    summary:
      'Why Xahau replaced multi-object NFToken pages with XLS-35 URITokens—cleaner ownership, built-in sell offers, and simpler Hook interoperability.',
    appTab: 'nftstudio',
    appCta: 'Open URIToken Studio',
    keyTakeaways: [
      'Each URIToken is a single first-class ledger object carrying its Owner, Issuer, URI, optional SHA-512Half Digest, and optional sale Amount.',
      'Minting with an Amount lets you list a URIToken for sale in a single atomic URITokenMint transaction—no separate offer step needed.',
      'Buyers settle atomically via URITokenBuy; owners can burn burnable tokens with URITokenBurn to reclaim the 0.2 XAH owner reserve.',
    ],
    sections: [
      {
        heading: 'One Object, Zero Offer Clutter',
        body: 'Whereas XRPL XLS-20 splits NFTs across 32-token pages plus separate NFTokenOffer objects, Xahau’s XLS-35 stores the active sale price and optional buyer restriction right on the URIToken object itself. That makes Hook inspection, marketplace settlement, and auditing dramatically cleaner.',
      },
      {
        heading: 'Optional Cryptographic Digest Verification',
        body: 'Creators can attach a 32-byte (64-hex) Digest hash during URITokenMint so wallets and marketplaces can cryptographically verify that off-chain IPFS/Arweave metadata has never been tampered with.',
      },
    ],
    proTip:
      'Pin your artwork and JSON metadata to IPFS before minting so the ipfs:// URI embedded in your URIToken remains content-addressed forever.',
    links: [
      { label: 'XLS-35 URIToken Docs', url: 'https://docs.xahau.network/features/protocol-reference/transactions/transaction-types/uritokenmint' },
    ],
  },
  {
    id: 'xahau-remit-xls55',
    category: 'defi',
    level: 'Intermediate',
    readMinutes: 4,
    title: 'XLS-55 Remit: Atomic Multi-Asset Push Payments',
    summary:
      'Send XAH and multiple issued tokens (like EVR or USD) to a recipient in a single atomic transaction—even if they have not created TrustLines yet.',
    appTab: 'primitives',
    appCta: 'Open Remit & Clawback Studio',
    keyTakeaways: [
      'Remit bundles multiple assets (native XAH + issued IOUs) into one atomic push settlement.',
      'The sender covers the tiny owner reserve needed to auto-create missing TrustLines on the destination account—eliminating TrustLine onboarding friction.',
      'Optional Inform address notifies a third-party Hook account when a Remit settles.',
    ],
    sections: [
      {
        heading: 'Solving the TrustLine Chicken-and-Egg Problem',
        body: 'Standard IOU payments fail with tecPATH_DRY if the recipient hasn’t manually submitted a TrustSet first. XLS-55 Remit flips the UX: the sender pays the reserve cost to push assets cleanly in one shot, making payroll, airdrops, and checkout payouts effortless.',
      },
      {
        heading: 'Multi-Asset Atomic Payroll & Settlement',
        body: 'Need to pay a contributor 500 XAH plus 250 EVR in one receipt? Add both entries in Primitives → Remit (XLS-55) and either every asset lands together or none of them move.',
      },
    ],
    proTip:
      'Always verify the destination address carefully before submitting Remit, as the sender funds any newly created ledger objects on the recipient’s account.',
    links: [
      { label: 'XLS-55 Remit Reference', url: 'https://docs.xahau.network/features/protocol-reference/transactions/transaction-types/remit' },
    ],
  },
  {
    id: 'xahau-clob-dex-tokens',
    category: 'defi',
    level: 'Beginner',
    readMinutes: 4,
    title: 'TrustLines, Issuer Risk Flags & Native CLOB DEX Trading',
    summary:
      'How issued tokens like Evernode (EVR) and GateHub USD work on Xahau, how to audit issuer security flags, and how to trade on the built-in CLOB orderbook.',
    appTab: 'tokens',
    appCta: 'Open Tokens & CLOB DEX',
    keyTakeaways: [
      'Every non-XAH token is uniquely identified by (Currency Code + Issuer r-address), such as EVR:rEvernodee8dJLaFsujS6q1EiXvZYmHXr8.',
      'Always inspect Blackhole, GlobalFreeze, NoFreeze, and Clawback flags directly via account_info before trusting or trading an asset.',
      'Xahau’s native Central Limit Order Book (CLOB) matches limit offers directly inside consensus with zero smart-contract approval risk.',
    ],
    sections: [
      {
        heading: 'Live On-Ledger Pricing Without Centralized Indexers',
        body: 'When you click any token in Tokens & DEX, XAHAU Command Center queries book_offers directly from your connected xahaud node, computes the live XAH mid-price and bid/ask spread, and multiplies by live XAH/USD spot to display an instant on-ledger USD valuation.',
      },
      {
        heading: 'Order Execution Modes (Limit, Passive, IOC, FOK)',
        body: 'Place resting maker orders with Limit or Passive flags, or sweep existing liquidity atomically with Immediate-or-Cancel (IOC) or Fill-or-Kill (FOK) directly from Wallets & DeFi.',
      },
    ],
    proTip:
      'Pin your favorite Xahau tokens with the ★ icon in Tokens & DEX or search any issuer address directly to discover brand-new on-ledger IOUs immediately.',
    links: [
      { label: 'Evernode on Xahau', url: 'https://evernode.org/' },
      { label: 'Xahscan Token Directory', url: 'https://xahscan.com/' },
    ],
  },
  {
    id: 'xahau-vault-hardware-security',
    category: 'security',
    level: 'Beginner',
    readMinutes: 5,
    title: 'Rust Argon2id Vault, Hardware Signers & Air-Gapped Custody',
    summary:
      'How XAHAU Command Center isolates private seeds inside a compiled Rust sidecar so renderer UI code can never touch your secret keys.',
    appTab: 'wallets',
    appCta: 'Open Secure Wallet Vault',
    keyTakeaways: [
      'Seeds are encrypted with Argon2id key derivation + AES-256-GCM inside the native xahau-vault-sidecar Rust binary using zeroizing memory buffers.',
      'The React UI never receives raw seeds—every transaction is preflighted, displayed in a mandatory Review & Sign modal, and signed out-of-process.',
      'For large treasuries, combine Ledger USB signing, offline QR signing, or M-of-N on-ledger Multi-Sig (SignerListSet).',
    ],
    sections: [
      {
        heading: 'Defense-in-Depth Local Architecture',
        body: 'Even if an external RPC node sends malformed data, signing always happens locally after explicit human approval of the exact NetworkID, Destination, Amount, and Fee. Configurable vault auto-lock automatically purges decrypted keys from RAM after inactivity.',
      },
      {
        heading: 'Multi-Sig & RegularKey Best Practices',
        body: 'For DAO treasuries or Hook admin accounts, configure a SignerListSet (e.g., 2-of-3 hardware wallets) or assign a hot RegularKey so your master seed stays offline in cold storage permanently.',
      },
    ],
    proTip:
      'Export an encrypted Vault Backup (.xvault.json) and print an offline Cold Recovery Sheet (which leaves seed words blank for handwriting) from Wallets & DeFi.',
    links: [
      { label: 'Xahau Security Docs', url: 'https://docs.xahau.network/' },
    ],
  },
  {
    id: 'xahau-post-quantum-readiness',
    category: 'security',
    level: 'Advanced',
    readMinutes: 5,
    title: 'Post-Quantum Readiness: AccountID Hash Shields & RegularKey Agility',
    summary:
      'Separate fact from hype on quantum threats to Ed25519/secp256k1 accounts and learn practical steps to keep Xahau cold vaults quantum-shielded today.',
    appTab: 'wallets',
    appCta: 'Run Quantum Exposure Audit',
    keyTakeaways: [
      'Local vault encryption (AES-256-GCM + Argon2id) already retains 128-bit security against Grover’s quantum search algorithm.',
      'A receive-only Xahau r-address hides its raw public key behind SHA-256 + RIPEMD-160—leaving Shor’s algorithm nothing to attack on-ledger.',
      'Once an account signs an outgoing transaction, its SigningPubKey is public; Xahau’s native SetRegularKey enables seamless future rotation to NIST ML-DSA / SLH-DSA keys.',
    ],
    sections: [
      {
        heading: 'Receive-Only Cold Storage vs. Active Hot Wallets',
        body: 'In Wallets & DeFi, the PQ badge inspects whether your account has ever published a public key on-ledger (Sequence > 1 or outgoing tx history). Long-term cold vaults that only receive XAH remain cryptographically shielded behind a 160-bit hash.',
      },
      {
        heading: 'Crypto-Agility Without Changing Your Address',
        body: 'Because Xahau decouples your AccountID (r-address) from your signing key via SetRegularKey and SignerListSet, upgrading to future post-quantum signature schemes will require a single key-rotation transaction—not migrating ecosystems.',
      },
    ],
    proTip:
      'Use the built-in Security Audit (.md) export in Wallets & DeFi to generate a redacted security report of your reserves, flags, and PQ exposure.',
    links: [
      { label: 'NIST Post-Quantum Cryptography', url: 'https://csrc.nist.gov/projects/post-quantum-cryptography' },
    ],
  },
  {
    id: 'xahau-governance-and-xahaud',
    category: 'nodeops',
    level: 'Intermediate',
    readMinutes: 5,
    title: 'Xahau Governance Game, UNL Manifests & Self-Hosted xahaud Nodes',
    summary:
      'How Xahau’s two-layer Governance Game manages network parameters and validator seats, and how to spin up a local Docker xahaud stock node.',
    appTab: 'nodeops',
    appCta: 'Open Node Ops & Docker Studio',
    keyTakeaways: [
      'Xahau’s Governance Game uses Layer-1 and Layer-2 Hook tables to vote on RewardRate, RewardDelay, reserves, and UNL validator seats.',
      'Validator identities in vl.xahau.org carry cryptographically signed binary manifests containing verified operator domains.',
      'Running a local Docker xahaud stock node (ghcr.io/xahau/xahaud:latest) gives you trustless 1ms local RPC & WebSocket telemetry.',
    ],
    sections: [
      {
        heading: 'Transparent On-Ledger Governance (UNLReport)',
        body: 'Every flag ledger, validators publish UNLReport transactions recording active validators on-ledger. XAHAU Command Center decodes both vl.xahau.org signed manifests (showing verified operator domains in Validators & UNL) and live unl_report seats in Hooks & Rewards → Governance.',
      },
      {
        heading: '1-Click Managed xahaud Docker Node',
        body: 'Node Ops generates a tuned xahaud.cfg and validators-xahau.txt with automatic online_delete pruning and peer port 21337, letting you verify Xahau Mainnet or Testnet locally without needing multi-terabyte archive drives.',
      },
    ],
    proTip:
      'Once your local xahaud container reaches "full" state, switch the Top HUD endpoint to Custom (ws://127.0.0.1:6006/) for completely trustless local queries.',
    links: [
      { label: 'Xahau xahaud GitHub Repo', url: 'https://github.com/Xahau/xahaud' },
      { label: 'Xahau Validator List (Mainnet)', url: 'https://vl.xahau.org/' },
    ],
  },
  {
    id: 'xahau-command-center-mastery',
    category: 'command-center',
    level: 'Beginner',
    readMinutes: 4,
    title: 'Mastering XAHAU Command Center: Shortcuts, Inspector & MCP Hub',
    summary:
      'Unlock power-user workflows including the Ctrl+K Command Palette, Hook Execution Tracer, SQLite CSV tax exports, and local AI/MCP automation.',
    appTab: 'rpc',
    appCta: 'Open RPC & MCP Hub',
    keyTakeaways: [
      'Press Ctrl+K / Cmd+K anywhere to search any r-address, tx hash, ledger index, or jump straight to any of the 13 modules.',
      'Click any transaction hash to open the Deep Inspector Drawer with decoded UTF-8 memos, Fund-Flow graph, and Xahau Hook Execution traces.',
      'Connect local AI assistants via the loopback MCP Server (port 18491) with strict human-in-the-loop signing guardrails.',
    ],
    sections: [
      {
        heading: 'Keyboard-First Navigation & Custom Themes',
        body: 'Use Alt+1..9 to jump rapidly across decks, toggle compact sidebar mode, and personalize your cockpit in Analytics & Settings with Xahau Gold (default), Cyber Cyan, Emerald Matrix, Solar Amber, or Midnight High-Contrast.',
      },
      {
        heading: 'Local SQLite Accounting & Zero Telemetry',
        body: 'Every validated ledger and tracked wallet transaction is stored locally in SQLite so you can export Koinly/CoinTracker-ready CSV tax logs and redacted diagnostics without ever sending portfolio data to external servers.',
      },
    ],
    proTip:
      'Try the RPC Console presets for unl_report, account_namespace, and feature to inspect live Xahau protocol upgrades directly from consensus.',
    links: [
      { label: 'XAHAU Command Center GitHub', url: 'https://github.com/petebiggam357/xahau-command-center' },
      { label: 'Xahau Documentation Hub', url: 'https://docs.xahau.network/' },
    ],
  },
];

export const XRPL_GLOSSARY: GlossaryTerm[] = [
  {
    term: 'XAH',
    category: 'Protocol',
    definition:
      'The native asset of the Xahau Network used for transaction fees, account/object reserves, and native Balance Rewards. 1 XAH = 1,000,000 drops.',
  },
  {
    term: 'NetworkID (21337 / 21338)',
    category: 'Protocol',
    definition:
      'A required uint32 field on every Xahau transaction (21337 for Mainnet, 21338 for Testnet/JSHooks) preventing cross-chain transaction replay with XRPL.',
  },
  {
    term: 'Hook (Layer-1 Smart Contract)',
    category: 'DeFi',
    definition:
      'A small, deterministic WebAssembly (.wasm) program attached directly to a Xahau account via SetHook that inspects transactions and calls accept(), rollback(), or emit().',
  },
  {
    term: 'HookOn Bitmask',
    category: 'Protocol',
    definition:
      'A 256-bit hex bitmask specifying which transaction types trigger a Hook. All bits except ttINVOKE (bit 99) are inverted (0 = trigger, 1 = skip).',
  },
  {
    term: 'HookNamespace',
    category: 'Protocol',
    definition:
      'A 32-byte (64-hex) keyspace isolating a Hook’s persistent on-ledger key-value HookState objects, queryable via the account_namespace RPC.',
  },
  {
    term: 'Invoke',
    category: 'DeFi',
    definition:
      'A lightweight Xahau transaction designed specifically to call a Layer-1 Hook with custom HookParameters and an optional hex Blob payload.',
  },
  {
    term: 'Emitted Transaction (EmitDetails)',
    category: 'Protocol',
    definition:
      'A follow-on transaction programmatically generated by a Hook via emit(), stamped with EmitParentTxnID and EmitHookHash and executed automatically by consensus.',
  },
  {
    term: 'Balance Rewards (ClaimReward)',
    category: 'DeFi',
    definition:
      'Xahau’s native ~4% APY protocol reward paid to opted-in accounts based on time-weighted average XAH balance (RewardAccumulator) with zero staking lockup.',
  },
  {
    term: 'RewardAccumulator',
    category: 'Protocol',
    definition:
      'An AccountRoot field tracking cumulative drops × ledgers elapsed so ClaimReward pays fair Area-Under-the-Curve rewards without snapshot gaming.',
  },
  {
    term: 'CronSet / Cron (XLS-75)',
    category: 'DeFi',
    definition:
      'Xahau’s native on-ledger task scheduler allowing accounts to schedule repeating Cron pseudo-transactions that wake up Hooks autonomously.',
  },
  {
    term: 'URIToken (XLS-35)',
    category: 'DeFi',
    definition:
      'Xahau’s streamlined native NFT standard where each token is a single ledger object holding its URI, optional Digest, owner, and built-in sell offer.',
  },
  {
    term: 'Remit (XLS-55)',
    category: 'DeFi',
    definition:
      'An atomic multi-asset push transaction that delivers XAH and/or multiple IOUs in one transaction while the sender funds any missing recipient TrustLines.',
  },
  {
    term: 'Governance Game',
    category: 'Node Ops',
    definition:
      'Xahau’s on-ledger L1/L2 Hook-based governance system that manages validator UNL seats, reward rate, reward delay, and fee/reserve parameters.',
  },
  {
    term: 'UNLReport',
    category: 'Node Ops',
    definition:
      'A flag-ledger pseudo-transaction recording active Governance validators on-ledger, queryable via the unl_report RPC.',
  },
  {
    term: 'Base & Owner Reserve',
    category: 'Protocol',
    definition:
      'Minimum XAH locked to prevent ledger spam: 1 XAH base reserve per account plus 0.2 XAH per owned ledger object (TrustLine, Offer, URIToken, Hook, Cron).',
  },
  {
    term: 'CLOB DEX',
    category: 'DeFi',
    definition:
      'Xahau’s built-in Central Limit Order Book decentralized exchange matching OfferCreate bids and asks directly in consensus with zero LP fee overhead.',
  },
  {
    term: 'TrustLine (TrustSet)',
    category: 'DeFi',
    definition:
      'An on-ledger opt-in line specifying the maximum balance of an issued currency (e.g., EVR or USD) an account is willing to hold from a specific issuer.',
  },
  {
    term: 'Clawback',
    category: 'Security',
    definition:
      'An opt-in issuer flag (lsfAllowTrustLineClawback) that allows regulated token issuers to recover issued IOUs for compliance or asset recovery.',
  },
  {
    term: 'Blackholed Account',
    category: 'Security',
    definition:
      'An account with its master key disabled (lsfDisableMaster) and RegularKey set to a provably unspendable address (e.g., rrrrrrrrrrrrrrrrrrrrBZbvji), making its supply/rules immutable.',
  },
  {
    term: 'Argon2id + AES-256-GCM',
    category: 'Security',
    definition:
      'Memory-hard password key derivation paired with authenticated symmetric encryption used by xahau-vault-sidecar to protect local wallet seeds at rest.',
  },
  {
    term: 'SetRegularKey',
    category: 'Security',
    definition:
      'A native Xahau transaction that assigns or rotates an account’s active signing key without changing its r-address—enabling hot/cold separation and future PQ migration.',
  },
  {
    term: 'xahaud',
    category: 'Node Ops',
    definition:
      'The official C++ node software powering the Xahau Network, supporting Hooks, Balance Rewards, XLS-35 URITokens, XLS-55 Remit, and XLS-75 Cron.',
  },
  {
    term: 'Validator Manifest (vl.xahau.org)',
    category: 'Node Ops',
    definition:
      'A cryptographically signed binary object published inside Xahau’s UNL list binding a validator master public key to its ephemeral signing key and verified Domain.',
  },
  {
    term: 'Evernode (EVR)',
    category: 'DeFi',
    definition:
      'A decentralized Layer-2 smart-contract hosting network built natively on Xahau Hooks, using EVR (rEvernodee8dJLaFsujS6q1EiXvZYmHXr8) for host rewards and governance.',
  },
];

export const OFFICIAL_XRPL_LINKS: EducationExternalLink[] = [
  {
    label: 'Xahau Network Home',
    url: 'https://xahau.network/',
    description: 'Official Xahau Network portal, ecosystem overview, and governance highlights.',
    group: 'Official Docs',
  },
  {
    label: 'Xahau Official Documentation',
    url: 'https://docs.xahau.network/',
    description: 'Complete protocol specs for Hooks, Balance Rewards, URITokens, Remit, CronSet, and RPC APIs.',
    group: 'Official Docs',
  },
  {
    label: 'Xahau Whitepaper & Technical Specs',
    url: 'https://xahau.network/docs/whitepaper/',
    description: 'Deep dive into Xahau tokenomics, Burn2Mint, and the two-layer Governance Game.',
    group: 'Official Docs',
  },
  {
    label: 'Hooks Builder Online IDE',
    url: 'https://hooks-builder.xrpl.org/',
    description: 'Write, compile to .wasm, test, and debug Xahau Layer-1 Hooks directly in your browser.',
    group: 'Learning & Dev',
  },
  {
    label: 'Xahau Testnet Faucet & Portal',
    url: 'https://xahau-test.net/',
    description: 'Claim free Testnet XAH and experiment with SetHook, CronSet, and URITokens risk-free.',
    group: 'Learning & Dev',
  },
  {
    label: 'JSHooks Devnet Sandbox',
    url: 'https://jshooks.xahau-test.net/',
    description: 'Experimental JavaScript-to-Hook developer test network.',
    group: 'Learning & Dev',
  },
  {
    label: 'Xahscan Block Explorer (Mainnet)',
    url: 'https://xahscan.com/',
    description: 'Real-time Xahau Mainnet explorer for accounts, transactions, Hooks, tokens, and amendments.',
    group: 'Explorers & Data',
  },
  {
    label: 'Xahau Explorer (XRPLWin)',
    url: 'https://xahau.xrplwin.com/',
    description: 'Detailed Hook execution trace viewer, URIToken explorer, and governance dashboard.',
    group: 'Explorers & Data',
  },
  {
    label: 'Xahau Mainnet Validator List (UNL)',
    url: 'https://vl.xahau.org/',
    description: 'Signed JSON UNL publisher feed with binary validator manifests for Mainnet.',
    group: 'Explorers & Data',
  },
  {
    label: 'Xahau xahaud Source Code',
    url: 'https://github.com/Xahau/xahaud',
    description: 'Official open-source C++ xahaud server repository and Docker releases.',
    group: 'Node & Open Source',
  },
  {
    label: 'Evernode Decentralized Hosting',
    url: 'https://evernode.org/',
    description: 'Flagship Hook-powered Layer-2 compute network running on Xahau.',
    group: 'Node & Open Source',
  },
  {
    label: 'XAHAU Command Center Repository',
    url: 'https://github.com/petebiggam357/xahau-command-center',
    description: 'Open-source desktop command deck, Rust Argon2id vault sidecar, and releases.',
    group: 'Node & Open Source',
  },
];
