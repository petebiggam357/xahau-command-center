import { app, BrowserWindow } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'docs', 'media', 'screenshots');

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// Clean showcase data (zero real user PII/keys) injected into window.xrplApi for crystal-clear marketing screenshots
const SHOWCASE_PRELOAD_JS = `
(() => {
  try {
    localStorage.setItem('xahau-cc-quickstart-seen-v1', '1');
    localStorage.setItem('xahau-cc-sidebar-collapsed-v1', '0');
    localStorage.setItem('xahau-cc-theme-v1', 'xahau-gold');
  } catch (e) {
    console.warn('[preload localStorage]', e);
  }

  const now = Date.now();
  const sampleValidators = [
    { publicKey: 'nHUon2tpyJEHHYGmxqeGu37cvPYHzrKorbarKPddadqZeomtqYVH', domain: 'xahau.org', domainVerified: true, unl: true, agreement1h: 1.0, agreement24h: 0.999, agreement30d: 0.999, serverVersion: '2025.6.2-xahaud', country: 'US', lat: 37.77, lon: -122.41 },
    { publicKey: 'nHBidG3p5P111111111111111111111111111111111111111111', domain: 'xrpl-labs.com', domainVerified: true, unl: true, agreement1h: 1.0, agreement24h: 1.0, agreement30d: 0.999, serverVersion: '2025.6.2-xahaud', country: 'NL', lat: 52.37, lon: 4.90 },
    { publicKey: 'nHBidG3p5P222222222222222222222222222222222222222222', domain: 'evernode.org', domainVerified: true, unl: true, agreement1h: 1.0, agreement24h: 0.998, agreement30d: 0.998, serverVersion: '2025.6.2-xahaud', country: 'AU', lat: -33.86, lon: 151.21 },
    { publicKey: 'nHBidG3p5P333333333333333333333333333333333333333333', domain: 'gatehub.net', domainVerified: true, unl: true, agreement1h: 1.0, agreement24h: 0.999, agreement30d: 0.999, serverVersion: '2025.6.2-xahaud', country: 'GB', lat: 51.50, lon: -0.12 },
    { publicKey: 'nHBidG3p5P444444444444444444444444444444444444444444', domain: 'xahscan.com', domainVerified: true, unl: true, agreement1h: 1.0, agreement24h: 0.999, agreement30d: 0.998, serverVersion: '2025.6.2-xahaud', country: 'SG', lat: 1.35, lon: 103.82 },
    { publicKey: 'nHBidG3p5P555555555555555555555555555555555555555555', domain: 'alloy.ee', domainVerified: true, unl: true, agreement1h: 1.0, agreement24h: 0.999, agreement30d: 0.999, serverVersion: '2025.6.2-xahaud', country: 'DE', lat: 50.11, lon: 8.68 },
    { publicKey: 'nHBidG3p5P666666666666666666666666666666666666666666', domain: 'tokyo.xahau.jp', domainVerified: true, unl: true, agreement1h: 0.999, agreement24h: 0.998, agreement30d: 0.998, serverVersion: '2025.6.2-xahaud', country: 'JP', lat: 35.68, lon: 139.69 },
    { publicKey: 'nHBidG3p5P777777777777777777777777777777777777777777', domain: 'nyc.xahau.us', domainVerified: true, unl: true, agreement1h: 1.0, agreement24h: 0.999, agreement30d: 0.999, serverVersion: '2025.6.2-xahaud', country: 'US', lat: 40.71, lon: -74.00 },
    { publicKey: 'nHBidG3p5P888888888888888888888888888888888888888888', domain: 'saopaulo.xahau.br', domainVerified: true, unl: false, agreement1h: 0.997, agreement24h: 0.995, agreement30d: 0.994, serverVersion: '2025.6.2-xahaud', country: 'BR', lat: -23.55, lon: -46.63 },
  ];

  const sampleTopology = sampleValidators.map((v, i) => ({
    pubkey: v.publicKey,
    version: '2025.6.2-xahaud',
    country: v.country,
    lat: v.lat,
    lon: v.lon,
    inbound: 16 + i * 3,
    outbound: 10 + i * 2,
    uptime: 86400 * (14 + i),
    isValidator: v.unl,
  }));

  const sampleTokens = [
    { id: 'EVR:rEvernodee8dJLaFsujS6q1EiXvZYmHXr8', currency: 'EVR', currencyRaw: 'EVR', issuer: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8', name: 'Evernode', domain: 'evernode.org', holders: 34200, trustlines: 48600, supply: 72253440, volume24hUsd: 485000, marketcapUsd: 16200000, priceUsd: 0.224, priceXrp: 2.38, source: 'xahau-curated' },
    { id: 'USD:rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq', currency: 'USD', currencyRaw: 'USD', issuer: 'rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq', name: 'GateHub USD', domain: 'gatehub.net', holders: 18400, trustlines: 27900, supply: 12400000, volume24hUsd: 310000, marketcapUsd: 12400000, priceUsd: 1.0, priceXrp: 10.64, source: 'xahau-curated' },
    { id: 'XRP:rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq', currency: 'XRP', currencyRaw: 'XRP', issuer: 'rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq', name: 'GateHub XRP', domain: 'gatehub.net', holders: 14900, trustlines: 21500, supply: 4850000, volume24hUsd: 275000, marketcapUsd: 11800000, priceUsd: 2.43, priceXrp: 25.85, source: 'xahau-curated' },
    { id: 'EUR:rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq', currency: 'EUR', currencyRaw: 'EUR', issuer: 'rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq', name: 'GateHub EUR', domain: 'gatehub.net', holders: 9200, trustlines: 13800, supply: 6200000, volume24hUsd: 142000, marketcapUsd: 6720000, priceUsd: 1.08, priceXrp: 11.49, source: 'xahau-curated' },
  ];

  const sampleTokenReport = {
    currency: 'EVR',
    currencyRaw: 'EVR',
    issuer: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8',
    fetchedAt: now,
    xrpBalance: '4,820.50',
    totalObligation: '72,253,440',
    flags: { blackholed: true, disableMaster: true, globalFreeze: false, noFreeze: true, allowClawback: false, requireAuth: false, defaultRipple: true, depositAuth: false, domain: 'evernode.org' },
    bids: [
      { price: 2.38, size: 18500, total: 18500, account: 'rBid1' },
      { price: 2.35, size: 32000, total: 50500, account: 'rBid2' },
      { price: 2.31, size: 54000, total: 104500, account: 'rBid3' },
    ],
    asks: [
      { price: 2.41, size: 16200, total: 16200, account: 'rAsk1' },
      { price: 2.45, size: 29400, total: 45600, account: 'rAsk2' },
      { price: 2.50, size: 48000, total: 93600, account: 'rAsk3' },
    ],
  };

  // Synthetic realistic XAH/USD OHLCV candles for Pro DEX Chart
  const buildCandles = (basePrice, count) => {
    const out = [];
    const step = 3600;
    const endSec = Math.floor(now / 1000);
    let price = basePrice * 0.91;
    for (let i = count - 1; i >= 0; i--) {
      const wave = Math.sin(i * 0.35) * 0.0024 + Math.cos(i * 0.17) * 0.0016;
      const drift = 0.00018;
      const open = price;
      const close = Math.max(basePrice * 0.72, open + wave + drift);
      const high = Math.max(open, close) + Math.abs(wave) * 0.6 + basePrice * 0.006;
      const low = Math.min(open, close) - Math.abs(wave) * 0.5 - basePrice * 0.005;
      const volume = Math.round(42000 + Math.abs(wave) * 28000000 + (i % 7) * 9500);
      out.push({ time: endSec - i * step, open, high, low, close, volume });
      price = close;
    }
    return out;
  };

  const sampleAccounts = [
    { id: 'w1', label: 'Xahau Treasury (Ed25519)', address: 'rDemoXahauTreasury888888888888888', kind: 'custodial', algorithm: 'ed25519', createdAt: now - 86400000 * 12 },
    { id: 'w2', label: 'Ledger Nano X Cold', address: 'rDemoXahauLedger77777777777777777', kind: 'hardware-ledger', derivationPath: "44'/144'/0'/0/0", createdAt: now - 86400000 * 6 },
    { id: 'w3', label: 'Hooks & Evernode Ops', address: 'rDemoXahauHooks666666666666666666', kind: 'custodial', algorithm: 'ed25519', createdAt: now - 86400000 * 2 },
  ];

  const samplePortfolio = {
    address: sampleAccounts[0].address,
    funded: true,
    fetchedAt: now,
    totalXrp: 64820.50,
    totalXrpDisplay: '64,820.50',
    baseReserveXrp: 1,
    ownerReserveXrp: 1.6,
    spendableXrp: 64817.90,
    sequence: 2184,
    ownerCount: 8,
    rewardLgrFirst: 14200000,
    rewardLgrLast: 14790000,
    rewardTime: Math.floor((now - 86400000 * 31) / 1000) - 946684800,
    rewardAccumulator: '0000000000000000000000000000000000000000000000000000000000989680',
    flags: { blackholed: false, disableMaster: false, globalFreeze: false, noFreeze: false, allowClawback: false, requireAuth: false, defaultRipple: false, depositAuth: false, requireDestTag: true },
    signerList: { signerQuorum: 2, signers: [{ account: 'rSignerA1111111111111111111111111', weight: 1 }, { account: 'rSignerB2222222222222222222222222', weight: 1 }] },
    tokens: [
      { currency: 'EVR', currencyRaw: 'EVR', issuer: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8', balance: '14,250.00', limit: '500000', noRipple: true, authorized: true, freeze: false },
      { currency: 'USD', currencyRaw: 'USD', issuer: 'rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq', balance: '8,420.00', limit: '1000000', noRipple: true, authorized: true, freeze: false },
    ],
    offers: [],
    escrows: [{ index: 'ESC1', account: sampleAccounts[0].address, destination: sampleAccounts[1].address, amountXrp: '10,000', finishAfterMs: now + 86400000 * 30, offerSequence: 2180 }],
    checks: [],
    nfts: [],
    uriTokens: [
      { id: 'UT112233445566778899AABBCCDDEEFF00112233445566778899AABBCCDDEEFF', uri: 'ipfs://bafybeixahaugenesisbadge001/metadata.json', issuer: sampleAccounts[0].address, owner: sampleAccounts[0].address, burnable: true, amountXah: '250' },
      { id: 'UT998877665544332211FFEEDDCCBBAA00998877665544332211FFEEDDCCBBAA', uri: 'https://evernode.org/hosts/license-4821.json', issuer: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8', owner: sampleAccounts[0].address, burnable: false },
    ],
    hooks: [
      { hookHash: 'A4F89C21B7E03D5519A2C8E40B6D1F7723E9A1C4B8D0F2E5A7C9D1E3F5B70912', hookNamespace: '58414841555F434152424F4E5F484F4F4B000000000000000000000000000001', hookOn: '0000000000000000000000000000000000000000000000000000000000000000', hookCanEmitCount: 1, flags: 1 },
    ],
    recentTransactions: [
      { id: 't1', hash: 'A1B2C3D4E5F6'.padEnd(64, '0'), txType: 'ClaimReward', category: 'reward', account: sampleAccounts[0].address, amountDisplay: '+214.80 XAH', amountXrpEstimate: 214.8, feeDrops: 12, validated: true, engineResult: 'tesSUCCESS', timestamp: now - 30000, isWhale: false },
      { id: 't2', hash: 'F6E5D4C3B2A1'.padEnd(64, '1'), txType: 'Invoke', category: 'hook', account: sampleAccounts[0].address, destination: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8', amountDisplay: 'Hook Invoke', amountXrpEstimate: 0, feeDrops: 15, validated: true, engineResult: 'tesSUCCESS', timestamp: now - 120000, isWhale: false },
    ],
  };

  const listeners = { status: [], ledger: [], tx: [], val: [], phase: [], mcp: [], vault: [] };

  window.xrplApi = {
    isElectron: true,
    platform: 'linux',
    version: '0.1.1-beta',
    connectNetwork: async () => ({ connected: true, connecting: false, networkId: 'mainnet', chainNetworkId: 21337, endpoint: 'wss://xahau.network/ (Mainnet 21337)', latencyMs: 14, serverLoadFactor: 1, serverVersion: '2025.6.2-xahaud', peerCount: 22, consensusPhase: 'accepted' }),
    getStreamStatus: async () => ({ connected: true, connecting: false, networkId: 'mainnet', chainNetworkId: 21337, endpoint: 'wss://xahau.network/ (Mainnet 21337)', latencyMs: 14, serverLoadFactor: 1, serverVersion: '2025.6.2-xahaud', peerCount: 22, consensusPhase: 'accepted' }),
    rpcRequest: async (cmd) => {
      if (cmd === 'fee') return { result: { drops: { open_ledger_fee: '10', median_fee: '10', minimum_fee: '10' }, current_queue_size: '3', max_queue_size: '100', current_ledger_size: '42', expected_ledger_size: '80' } };
      if (cmd === 'unl_report') return { result: { info: { active_validators: sampleValidators.slice(0, 8).map((v) => ({ account: 'rVal' + v.domain.slice(0, 6), public_key: v.publicKey })) } } };
      return { result: { status: 'success', info: { build_version: '2025.6.2-xahaud', network_id: 21337, peers: 22, server_state: 'full' } } };
    },
    fetchValidators: async () => ({ validators: sampleValidators, topology: sampleTopology, fetchedAt: now, source: 'vl.xahau.org' }),
    fetchTokens: async () => ({ tokens: sampleTokens, fetchedAt: now, source: 'xahau-curated' }),
    searchTokens: async () => ({ tokens: sampleTokens, fetchedAt: now, source: 'xahau-curated' }),
    inspectTokenOnLedger: async () => sampleTokenReport,
    inspectQuery: async () => ({ kind: 'account', query: sampleAccounts[0].address, title: sampleAccounts[0].address, summary: [], raw: {} }),
    nodeOpsPoll: async () => ({
      connected: true, endpoint: 'http://127.0.0.1:5005', checkedAt: now, buildVersion: '2025.6.2-xahaud', serverState: 'full',
      completeLedgers: '14780100-14795840', validatedLedgerSeq: 14795840, validatedLedgerAgeSec: 2,
      peersCount: 22, inboundPeers: 7, outboundPeers: 15, uptimeSec: 86400 * 6 + 3600 * 4, loadFactor: 1,
      validationQuorum: 11, pubkeyNode: 'n9JjBqN5L4BkL6HSkJWfDNhb6DCfDUMiRzThKvsprtJtaBKwcyzb', isValidator: false,
      ioLatencyMs: 1, peers: [], amendments: [], adminAvailable: true,
    }),
    nodeOpsAdminCommand: async () => ({ ok: true, result: {} }),
    nodeOpsReadLogTail: async () => ({ ok: true, lines: ['[Auto-detected Docker log file: /media/nvme/XahauNode/data/log/debug.log]', 'LedgerConsensus:NFO Validated ledger #14795840 (NetworkID 21337, quorum 11/14)'] }),
    dockerGetStatus: async () => ({ dockerInstalled: true, daemonRunning: true, dockerVersion: '27.3.1', containerExists: true, containerRunning: true, containerName: 'xahau-command-node', containerState: 'running', image: 'ghcr.io/xahau/xahaud:latest', storageRoot: '/media/nvme/XahauNode', configDir: '/media/nvme/XahauNode/config', dataDir: '/media/nvme/XahauNode/data', isCustomStorage: true, freeGb: 842.4, totalGb: 1000 }),
    dockerChooseStorageFolder: async () => ({ ok: false, cancelled: true }),
    dockerSetStorageFolder: async () => ({ ok: true }),
    dockerInspectStorage: async () => ({ storageRoot: '/media/nvme/XahauNode', configDir: '/media/nvme/XahauNode/config', dataDir: '/media/nvme/XahauNode/data', isDefault: false, exists: true, writable: true, freeBytes: 904500000000, totalBytes: 1000000000000, freeGb: 842.4, totalGb: 1000 }),
    dockerProvisionNode: async () => ({ ok: true }),
    dockerLifecycleAction: async () => ({ ok: true }),
    dockerUpgradeImage: async () => ({ ok: true }),
    dockerReadLogs: async () => ({ ok: true, lines: ['2026-Dec-01 UTC LedgerMaster:NFO Full synced Xahau ledger #14795840 (NetworkID 21337)'] }),
    nodeConfigLoad: async () => ({ configDir: '/media/nvme/XahauNode/config', rippledCfg: '[server]\\nport_rpc_admin_local\\n[network_id]\\n21337', validatorsTxt: '[validator_list_sites]\\nhttps://vl.xahau.org' }),
    nodeConfigSaveWithBackup: async () => ({ ok: true }),
    walletGetStatus: async () => ({ initialized: true, unlocked: true, osKeychainAvailable: true, backend: 'rust-sidecar', kdf: 'Argon2id (64 MiB)', sidecarPid: 42190, accounts: sampleAccounts }),
    walletSetupVault: async () => ({ ok: true }),
    walletUnlockVault: async () => ({ ok: true }),
    walletLockVault: async () => ({ initialized: true, unlocked: false, osKeychainAvailable: true, accounts: sampleAccounts }),
    walletCreate: async () => ({ ok: true }),
    walletImportSeed: async () => ({ ok: true }),
    walletAddWatchOnly: async () => ({ ok: true }),
    walletRemoveAccount: async () => ({ initialized: true, unlocked: true, osKeychainAvailable: true, accounts: sampleAccounts }),
    walletFetchPortfolio: async () => samplePortfolio,
    walletFundFaucet: async () => ({ ok: true }),
    walletPreflightTx: async () => ({ ok: true, txJson: {}, summaryLines: [] }),
    walletSignAndSubmitTx: async () => ({ ok: true }),
    walletSubmitSignedBlob: async () => ({ ok: true }),
    walletSignMultisigPartial: async () => ({ ok: true }),
    walletCombineAndSubmitMultisig: async () => ({ ok: true }),
    dexFindBestPath: async () => ({ ok: true, sourceAmountDisplay: '100 XAH', sendMaxSpec: { currency: 'XAH', value: '100' }, deliverMinSpec: { currency: 'EVR', value: '41.5' }, destinationAmountSpec: { currency: 'EVR', value: '42.0' }, hopsSummary: 'XAH -> CLOB -> EVR' }),
    oracleQueryAggregate: async () => ({ ok: true, baseAsset: 'XAH', quoteAsset: 'USD', median: '0.094' }),
    didResolveAccount: async () => ({ ok: false, did: '', address: '' }),
    analyticsGetSummary: async () => ({ dbPath: 'command-center.sqlite', dbSizeBytes: 1620000, recordedLedgers: 5120, recordedTxJournal: 248, avgTpsRecent: 34.8, avgFeeDropsRecent: 10, peakTxnLedger: { ledgerIndex: 14795812, txnCount: 164 }, recentJournal: [], ledgerSeries: [] }),
    analyticsExportCsv: async () => ({ ok: true }),
    systemGetTrayUpdaterState: async () => ({ minimizeToTray: true, nodeWatchdogEnabled: true, currentVersion: '0.1.1-beta', updateState: 'not-available' }),
    systemUpdateTraySettings: async () => ({ minimizeToTray: true, nodeWatchdogEnabled: true, currentVersion: '0.1.1-beta', updateState: 'idle' }),
    systemCheckForUpdates: async () => ({ minimizeToTray: true, nodeWatchdogEnabled: true, currentVersion: '0.1.1-beta', updateState: 'not-available' }),
    systemDownloadUpdate: async () => ({ ok: true }),
    systemInstallUpdate: async () => ({ ok: true }),
    systemInstallLocalAppImage: async () => ({ ok: true }),
    systemSetUpdaterToken: async () => ({ ok: true }),
    onUpdaterState: () => () => {},
    fetchMarketPrices: async () => ({ xrpUsd: 0.0942, change24hPct: 6.18, source: 'bitrue', fetchedAt: now }),
    fetchMarketOhlc: async (req) => ({
      pairLabel: req?.pairType === 'token-xrp' ? (req.currency || 'EVR') + '/XAH' : 'XAH/USD',
      quoteSymbol: req?.pairType === 'token-xrp' ? 'XAH' : 'USD',
      timeframe: req?.timeframe || '1h',
      source: 'bitrue',
      fetchedAt: now,
      candles: buildCandles(req?.pairType === 'token-xrp' ? 2.38 : 0.0942, 72),
    }),
    fetchAmendments: async () => ({
      amendments: [
        { id: 'A1', name: 'Hooks', enabled: true, supported: true, count: 14, threshold: 11, percent: 100 },
        { id: 'A2', name: 'BalanceRewards', enabled: true, supported: true, count: 14, threshold: 11, percent: 100 },
        { id: 'A3', name: 'URIToken', enabled: true, supported: true, count: 14, threshold: 11, percent: 100 },
        { id: 'A4', name: 'Remit', enabled: true, supported: true, count: 14, threshold: 11, percent: 100 },
        { id: 'A5', name: 'Cron', enabled: true, supported: true, count: 13, threshold: 11, percent: 92.9 },
        { id: 'A6', name: 'Remarks', enabled: true, supported: true, count: 13, threshold: 11, percent: 92.9 },
      ],
      source: 'xahaud',
      fetchedAt: now,
    }),
    decodeXAddress: async () => ({ ok: true }),
    encodeXAddress: async () => ({ ok: true }),
    walletExportBackup: async () => ({ ok: true }),
    walletImportBackup: async () => ({ ok: true }),
    walletSetAutoLockMinutes: async (m) => ({ ok: true, minutes: m }),
    walletExportSecurityAudit: async () => ({ ok: true }),
    analyticsExportTaxCsv: async () => ({ ok: true }),
    systemExportDiagnostics: async () => ({ ok: true }),
    mcpGetStatus: async () => ({
      enabled: true,
      running: true,
      host: '127.0.0.1',
      port: 18491,
      endpointUrl: 'http://127.0.0.1:18491/mcp',
      bearerToken: 'xahau-demo-token-256bit',
      allowAutomation: true,
      allowTxDrafting: true,
      toolCount: 14,
      providerConfig: { provider: 'local-rules', endpointUrl: 'local://built-in', model: 'xahau-command-router-v1', hasApiKey: false },
      auditLog: [],
    }),
    mcpUpdateConfig: async () => ({}),
    mcpRotateToken: async () => ({}),
    mcpUpdateProvider: async () => ({}),
    mcpClearAuditLog: async () => ({}),
    agentSendMessage: async () => ({ reply: 'OK', toolCalls: [] }),
    onMcpStatus: (cb) => { listeners.mcp.push(cb); return () => {}; },
    onMcpRendererAction: () => () => {},
    onVaultStatusChanged: (cb) => { listeners.vault.push(cb); return () => {}; },
    notifyDesktop: async () => {},
    onStreamStatus: (cb) => { listeners.status.push(cb); return () => {}; },
    onLedgerClosed: (cb) => { listeners.ledger.push(cb); return () => {}; },
    onTransaction: (cb) => { listeners.tx.push(cb); return () => {}; },
    onValidation: (cb) => { listeners.val.push(cb); return () => {}; },
    onConsensusPhase: (cb) => { listeners.phase.push(cb); return () => {}; },
  };

  // Emit vibrant live Xahau telemetry bursts for Command Deck canvas + Hooks Heartbeat + feeds
  setTimeout(() => {
    const types = [
      { txType: 'Payment', category: 'payment', amt: '14,800 XAH', est: 14800, whale: false },
      { txType: 'Invoke', category: 'hook', amt: 'Hook ACCEPT (24B)', est: 0, whale: false },
      { txType: 'ClaimReward', category: 'reward', amt: '+186.40 XAH Reward', est: 186, whale: false },
      { txType: 'OfferCreate', category: 'dex', amt: '12,500 EVR', est: 29750, whale: false },
      { txType: 'Payment', category: 'payment', amt: '420,000 XAH', est: 420000, whale: true },
      { txType: 'URITokenMint', category: 'nft', amt: 'XLS-35 URIToken', est: 1, whale: false },
      { txType: 'Remit', category: 'iou', amt: 'XLS-55 Multi-Asset Remit', est: 5400, whale: false },
      { txType: 'CronSet', category: 'hook', amt: 'Layer-1 Cron Scheduled', est: 0, whale: false },
      { txType: 'TrustSet', category: 'trust', amt: 'EVR TrustLine', est: 0, whale: false },
    ];
    for (let k = 0; k < 8; k++) {
      const seq = 14795833 + k;
      listeners.ledger.forEach((cb) => cb({
        ledgerIndex: seq,
        ledgerHash: ('AA11BB22CC33' + seq).padEnd(64, 'F'),
        ledgerTime: now - (8 - k) * 3500,
        txnCount: 62 + ((k * 19) % 58),
        feeBaseDrops: 10,
        reserveBaseXrp: 1,
        reserveIncXrp: 0.2,
        validatedLedgers: '14780100-' + seq,
        closeDurationMs: 3350 + (k % 3) * 160,
      }));
    }
    let idx = 0;
    const emitBatch = () => {
      for (let j = 0; j < 4; j++) {
        const spec = types[(idx + j) % types.length];
        const tx = {
          id: 'demo-' + idx + '-' + j,
          hash: ('CAFE' + (idx * 10 + j)).padEnd(64, 'A'),
          txType: spec.txType,
          category: spec.category,
          account: 'rXahauAcct' + ((idx + j) % 9) + '111111111111111111111',
          destination: 'rDestXahau' + ((idx + j + 3) % 9) + '111111111111111111111',
          amountDisplay: spec.amt,
          amountXrpEstimate: spec.est,
          currency: spec.txType === 'OfferCreate' ? 'EVR' : undefined,
          issuer: spec.txType === 'OfferCreate' ? 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8' : undefined,
          feeDrops: 12,
          validated: j !== 0,
          engineResult: 'tesSUCCESS',
          ledgerIndex: 14795840,
          timestamp: Date.now(),
          isWhale: spec.whale,
          hookExecutionCount: spec.txType === 'Invoke' ? 1 : 0,
          hookResult: spec.txType === 'Invoke' ? 'ACCEPT' : undefined,
          emittedCount: spec.txType === 'Invoke' && idx % 2 === 0 ? 1 : 0,
        };
        listeners.tx.forEach((cb) => cb(tx));
      }
      idx++;
    };
    emitBatch();
    setInterval(emitBatch, 350);
  }, 250);
})();
`;

