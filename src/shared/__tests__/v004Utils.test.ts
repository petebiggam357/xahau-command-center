import { describe, expect, it } from 'vitest';
import {
  auditXahauReserves,
  buildHookSlotArray,
  decodeBurn2MintImport,
  decodeEvernodeHostState,
  EVERNODE_EVR_ISSUER,
  formatHookGrants,
  normalizeHookSlotIndex,
  summarizeClaimRewardHistory,
} from '../v004Utils';
import { parseNaturalLanguageAgentIntent } from '../mcpAgentUtils';
import type { WalletPortfolioSnapshot } from '../types';

function makePortfolio(overrides: Partial<WalletPortfolioSnapshot> = {}): WalletPortfolioSnapshot {
  return {
    address: 'rDemoXahauTreasury888888888888888',
    funded: true,
    fetchedAt: Date.now(),
    totalXrp: 1000,
    totalXrpDisplay: '1,000',
    baseReserveXrp: 1,
    ownerReserveXrp: 1.0,
    spendableXrp: 998,
    sequence: 42,
    ownerCount: 5,
    flags: {
      blackholed: false,
      disableMaster: false,
      globalFreeze: false,
      noFreeze: false,
      allowClawback: false,
      requireAuth: false,
      defaultRipple: false,
      depositAuth: false,
    },
    tokens: [],
    offers: [],
    escrows: [],
    checks: [],
    nfts: [],
    recentTransactions: [],
    ...overrides,
  };
}

describe('v0.0.4-alpha Xahau Reserve & Dust Sweeper', () => {
  it('identifies empty trustlines, dust trustlines, stale offers, and matured escrows', () => {
    const now = 1_800_000_000_000;
    const portfolio = makePortfolio({
      tokens: [
        { currency: 'EVR', currencyRaw: 'EVR', issuer: EVERNODE_EVR_ISSUER, balance: '0', limit: '1000', noRipple: true, authorized: true, freeze: false },
        { currency: 'DUST', currencyRaw: 'DUST', issuer: 'rIssuerDust11111111111111111111111', balance: '0.002', limit: '1000', noRipple: true, authorized: true, freeze: false },
        { currency: 'USD', currencyRaw: 'USD', issuer: 'rhub8VRN55s94qWKDv6jmDy1pUykJzF3wq', balance: '250.00', limit: '10000', noRipple: true, authorized: true, freeze: false },
      ],
      offers: [
        { seq: 101, flags: 0, takerGetsDisplay: '50 XAH', takerPaysDisplay: '20 EVR' },
      ],
      escrows: [
        { index: 'E1', account: 'rDemoXahauTreasury888888888888888', destination: 'rDest1111111111111111111111111111', amountXrp: '100', finishAfterMs: now - 10_000, offerSequence: 99 },
      ],
    });

    const audit = auditXahauReserves(portfolio, 0.2, now);
    expect(audit.actions.map((a) => a.category)).toEqual([
      'empty-trustline',
      'dust-trustline',
      'stale-offer',
      'claimable-escrow',
    ]);
    expect(audit.reclaimableCount).toBe(3);
    expect(audit.dustCount).toBe(1);
    expect(audit.reclaimableReserveXah).toBeCloseTo(0.8, 4);
    expect(audit.actions[0].intent?.kind).toBe('TrustSet');
    expect(audit.actions[2].intent?.kind).toBe('OfferCancel');
  });
});

