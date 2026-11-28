import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { encode, encodeForSigning } from 'xahau';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { decodeValidatorManifestMetadata } from '../electron/directoryService';
import {
  buildXrplTransactionFromIntent,
  WalletVaultService,
} from '../electron/walletVaultService';
import type { XrplStreamManager } from '../electron/xrplStream';
import { NETWORK_PRESETS } from '../src/shared/networks';
import { generateRippledConfigBundle } from '../src/shared/studioUtils';
import {
  accountIdHexToClassicAddress,
  classicAddressToAccountIdHex,
  computeBalanceRewardStatus,
  computeHookHeartbeat,
  computeHookOnBitmask,
  computeOrderbookMidPrice,
  decodeHookExecutions,
  decodeHookOnBitmask,
  decodeHookStateEntries,
  decodeObjectRemarks,
  decodeXflFloat,
  encodeXflFloat,
  parseGovernanceSummary,
  XAHAU_REWARD_DELAY_SEC,
} from '../src/shared/xahauUtils';
import { classifyTransaction, extractIssuedTokensFromTx, formatXrplAmount, utf8ToHex } from '../src/shared/xrplCodec';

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

  it('computes and decodes Xahau HookOn bitmasks (including non-inverted Invoke bit 99)', () => {
    const emptyMask = computeHookOnBitmask([]);
    expect(emptyMask).toBe('FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF7FFFFFFFFFFFFFFFFFFFFFFFF');
    expect(decodeHookOnBitmask(emptyMask)).toEqual([]);

    const payAndInvoke = computeHookOnBitmask(['Payment', 'Invoke', 'Cron']);
    const decoded = decodeHookOnBitmask(payAndInvoke);
    expect(decoded).toContain('Payment');
    expect(decoded).toContain('Invoke');
    expect(decoded).toContain('Cron');
    expect(decoded).not.toContain('Remit');
  });

  it('builds and binary-encodes SetHook (install/delete) and CronSet (schedule/cancel) via xahau codec', () => {
    const install = buildXrplTransactionFromIntent({
      kind: 'SetHook',
      account: TEST_ACCOUNT,
      mode: 'install',
      createCodeHex: '0061736D01000000',
      hookOnHex: computeHookOnBitmask(['Payment', 'Invoke']),
      hookNamespaceHex: '1'.repeat(64),
      override: true,
    });
    expect(install.tx.TransactionType).toBe('SetHook');
    const encodedSetHook = encodeForSigning({
      ...install.tx,
      NetworkID: 21337,
      Sequence: 1,
      Fee: '100000',
      SigningPubKey: 'ED' + '00'.repeat(32),
    } as never);
    expect(encodedSetHook.length).toBeGreaterThan(20);

    const del = buildXrplTransactionFromIntent({
      kind: 'SetHook',
      account: TEST_ACCOUNT,
      mode: 'delete',
      deleteNamespace: true,
    });
    expect(del.tx.TransactionType).toBe('SetHook');

    const cronSched = buildXrplTransactionFromIntent({
      kind: 'CronSet',
      account: TEST_ACCOUNT,
      mode: 'schedule',
      startTimeUnixMs: Date.now() + 600_000,
      repeatCount: 10,
      delaySeconds: 3600,
    });
    expect(cronSched.tx.TransactionType).toBe('CronSet');
    expect(cronSched.tx.RepeatCount).toBe(10);
    const encodedCron = encodeForSigning({
      ...cronSched.tx,
      NetworkID: 21337,
      Sequence: 2,
      Fee: '12',
      SigningPubKey: 'ED' + '00'.repeat(32),
    } as never);
    expect(encodedCron.length).toBeGreaterThan(20);

    const cronCancel = buildXrplTransactionFromIntent({
      kind: 'CronSet',
      account: TEST_ACCOUNT,
      mode: 'cancel',
    });
    expect(cronCancel.tx.Flags).toBe(1);
  });

  it('decodes HookExecutions and EmitDetails from validated Xahau transaction metadata', () => {
    const trace = decodeHookExecutions({
      EmitDetails: {
        EmitParentTxnID: 'B'.repeat(64),
        EmitHookHash: 'C'.repeat(64),
        EmitBurden: '1',
      },
      meta: {
        HookExecutions: [
          {
            HookExecution: {
              HookAccount: TEST_DEST,
              HookHash: 'D'.repeat(64),
              HookReturnCode: '0',
              HookReturnString: utf8ToHex('Accepted by Carbon Hook'),
              HookInstructionCount: '142',
              HookResult: 3,
              HookEmitCount: 1,
              HookStateChangeCount: 2,
            },
          },
        ],
      },
    });
    expect(trace.emitDetails?.emitParentTxnId).toBe('B'.repeat(64));
    expect(trace.executions).toHaveLength(1);
    expect(trace.executions[0].resultLabel).toBe('ACCEPT');
    expect(trace.executions[0].returnString).toBe('Accepted by Carbon Hook');
    expect(trace.executions[0].emitCount).toBe(1);
  });

  it('computes live Balance Rewards 30-day countdown, progress, and estimated claimable XAH', () => {
    const notEnrolled = computeBalanceRewardStatus({ balanceXah: 10_000 });
    expect(notEnrolled.enrolled).toBe(false);

    const nowMs = Date.UTC(2026, 10, 28, 12, 0, 0);
    const rippleNowSec = Math.floor(nowMs / 1000) - 946_684_800;

    // 15 days ago => 50% progress, not yet eligible
    const midCycle = computeBalanceRewardStatus({
      balanceXah: 30_000,
      rewardLgrFirst: 10_000_000,
      rewardTime: rippleNowSec - Math.floor(XAHAU_REWARD_DELAY_SEC / 2),
      currentLedgerIndex: 10_400_000,
      nowUnixMs: nowMs,
    });
    expect(midCycle.enrolled).toBe(true);
    expect(midCycle.eligibleNow).toBe(false);
    expect(midCycle.progressPct).toBe(50);
    expect(midCycle.estimatedClaimableXah).toBeGreaterThan(45);

    // 31 days ago => eligible NOW
    const ready = computeBalanceRewardStatus({
      balanceXah: 30_000,
      rewardLgrFirst: 10_000_000,
      rewardTime: rippleNowSec - (XAHAU_REWARD_DELAY_SEC + 86_400),
      nowUnixMs: nowMs,
    });
    expect(ready.eligibleNow).toBe(true);
    expect(ready.countdownLabel).toBe('Claim Ready NOW');
  });

  it('decodes signed binary validator manifest domains and computes CLOB mid-price + governance seats', () => {
    const hexManifest = encode({
      Sequence: 7,
      Domain: utf8ToHex('evernode.org'),
      SigningPubKey: 'ED' + '11'.repeat(32),
    } as never);
    const b64Manifest = Buffer.from(hexManifest, 'hex').toString('base64');
    const meta = decodeValidatorManifestMetadata(b64Manifest);
    expect(meta.domain).toBe('evernode.org');
    expect(meta.sequence).toBe(7);

    const mid = computeOrderbookMidPrice(
      [{ price: 1.9, size: 100, total: 100, account: TEST_ACCOUNT }],
      [{ price: 2.1, size: 100, total: 100, account: TEST_DEST }]
    );
    expect(mid.midPriceXah).toBe(2);
    expect(mid.spreadPct).toBe(10);

    const gov = parseGovernanceSummary({
      network_id: 21337,
      validation_quorum: 10,
      unl_report: {
        report: {
          ActiveValidators: [{ ActiveValidator: { Account: TEST_DEST, PublicKey: 'ED1234' } }],
        },
      },
    });
    expect(gov?.networkId).toBe(21337);
    expect(gov?.activeValidators).toHaveLength(1);
    expect(gov?.activeValidators[0].account).toBe(TEST_DEST);
  });

  it('builds and binary-encodes SetHook HookHash reference installs and XLS-56 SetRemarks via xahau codec', () => {
    const refHook = buildXrplTransactionFromIntent({
      kind: 'SetHook',
      account: TEST_ACCOUNT,
      mode: 'reference',
      hookHashHex: 'F'.repeat(64),
      hookOnHex: computeHookOnBitmask(['Payment', 'SetRemarks']),
      hookNamespaceHex: '2'.repeat(64),
      override: true,
      hookParameters: [{ name: 'PCT', value: '5' }],
    });
    expect(refHook.tx.TransactionType).toBe('SetHook');
    const encodedRef = encodeForSigning({
      ...refHook.tx,
      NetworkID: 21337,
      Sequence: 5,
      Fee: '12',
      SigningPubKey: 'ED' + '00'.repeat(32),
    } as never);
    expect(encodedRef.length).toBeGreaterThan(20);

    const remarksTx = buildXrplTransactionFromIntent({
      kind: 'SetRemarks',
      account: TEST_ACCOUNT,
      objectId: 'E'.repeat(64),
      remarks: [
        { name: 'invoice', value: 'INV-2026-01', immutable: false },
        { name: 'provenance', value: 'verified', immutable: true },
      ],
    });
    expect(remarksTx.tx.TransactionType).toBe('SetRemarks');
    const encodedRemarks = encodeForSigning({
      ...remarksTx.tx,
      NetworkID: 21337,
      Sequence: 6,
      Fee: '12',
      SigningPubKey: 'ED' + '00'.repeat(32),
    } as never);
    expect(encodedRemarks.length).toBeGreaterThan(20);
  });

  it('round-trips Xahau XFL 64-bit floats in both Big-Endian and Little-Endian hex', () => {
    const enc = encodeXflFloat('12.5');
    expect(enc.ok).toBe(true);
    expect(enc.hexBE?.length).toBe(16);
    expect(enc.hexLE?.length).toBe(16);

    const decBe = decodeXflFloat(enc.hexBE!, false);
    expect(decBe.ok).toBe(true);
    expect(decBe.value).toBe('12.5');

    const decLe = decodeXflFloat(enc.hexLE!, true);
    expect(decLe.ok).toBe(true);
    expect(decLe.value).toBe('12.5');

    const neg = encodeXflFloat('-0.0025');
    expect(neg.ok).toBe(true);
    expect(decodeXflFloat(neg.hexBE!, false).value).toBe('-0.0025');

    const zero = encodeXflFloat('0');
    expect(zero.hexBE).toBe('0000000000000000');
    expect(decodeXflFloat('0000000000000000').value).toBe('0');
  });

  it('converts classic Xahau r-addresses to 20-byte AccountID hex and back cleanly', () => {
    const genesisHex = classicAddressToAccountIdHex(TEST_ACCOUNT);
    expect(genesisHex).toBe('B5F762798A53D543A014CAF8B297CFF8F2F937E8');
    expect(accountIdHexToClassicAddress(genesisHex!)).toBe(TEST_ACCOUNT);

    const destHex = classicAddressToAccountIdHex(TEST_DEST);
    expect(destHex?.length).toBe(40);
    expect(accountIdHexToClassicAddress(destHex!)).toBe(TEST_DEST);
    expect(classicAddressToAccountIdHex('rInvalidChecksum1234567890')).toBeNull();
  });

  it('decodes HookState entries (UTF-8, r-address, XFL), XLS-56 Remarks, and live Hook Heartbeat', () => {
    const destHex = classicAddressToAccountIdHex(TEST_DEST)!;
    const xflLe = encodeXflFloat('42.5').hexLE!;

    const states = decodeHookStateEntries({
      namespace_entries: [
        { HookStateKey: utf8ToHex('treasury').padStart(64, '0'), HookStateData: destHex },
        { HookStateKey: utf8ToHex('rate').padStart(64, '0'), HookStateData: xflLe },
      ],
    });
    expect(states).toHaveLength(2);
    expect(states[0].keyDecoded).toBe('treasury');
    expect(states[0].dataKind).toBe('address');
    expect(states[0].dataDecoded).toBe(TEST_DEST);
    expect(states[1].dataKind).toBe('xfl');
    expect(states[1].dataDecoded).toContain('42.5');

    const remarks = decodeObjectRemarks({
      account_data: {
        Remarks: [
          { Remark: { RemarkName: utf8ToHex('tier'), RemarkValue: utf8ToHex('gold'), Flags: 1 } },
        ],
      },
    });
    expect(remarks).toHaveLength(1);
    expect(remarks[0].name).toBe('tier');
    expect(remarks[0].value).toBe('gold');
    expect(remarks[0].immutable).toBe(true);

    const hb = computeHookHeartbeat([
      {
        id: '1',
        hash: '1'.repeat(64),
        txType: 'Invoke',
        category: 'amm',
        account: TEST_ACCOUNT,
        amountDisplay: 'Hook Invoke',
        amountXrpEstimate: 25,
        feeDrops: 12,
        validated: true,
        timestamp: Date.now(),
        isWhale: false,
        raw: {
          EmitDetails: { EmitParentTxnID: '9'.repeat(64) },
          meta: {
            HookExecutions: [
              { HookExecution: { HookAccount: TEST_DEST, HookHash: 'A'.repeat(64), HookResult: 3 } },
              { HookExecution: { HookAccount: TEST_ACCOUNT, HookHash: 'B'.repeat(64), HookResult: 1 } },
            ],
          },
        },
      },
    ]);
    expect(hb.acceptCount).toBe(1);
    expect(hb.rollbackCount).toBe(1);
    expect(hb.emittedTxCount).toBe(1);
    expect(hb.hookConfigCount).toBe(1);
  });
});
