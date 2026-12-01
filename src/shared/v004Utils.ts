// v0.0.4-alpha: Pure Xahau Reserve Sweeper, Multi-Slot Hook Chain / HookGrants,
// Evernode (EVR) Host State Decoder, and Burn2Mint (Import tt=97) Proof Inspector

import type { WalletPortfolioSnapshot, WalletTxIntent } from './types';
import { decodeHookStateEntries } from './xahauUtils';

// ─────────────────────────────────────────────────────────────────────────────
// 1. Xahau Reserve & Dust Sweeper (Reclaim trapped 0.2 XAH owner reserves)
// ─────────────────────────────────────────────────────────────────────────────

export type SweepCategory =
  | 'empty-trustline'
  | 'stale-offer'
  | 'expired-escrow'
  | 'claimable-escrow'
  | 'burnable-uritoken'
  | 'dust-trustline';

export interface XahauSweepAction {
  id: string;
  category: SweepCategory;
  label: string;
  detail: string;
  reclaimableXah: number;
  autoDraftable: boolean;
  intent?: WalletTxIntent;
}

export interface XahauReserveAuditResult {
  address: string;
  ownerCount: number;
  ownerReserveIncXah: number;
  totalLockedReserveXah: number;
  reclaimableReserveXah: number;
  reclaimableCount: number;
  dustCount: number;
  actions: XahauSweepAction[];
}