describe('v0.0.4-alpha Multi-Slot Hook Chain & HookGrants', () => {
  it('pads preceding slots with empty Hook objects for target slot 0..9', () => {
    expect(normalizeHookSlotIndex(-2)).toBe(0);
    expect(normalizeHookSlotIndex(15)).toBe(9);
    const arr = buildHookSlotArray({ HookHash: 'A'.repeat(64) }, 3);
    expect(arr).toHaveLength(4);
    expect(arr[0]).toEqual({ Hook: {} });
    expect(arr[2]).toEqual({ Hook: {} });
    expect(arr[3]).toEqual({ Hook: { HookHash: 'A'.repeat(64) } });
  });

  it('validates and formats HookGrants with optional Authorize r-address', () => {
    const grants = formatHookGrants([
      { hookHash: '0x' + 'ab'.repeat(32), authorize: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8' },
      { hookHash: 'cd'.repeat(32) },
    ]);
    expect(grants).toHaveLength(2);
    expect(grants[0].HookGrant.HookHash).toBe('AB'.repeat(32));
    expect(grants[0].HookGrant.Authorize).toBe('rEvernodee8dJLaFsujS6q1EiXvZYmHXr8');
    expect(grants[1].HookGrant.Authorize).toBeUndefined();

    expect(() => formatHookGrants([{ hookHash: 'bad-hex' }])).toThrow();
    expect(() => formatHookGrants([{ hookHash: 'AA'.repeat(32), authorize: 'invalid-addr' }])).toThrow();
  });
});

describe('v0.0.4-alpha Evernode Host & Burn2Mint Import Decoders', () => {
  it('decodes Evernode host balance, EVR trustline, hooks, and URITokens', () => {
    const report = decodeEvernodeHostState({
      hostAddress: 'rHostDemo1111111111111111111111111',
      accountInfoResult: { account_data: { Balance: '125000000', Domain: '657665726E6F64652E6F7267' } },
      accountLinesResult: { lines: [{ currency: 'EVR', account: EVERNODE_EVR_ISSUER, balance: '1420.5' }] },
      accountObjectsResult: {
        account_objects: [
          { LedgerEntryType: 'Hook', Hooks: [{ Hook: {} }] },
          { LedgerEntryType: 'URIToken', URI: '657665726E6F6465' },
        ],
      },
    });
    expect(report.xahBalance).toBe(125);
    expect(report.evrBalance).toBe(1420.5);
    expect(report.domain).toBe('evernode.org');
    expect(report.hookCount).toBe(1);
    expect(report.evernodeLeaseTokens).toBe(1);
    expect(report.status).toBe('active-host');
  });

  it('decodes Burn2Mint Import transaction with embedded JSON proof', () => {
    const jsonPayload = JSON.stringify({ Account: 'rBurner1111111111111111111111111', Fee: '15000000' });
    const hexBlob = Buffer.from(jsonPayload, 'utf8').toString('hex').toUpperCase();
    const report = decodeBurn2MintImport({
      TransactionType: 'Import',
      Account: 'rImporter111111111111111111111111',
      ImportVLSequence: 12,
      Blob: hexBlob,
    });
    expect(report.isImportTx).toBe(true);
    expect(report.importVlSequence).toBe(12);
    expect(report.hasEmbeddedJson).toBe(true);
    expect(report.mintedXahDisplay).toBe('15 XAH');
    expect(report.warnings).toHaveLength(0);
  });
});

describe('v0.1.0-beta Local Copilot Xahau Routing & ClaimReward Trend', () => {
  it('routes plain-English Xahau prompts to the 4 Xahau-native MCP tools', () => {
    const claimPlan = parseNaturalLanguageAgentIntent('claim my XAH rewards');
    expect(claimPlan[0]?.toolName).toBe('xahau_draft_claim_reward');

    const auditPlan = parseNaturalLanguageAgentIntent(
      'audit reserves for rEvernodee8dJLaFsujS6q1EiXvZYmHXr8'
    );
    expect(auditPlan[0]).toEqual({
      toolName: 'xahau_reserve_audit',
      args: { address: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8' },
    });

    const rewardsPlan = parseNaturalLanguageAgentIntent(
      'check balance rewards for rEvernodee8dJLaFsujS6q1EiXvZYmHXr8'
    );
    expect(rewardsPlan[0]).toEqual({
      toolName: 'xahau_rewards_status',
      args: { address: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8' },
    });

    const ns = 'A'.repeat(64);
    const hookStatePlan = parseNaturalLanguageAgentIntent(
      `decode hook state rEvernodee8dJLaFsujS6q1EiXvZYmHXr8 ${ns}`
    );
    expect(hookStatePlan[0]).toEqual({
      toolName: 'xahau_hook_state_decode',
      args: { account: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8', namespaceId: ns },
    });
  });

  it('summarizes ClaimReward history into cumulative XAH & USD income trend', () => {
    const summary = summarizeClaimRewardHistory(
      [
        { txType: 'Payment', hash: 'P1', account: 'rA', amountDisplay: '500 XAH', timestamp: 1000 },
        { txType: 'ClaimReward', hash: 'C1', account: 'rA', amountDisplay: '+120.5 XAH', timestamp: 2000 },
        { txType: 'ClaimReward', hash: 'C2', account: 'rA', amountDisplay: '+135.25 XAH', timestamp: 3000 },
      ],
      0.1
    );
    expect(summary.claimCount).toBe(2);
    expect(summary.totalClaimedXah).toBeCloseTo(255.75, 4);
    expect(summary.totalClaimedUsd).toBeCloseTo(25.58, 2);
    expect(summary.cumulativeSeries).toHaveLength(2);
    expect(summary.cumulativeSeries[1].cumulativeXah).toBeCloseTo(255.75, 4);
  });
});
