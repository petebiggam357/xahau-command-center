import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  buildXrplTransactionFromIntent,
  WalletVaultService,
} from '../electron/walletVaultService';
import type { XrplStreamManager } from '../electron/xrplStream';
import { NETWORK_PRESETS } from '../src/shared/networks';
import { generateRippledConfigBundle } from '../src/shared/studioUtils';
import { classifyTransaction, extractIssuedTokensFromTx, formatXrplAmount } from '../src/shared/xrplCodec';

const TEST_ACCOUNT = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
const TEST_DEST = 'rNTfyfJaYFbcqSwTKxNwTC322zFziC5LiE';
const EVR_ISSUER = 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8';
const SAMPLE_URITOKEN_ID = 'A'.repeat(64);

describe('XAHAU Command Center v0.0.1-alpha Native Protocol Suite', () => {
  let tmpDir = '';

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'xahau-cc-proto-'));
  });

  afterEach(async () => {
    if (tmpDir) {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('configures Xahau Mainnet (21337) and Testnet (21338) endpoints and explorers', () => {
    expect(NETWORK_PRESETS.mainnet.chainNetworkId).toBe(21337);
    expect(NETWORK_PRESETS.mainnet.endpoints[0]).toBe('wss://xahau.network/');
    expect(NETWORK_PRESETS.mainnet.explorerUrl).toBe('https://xahscan.com');

    expect(NETWORK_PRESETS.testnet.chainNetworkId).toBe(21338);
    expect(NETWORK_PRESETS.testnet.endpoints[0]).toBe('wss://xahau-test.net/');
    expect(NETWORK_PRESETS.testnet.faucetUrl).toBe('https://xahau-test.net/accounts');
  });

  it('builds Xahau ClaimReward, URIToken*, Invoke, and Remit transactions cleanly', () => {
    const claim = buildXrplTransactionFromIntent({
      kind: 'ClaimReward',
      account: TEST_ACCOUNT,
    });
    expect(claim.tx.TransactionType).toBe('ClaimReward');
    expect(claim.tx.Issuer).toBe('rrrrrrrrrrrrrrrrrrrrrhoLvTp');

    const optOut = buildXrplTransactionFromIntent({
      kind: 'ClaimReward',
      account: TEST_ACCOUNT,
      optOut: true,
    });
    expect(optOut.tx.Flags).toBe(1);

    const uriMint = buildXrplTransactionFromIntent({
      kind: 'URITokenMint',
      account: TEST_ACCOUNT,
      uriText: 'ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf4dfuylqabf3oclgtqy55fbzdi',
      burnable: true,
      amountXah: '10',
    });
    expect(uriMint.tx.TransactionType).toBe('URITokenMint');
    expect(uriMint.tx.Flags).toBe(1);
    expect(uriMint.tx.Amount).toBe('10000000');

    const uriSell = buildXrplTransactionFromIntent({
      kind: 'URITokenCreateSellOffer',
      account: TEST_ACCOUNT,
      uriTokenId: SAMPLE_URITOKEN_ID,
      amountXah: '25',
      destination: TEST_DEST,
    });
    expect(uriSell.tx.TransactionType).toBe('URITokenCreateSellOffer');
    expect(uriSell.tx.URITokenID).toBe(SAMPLE_URITOKEN_ID);
    expect(uriSell.tx.Amount).toBe('25000000');

    const invoke = buildXrplTransactionFromIntent({
      kind: 'Invoke',
      account: TEST_ACCOUNT,
      destination: TEST_DEST,
      hookParameters: [{ name: 'action', value: 'ping' }],
    });
    expect(invoke.tx.TransactionType).toBe('Invoke');
    expect(Array.isArray(invoke.tx.HookParameters)).toBe(true);

    const remit = buildXrplTransactionFromIntent({
      kind: 'Remit',
      account: TEST_ACCOUNT,
      destination: TEST_DEST,
      amounts: [
        { currency: 'XAH', value: '5' },
        { currency: 'EVR', issuer: EVR_ISSUER, value: '12.5' },
      ],
    });
    expect(remit.tx.TransactionType).toBe('Remit');
    expect(Array.isArray(remit.tx.Amounts)).toBe(true);
  });

  it('automatically injects Xahau NetworkID (21337) during preflightTransaction', async () => {
    const vault = new WalletVaultService(tmpDir);
    const mockStream = {
      getStatus: () => ({
        connected: true,
        connecting: false,
        networkId: 'mainnet' as const,
        endpoint: 'wss://xahau.network/',
        latencyMs: 25,
        serverLoadFactor: 1,
        consensusPhase: 'accepted' as const,
      }),
      request: async (cmd: string) => {
        if (cmd === 'account_info') {
          return {
            result: {
              account_data: {
                Account: TEST_ACCOUNT,
                Balance: '50000000',
                Sequence: 12,
                Flags: 0,
              },
            },
          };
        }
        if (cmd === 'server_info') {
          return {
            result: {
              info: {
                network_id: 21337,
                load_factor: 1,
                validated_ledger: {
                  seq: 12000000,
                  base_fee_xrp: 0.00001,
                  reserve_base_xrp: 1,
                  reserve_inc_xrp: 0.2,
                },
              },
            },
          };
        }
        return { result: {} };
      },
    } as unknown as XrplStreamManager;

    const preview = await vault.preflightTransaction(mockStream, {
      kind: 'ClaimReward',
      account: TEST_ACCOUNT,
    });
    expect(preview.ok).toBe(true);
    expect(preview.txJson.NetworkID).toBe(21337);
    expect(preview.txJson.TransactionType).toBe('ClaimReward');
    expect(preview.summaryLines.some((s) => s.label === 'Xahau NetworkID' && s.value === '21337')).toBe(true);
  });

  it('classifies Xahau native transactions and formats drops as XAH', () => {
    expect(formatXrplAmount('2500000')).toBe('2.5 XAH');

    expect(classifyTransaction({ TransactionType: 'SetHook' }).category).toBe('amm');
    expect(classifyTransaction({ TransactionType: 'Invoke' }).amountDisplay).toBe('Hook Invoke');
    expect(classifyTransaction({ TransactionType: 'ClaimReward' }).category).toBe('mpt');
    expect(classifyTransaction({ TransactionType: 'URITokenMint' }).category).toBe('nft');

    const remitTx = {
      TransactionType: 'Remit',
      Amounts: [
        { AmountEntry: { Amount: { currency: 'EVR', issuer: EVR_ISSUER, value: '42' } } },
      ],
    };
    expect(classifyTransaction(remitTx).category).toBe('token');
    const extracted = extractIssuedTokensFromTx(remitTx);
    expect(extracted).toHaveLength(1);
    expect(extracted[0].currency).toBe('EVR');
    expect(extracted[0].issuer).toBe(EVR_ISSUER);
  });

  it('generates Xahau xahaud.cfg and validators-xahau.txt with NetworkID 21337 / 21338', () => {
    const mainCfg = generateRippledConfigBundle({
      network: 'mainnet',
      sizing: '32gb-standard',
      dbBackend: 'NuDB',
      dataDir: '/var/lib/xahaud',
      onlineDeleteLedgers: 2000,
      maxPeers: 50,
      enablePublicWs: false,
    });
    expect(mainCfg.rippledCfg).toContain('[network_id]\n21337');
    expect(mainCfg.rippledCfg).toContain('port = 21337');
    expect(mainCfg.rippledCfg).toContain('validators-xahau.txt');
    expect(mainCfg.validatorsTxt).toContain('https://vl.xahau.org/');

    const testCfg = generateRippledConfigBundle({
      network: 'testnet',
      sizing: '16gb-light',
      dbBackend: 'RocksDB',
      dataDir: '/var/lib/xahaud',
      onlineDeleteLedgers: 1000,
      maxPeers: 30,
      enablePublicWs: false,
    });
    expect(testCfg.rippledCfg).toContain('[network_id]\n21338');
    expect(testCfg.validatorsTxt).toContain('https://vl.xahau-test.net/');
  });
});