export function auditXahauReserves(
  portfolio: WalletPortfolioSnapshot,
  ownerReserveIncXah = 0.2,
  nowMs = Date.now()
): XahauReserveAuditResult {
  const actions: XahauSweepAction[] = [];
  const defaultRipple = Boolean(portfolio.flags?.defaultRipple);
  let dustCount = 0;

  // 1. Trustlines: empty (0 balance) vs dust (< 0.01)
  for (const t of portfolio.tokens ?? []) {
    const numericBal = Number(String(t.balance ?? '0').replace(/,/g, ''));
    const absBal = Number.isFinite(numericBal) ? Math.abs(numericBal) : 0;
    if (t.freeze) continue;

    if (absBal === 0) {
      actions.push({
        id: `tl-empty-${t.currencyRaw || t.currency}-${t.issuer}`,
        category: 'empty-trustline',
        label: `Remove empty ${t.currency} trustline`,
        detail: `Issuer ${t.issuer.slice(0, 10)}…${t.issuer.slice(-5)} • 0 balance • frees ${ownerReserveIncXah.toFixed(2)} XAH`,
        reclaimableXah: ownerReserveIncXah,
        autoDraftable: true,
        intent: {
          kind: 'TrustSet',
          account: portfolio.address,
          currency: t.currencyRaw || t.currency,
          issuer: t.issuer,
          limit: '0',
          allowRippling: defaultRipple,
        },
      });
    } else if (absBal > 0 && absBal < 0.01) {
      dustCount += 1;
      actions.push({
        id: `tl-dust-${t.currencyRaw || t.currency}-${t.issuer}`,
        category: 'dust-trustline',
        label: `Dust ${t.currency} balance (${t.balance})`,
        detail: `Return ${t.balance} ${t.currency} to issuer ${t.issuer.slice(0, 10)}… first, then close trustline to free ${ownerReserveIncXah.toFixed(2)} XAH`,
        reclaimableXah: ownerReserveIncXah,
        autoDraftable: true,
        intent: {
          kind: 'Payment',
          account: portfolio.address,
          destination: t.issuer,
          asset: {
            currency: t.currencyRaw || t.currency,
            issuer: t.issuer,
            value: String(absBal),
          },
          memoText: 'Return dust to issuer before trustline close',
        },
      });
    }
  }

  // 2. Stale open DEX offers
  for (const o of portfolio.offers ?? []) {
    actions.push({
      id: `offer-${o.seq}`,
      category: 'stale-offer',
      label: `Cancel DEX Offer #${o.seq}`,
      detail: `${o.takerGetsDisplay} → ${o.takerPaysDisplay} • frees ${ownerReserveIncXah.toFixed(2)} XAH`,
      reclaimableXah: ownerReserveIncXah,
      autoDraftable: true,
      intent: {
        kind: 'OfferCancel',
        account: portfolio.address,
        offerSequence: o.seq,
      },
    });
  }

  // 3. Expired or claimable escrows
  for (const esc of portfolio.escrows ?? []) {
    if (esc.cancelAfterMs && esc.cancelAfterMs <= nowMs && esc.offerSequence) {
      actions.push({
        id: `escrow-cancel-${esc.index}`,
        category: 'expired-escrow',
        label: `Cancel expired Escrow (${esc.amountXrp} XAH)`,
        detail: `Seq #${esc.offerSequence} expired • reclaims ${esc.amountXrp} XAH + ${ownerReserveIncXah.toFixed(2)} XAH reserve`,
        reclaimableXah: ownerReserveIncXah,
        autoDraftable: true,
        intent: {
          kind: 'EscrowCancel',
          account: portfolio.address,
          owner: esc.account,
          offerSequence: esc.offerSequence,
        },
      });
    } else if (esc.finishAfterMs && esc.finishAfterMs <= nowMs && esc.offerSequence) {
      actions.push({
        id: `escrow-finish-${esc.index}`,
        category: 'claimable-escrow',
        label: `Finish ready Escrow (${esc.amountXrp} XAH)`,
        detail: `Seq #${esc.offerSequence} matured • releases ${esc.amountXrp} XAH + ${ownerReserveIncXah.toFixed(2)} XAH reserve`,
        reclaimableXah: ownerReserveIncXah,
        autoDraftable: true,
        intent: {
          kind: 'EscrowFinish',
          account: portfolio.address,
          owner: esc.account,
          offerSequence: esc.offerSequence,
        },
      });
    }
  }

  // 4. Burnable XLS-35 URITokens (optional cleanup)
  const uriTokens = (portfolio as WalletPortfolioSnapshot & {
    uriTokens?: Array<{ id: string; uri: string; burnable?: boolean; issuer?: string }>;
  }).uriTokens ?? [];
  for (const ut of uriTokens) {
    if (ut.burnable) {
      actions.push({
        id: `uritoken-burn-${ut.id}`,
        category: 'burnable-uritoken',
        label: `Burn URIToken ${ut.id.slice(0, 10)}…`,
        detail: `${ut.uri.slice(0, 42)} • tfBurnable enabled • frees ${ownerReserveIncXah.toFixed(2)} XAH`,
        reclaimableXah: ownerReserveIncXah,
        autoDraftable: true,
        intent: {
          kind: 'URITokenBurn',
          account: portfolio.address,
          uriTokenId: ut.id,
        },
      });
    }
  }

  const reclaimableCount = actions.filter((a) => a.category !== 'dust-trustline').length;
  const reclaimableReserveXah = Number((actions.length * ownerReserveIncXah).toFixed(4));
  const totalLockedReserveXah = Number(
    ((portfolio.baseReserveXrp ?? 1) + (portfolio.ownerReserveXrp ?? portfolio.ownerCount * ownerReserveIncXah)).toFixed(4)
  );

  return {
    address: portfolio.address,
    ownerCount: portfolio.ownerCount,
    ownerReserveIncXah,
    totalLockedReserveXah,
    reclaimableReserveXah,
    reclaimableCount,
    dustCount,
    actions,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Multi-Slot Hook Chain Manager (Slots 0–9) & HookGrants Formatter
// ─────────────────────────────────────────────────────────────────────────────

export interface HookGrantSpec {
  hookHash: string;
  authorize?: string;
}

export function normalizeHookSlotIndex(slotIndex?: number): number {
  if (typeof slotIndex !== 'number' || !Number.isFinite(slotIndex)) return 0;
  return Math.max(0, Math.min(9, Math.floor(slotIndex)));
}

/**
 * Pads preceding Hook slots with empty `{ Hook: {} }` placeholders so `SetHook`
 * targets the exact requested slot index (0..9) without modifying earlier slots.
 */
export function buildHookSlotArray(
  hookObj: Record<string, unknown>,
  slotIndex?: number
): Array<{ Hook: Record<string, unknown> }> {
  const slot = normalizeHookSlotIndex(slotIndex);
  const arr: Array<{ Hook: Record<string, unknown> }> = [];
  for (let i = 0; i < slot; i++) {
    arr.push({ Hook: {} });
  }
  arr.push({ Hook: hookObj });
  return arr;
}

/**
 * Validates and formats `HookGrants` entries for Xahau `SetHook`.
 */
export function formatHookGrants(
  grants?: HookGrantSpec[]
): Array<{ HookGrant: { HookHash: string; Authorize?: string } }> {
  if (!grants || grants.length === 0) return [];
  const out: Array<{ HookGrant: { HookHash: string; Authorize?: string } }> = [];
  for (const g of grants) {
    const hash = g.hookHash.trim().replace(/^0x/i, '').toUpperCase();
    if (!hash) continue;
    if (!/^[0-9A-F]{64}$/.test(hash)) {
      throw new Error(`Invalid HookGrant HookHash "${g.hookHash}": must be 64 uppercase hex characters`);
    }
    const auth = g.authorize?.trim();
    if (auth && !/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(auth)) {
      throw new Error(`Invalid HookGrant Authorize address "${auth}": must be a valid classic r-address`);
    }
    out.push({
      HookGrant: {
        HookHash: hash,
        ...(auth ? { Authorize: auth } : {}),
      },
    });
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Evernode (EVR) Host & HookState Inspector
// ─────────────────────────────────────────────────────────────────────────────

export const EVERNODE_EVR_ISSUER = 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8';
export const EVERNODE_REGISTRY_ADDRESS = 'rBvKgF3jSZWdJcwSsmoJspoXLLDVZNpQTw';

export interface EvernodeHostInspection {
  hostAddress: string;
  xahBalance: number;
  evrBalance: number;
  hasEvrTrustline: boolean;
  hookCount: number;
  uriTokenCount: number;
  evernodeLeaseTokens: number;
  domain: string | null;
  status: 'active-host' | 'evr-holder' | 'unregistered';
  decodedStateEntries: Array<{
    keyShort: string;
    decodedType: string;
    valueDisplay: string;
  }>;
}

export function decodeEvernodeHostState(params: {
  hostAddress: string;
  accountInfoResult?: Record<string, unknown>;
  accountLinesResult?: Record<string, unknown>;
  accountObjectsResult?: Record<string, unknown>;
  namespaceEntries?: Array<{ HookStateKey?: string; HookStateData?: string }>;
}): EvernodeHostInspection {
  const acctData = (params.accountInfoResult?.account_data ?? {}) as Record<string, unknown>;
  const xahBalance = Number(acctData.Balance ?? 0) / 1_000_000;

  let domain: string | null = null;
  if (typeof acctData.Domain === 'string' && acctData.Domain.length >= 2) {
    try {
      const hex = acctData.Domain;
      const bytes = new Uint8Array(hex.length / 2);
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      }
      domain = new TextDecoder().decode(bytes);
    } catch {
      domain = null;
    }
  }

  const lines = Array.isArray(params.accountLinesResult?.lines)
    ? (params.accountLinesResult.lines as Array<Record<string, unknown>>)
    : [];
  const evrLine = lines.find(
    (l) =>
      String(l.currency ?? '').toUpperCase() === 'EVR' &&
      String(l.account ?? '') === EVERNODE_EVR_ISSUER
  );
  const evrBalance = evrLine ? Number(evrLine.balance ?? 0) : 0;

  const objects = Array.isArray(params.accountObjectsResult?.account_objects)
    ? (params.accountObjectsResult.account_objects as Array<Record<string, unknown>>)
    : [];

  let hookCount = 0;
  let uriTokenCount = 0;
  let evernodeLeaseTokens = 0;

  for (const obj of objects) {
    const entryType = String(obj.LedgerEntryType ?? '');
    if (entryType === 'Hook') {
      const hooksArr = Array.isArray(obj.Hooks) ? obj.Hooks : [];
      hookCount += hooksArr.length;
    } else if (entryType === 'URIToken') {
      uriTokenCount += 1;
      const uriHex = String(obj.URI ?? '');
      // Evernode registration & lease URITokens carry EVR/evernode markers or are issued by Evernode registry/host
      if (
        String(obj.Issuer ?? '') === EVERNODE_REGISTRY_ADDRESS ||
        uriHex.toUpperCase().includes('657665726E6F6465') || // "evernode"
        uriHex.toUpperCase().includes('455652') // "EVR"
      ) {
        evernodeLeaseTokens += 1;
      }
    }
  }

  const decodedStateEntries = decodeHookStateEntries({
    namespace_entries: (params.namespaceEntries ?? []).slice(0, 24),
  }).map((entry) => ({
    keyShort: entry.keyHex.length > 16 ? `${entry.keyHex.slice(0, 10)}…${entry.keyHex.slice(-6)}` : entry.keyHex,
    decodedType: entry.dataKind,
    valueDisplay: entry.dataDecoded,
  }));

  let status: EvernodeHostInspection['status'] = 'unregistered';
  if (evernodeLeaseTokens > 0 || hookCount > 0 || decodedStateEntries.length > 0) {
    status = 'active-host';
  } else if (evrLine) {
    status = 'evr-holder';
  }

  return {
    hostAddress: params.hostAddress,
    xahBalance: Number.isFinite(xahBalance) ? Number(xahBalance.toFixed(6)) : 0,
    evrBalance: Number.isFinite(evrBalance) ? Number(evrBalance.toFixed(6)) : 0,
    hasEvrTrustline: Boolean(evrLine),
    hookCount,
    uriTokenCount,
    evernodeLeaseTokens,
    domain,
    status,
    decodedStateEntries,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Burn2Mint (`Import` / tt = 97) Proof & Blob Decoder
// ─────────────────────────────────────────────────────────────────────────────

export interface Burn2MintImportReport {
  isImportTx: boolean;
  account: string | null;
  issuer: string | null;
  importVlSequence: number | null;
  blobByteLength: number;
  blobPreviewHex: string;
  hasEmbeddedJson: boolean;
  embeddedKeys: string[];
  mintedXahDrops: string | null;
  mintedXahDisplay: string | null;
  warnings: string[];
}

export function decodeBurn2MintImport(
  input: Record<string, unknown> | string
): Burn2MintImportReport {
  const warnings: string[] = [];
  let blobHex = '';
  let isImportTx = false;
  let account: string | null = null;
  let issuer: string | null = null;
  let importVlSequence: number | null = null;
  let mintedXahDrops: string | null = null;

  if (typeof input === 'string') {
    blobHex = input.trim().replace(/^0x/i, '').toUpperCase();
    isImportTx = blobHex.length >= 4 && /^[0-9A-F]+$/.test(blobHex);
  } else {
    const txType = String(input.TransactionType ?? '');
    isImportTx = txType === 'Import' || Boolean(input.Blob);
    account = typeof input.Account === 'string' ? input.Account : null;
    issuer = typeof input.Issuer === 'string' ? input.Issuer : null;
    importVlSequence =
      typeof input.ImportVLSequence === 'number' ? input.ImportVLSequence : null;
    blobHex = typeof input.Blob === 'string' ? input.Blob.trim().replace(/^0x/i, '').toUpperCase() : '';
    if (typeof input.DeliveredAmount === 'string') {
      mintedXahDrops = input.DeliveredAmount;
    } else if (typeof input.Amount === 'string') {
      mintedXahDrops = input.Amount;
    }
  }

  if (!blobHex) {
    warnings.push('No Blob payload found on this Import transaction.');
  } else if (blobHex.length % 2 !== 0 || !/^[0-9A-F]+$/.test(blobHex)) {
    warnings.push('Blob payload is not valid even-length hexadecimal.');
  }

  const blobByteLength = blobHex && blobHex.length % 2 === 0 ? blobHex.length / 2 : 0;
  let hasEmbeddedJson = false;
  let embeddedKeys: string[] = [];

  if (blobByteLength > 0 && /^[0-9A-F]+$/.test(blobHex)) {
    try {
      const bytes = new Uint8Array(blobByteLength);
      for (let i = 0; i < blobByteLength; i++) {
        bytes[i] = parseInt(blobHex.slice(i * 2, i * 2 + 2), 16);
      }
      const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(bytes).trim();
      if (utf8.startsWith('{') && utf8.endsWith('}')) {
        const parsed = JSON.parse(utf8) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object') {
          hasEmbeddedJson = true;
          embeddedKeys = Object.keys(parsed).slice(0, 12);
          if (!account && typeof parsed.Account === 'string') account = parsed.Account;
          if (!mintedXahDrops && typeof parsed.Fee === 'string') {
            mintedXahDrops = parsed.Fee;
          }
        }
      }
    } catch {
      // Binary Xpop / STObject proof — expected for mainnet Burn2Mint blobs
    }
  }

  const mintedXahDisplay =
    mintedXahDrops && /^\d+$/.test(mintedXahDrops)
      ? `${(Number(mintedXahDrops) / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 6 })} XAH`
      : null;

  return {
    isImportTx,
    account,
    issuer,
    importVlSequence,
    blobByteLength,
    blobPreviewHex: blobHex.length > 48 ? `${blobHex.slice(0, 48)}…` : blobHex,
    hasEmbeddedJson,
    embeddedKeys,
    mintedXahDrops,
    mintedXahDisplay,
    warnings,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Balance Rewards (`ClaimReward`) Income & Cumulative Trend (v0.1.0-beta)
// ─────────────────────────────────────────────────────────────────────────────

export interface ClaimRewardHistoryEntry {
  timestamp: number;
  txHash: string;
  account: string;
  amountXah: number;
}

export interface ClaimRewardHistorySummary {
  claimCount: number;
  totalClaimedXah: number;
  totalClaimedUsd: number;
  entries: ClaimRewardHistoryEntry[];
  cumulativeSeries: Array<{ timestamp: number; cumulativeXah: number }>;
}

export function summarizeClaimRewardHistory(
  journal: Array<{
    txType?: string;
    hash?: string;
    account?: string;
    amountDisplay?: string;
    timestamp?: number;
  }>,
  xahUsdPrice = 0
): ClaimRewardHistorySummary {
  const entries: ClaimRewardHistoryEntry[] = [];
  for (const row of journal ?? []) {
    if (row.txType !== 'ClaimReward') continue;
    const rawAmt = String(row.amountDisplay ?? '0').replace(/[^0-9.]/g, '');
    const parsed = Number(rawAmt);
    const amountXah = Number.isFinite(parsed) ? parsed : 0;
    entries.push({
      timestamp: Number(row.timestamp ?? Date.now()),
      txHash: String(row.hash ?? ''),
      account: String(row.account ?? ''),
      amountXah,
    });
  }

  entries.sort((a, b) => a.timestamp - b.timestamp);

  let running = 0;
  const cumulativeSeries = entries.map((e) => {
    running = Number((running + e.amountXah).toFixed(6));
    return { timestamp: e.timestamp, cumulativeXah: running };
  });

  return {
    claimCount: entries.length,
    totalClaimedXah: running,
    totalClaimedUsd: Number((running * (Number.isFinite(xahUsdPrice) ? xahUsdPrice : 0)).toFixed(2)),
    entries: [...entries].reverse(),
    cumulativeSeries,
  };
}