async function run() {
  await fs.mkdir(outDir, { recursive: true });
  const preloadPath = path.join(rootDir, 'scripts', '.tmp-showcase-preload.cjs');
  await fs.writeFile(preloadPath, SHOWCASE_PRELOAD_JS, 'utf8');

  const capWin = new BrowserWindow({
    width: 1440,
    height: 900,
    show: true,
    frame: false,
    backgroundColor: '#050914',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: false,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  capWin.webContents.on('console-message', (_e, level, message, line, sourceId) => {
    if (level >= 2) console.error('[renderer]', level, message, sourceId + ':' + line);
  });
  capWin.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.error('[did-fail-load]', code, desc, url);
  });

  await capWin.loadFile(path.join(rootDir, 'dist', 'index.html'));
  await delay(2600);

  const snap = async (filename) => {
    const img = await capWin.webContents.capturePage();
    await fs.writeFile(path.join(outDir, filename), img.toPNG());
    console.log('[capture]', filename);
  };

  const clickNavByText = async (label) => {
    await capWin.webContents.executeJavaScript(`
      (() => {
        const btns = Array.from(document.querySelectorAll('aside button'));
        const target = btns.find((b) => b.textContent && b.textContent.includes(${JSON.stringify(label)}));
        if (target) target.click();
      })();
    `);
  };

  // 1. Command Deck
  await snap('01-command-deck.png');

  // 2. Wallets & DeFi
  await clickNavByText('Wallets & DeFi');
  await delay(1400);
  await snap('02-wallets-defi.png');

  // 3. 3D Globe
  await clickNavByText('3D Globe');
  await delay(2200);
  await snap('03-3d-globe.png');

  // 4. Tokens & DEX (click EVR tile to show Pro OHLCV Chart + CLOB Depth Wall)
  await clickNavByText('Tokens & DEX');
  await delay(1200);
  await capWin.webContents.executeJavaScript(`
    (() => {
      const btns = Array.from(document.querySelectorAll('main button'));
      const evr = btns.find((b) => b.textContent && b.textContent.includes('EVR'));
      if (evr) evr.click();
    })();
  `);
  await delay(1400);
  await snap('04-tokens-dex.png');

  // 5. URIToken Studio (XLS-35)
  await clickNavByText('URIToken Studio');
  await delay(1400);
  await snap('05-uritoken-studio.png');

  // 6. Hooks & Rewards Studio
  await clickNavByText('Hooks & Rewards');
  await delay(1400);
  await snap('06-hooks-rewards.png');

  // 7. My Node Ops (click Poll Node so Node Health Doctor + 22 Peers show live!)
  await clickNavByText('My Node Ops');
  await delay(1000);
  await capWin.webContents.executeJavaScript(`
    (() => {
      const btns = Array.from(document.querySelectorAll('main button'));
      const poll = btns.find((b) => b.textContent && b.textContent.includes('Poll Node'));
      if (poll) poll.click();
    })();
  `);
  await delay(1200);
  await snap('07-node-ops.png');

  // 8. Xahau Academy — Interactive Visual Animations
  await clickNavByText('Xahau Academy');
  await delay(1000);
  await capWin.webContents.executeJavaScript(`
    (() => {
      const btns = Array.from(document.querySelectorAll('main button'));
      const anim = btns.find((b) => b.textContent && b.textContent.includes('Interactive Animations'));
      if (anim) anim.click();
    })();
  `);
  await delay(1600);
  await snap('08-xahau-academy-animations.png');

  await fs.rm(preloadPath, { force: true });
  capWin.destroy();
  app.quit();
}

app.whenReady().then(run).catch((err) => {
  console.error(err);
  app.exit(1);
});
