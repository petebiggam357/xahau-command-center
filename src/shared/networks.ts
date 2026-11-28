import type { NetworkId, NetworkPreset } from './types';

export const NETWORK_PRESETS: Record<NetworkId, NetworkPreset> = {
  mainnet: {
    id: 'mainnet',
    label: 'Xahau Mainnet',
    badge: 'MAINNET',
    chainNetworkId: 21337,
    endpoints: [
      'wss://xahau.network/',
      'wss://xahau.org/',
    ],
    explorerUrl: 'https://xahscan.com',
    vhsBaseUrl: 'https://vl.xahau.org',
  },
  testnet: {
    id: 'testnet',
    label: 'Xahau Testnet',
    badge: 'TESTNET',
    chainNetworkId: 21338,
    endpoints: [
      'wss://xahau-test.net/',
    ],
    explorerUrl: 'https://test.xahscan.com',
    faucetUrl: 'https://xahau-test.net/accounts',
    vhsBaseUrl: 'https://vl.xahau-test.net',
  },
  devnet: {
    id: 'devnet',
    label: 'Xahau JSHooks Devnet',
    badge: 'DEVNET',
    chainNetworkId: 21338,
    endpoints: [
      'wss://jshooks.xahau-test.net/',
      'wss://xahau-test.net/',
    ],
    explorerUrl: 'https://test.xahscan.com',
    faucetUrl: 'https://xahau-test.net/accounts',
  },
  custom: {
    id: 'custom',
    label: 'Custom / Local xahaud',
    badge: 'CUSTOM',
    endpoints: ['ws://127.0.0.1:6006/'],
    explorerUrl: 'https://xahscan.com',
  },
};

export const TX_CATEGORY_META = {
  payment: { label: 'XAH Payment', color: '#fbbf24', lane: 0 },
  token: { label: 'IOU / Remit', color: '#34d399', lane: 1 },
  dex: { label: 'DEX Orderbook', color: '#22d3ee', lane: 2 },
  amm: { label: 'Hooks / Cron', color: '#a78bfa', lane: 3 },
  nft: { label: 'URIToken', color: '#f472b6', lane: 4 },
  mpt: { label: 'Rewards / Gov', color: '#2dd4bf', lane: 1 },
  trust: { label: 'TrustLine', color: '#60a5fa', lane: 5 },
  escrow: { label: 'Escrow / Check', color: '#fb923c', lane: 5 },
  system: { label: 'Account / UNL', color: '#94a3b8', lane: 5 },
} as const;
