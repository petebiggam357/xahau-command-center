import type { OrderbookLevel } from './types';
import { decodeHexAscii } from './xrplCodec';

export const XAHAU_REWARD_DELAY_SEC = 2_592_000; // 30 days in seconds
export const XAHAU_REWARD_RATE_ANNUAL = 0.04; // ~4% APY governance target
const RIPPLE_EPOCH_UNIX_SEC = 946_684_800;

export interface HookOnTxOption {
  txType: string;
  ttCode: number;
  description: string;
}

export const XAHAU_HOOKON_TX_OPTIONS: HookOnTxOption[] = [
  { txType: 'Payment', ttCode: 0, description: 'Incoming/outgoing XAH or IOU payments' },
  { txType: 'Invoke', ttCode: 99, description: 'Direct Layer-1 Hook invocation calls' },
  { txType: 'Remit', ttCode: 95, description: 'Atomic XLS-55 multi-asset pushes' },
  { txType: 'TrustSet', ttCode: 20, description: 'TrustLine creation or modification' },
  { txType: 'OfferCreate', ttCode: 7, description: 'DEX CLOB limit offer placement' },
  { txType: 'OfferCancel', ttCode: 8, description: 'DEX CLOB limit offer cancellation' },
  { txType: 'URITokenMint', ttCode: 45, description: 'XLS-35 URIToken minting' },
  { txType: 'URITokenBuy', ttCode: 47, description: 'XLS-35 URIToken purchase' },
  { txType: 'URITokenBurn', ttCode: 46, description: 'XLS-35 URIToken burn' },
  { txType: 'EscrowCreate', ttCode: 1, description: 'Escrow creation' },
  { txType: 'EscrowFinish', ttCode: 2, description: 'Escrow finish' },
  { txType: 'CheckCreate', ttCode: 16, description: 'Check creation' },
  { txType: 'AccountSet', ttCode: 3, description: 'Account settings mutation' },
  { txType: 'ClaimReward', ttCode: 98, description: 'Balance Rewards claim / opt-in' },
  { txType: 'Cron', ttCode: 93, description: 'Scheduled XLS-75 Cron tick execution' },
  { txType: 'CronSet', ttCode: 92, description: 'Scheduled XLS-75 Cron configuration' },
];

const TT_CODE_BY_NAME = new Map(XAHAU_HOOKON_TX_OPTIONS.map((o) => [o.txType, o.ttCode]));
const NAME_BY_TT_CODE = new Map(XAHAU_HOOKON_TX_OPTIONS.map((o) => [o.ttCode, o.txType]));

const ALL_256_ONES = (1n << 256n) - 1n;
const INVOKE_BIT = 1n << 99n;

/**
 * Computes the canonical Xahau 64-character uppercase hex HookOn bitmask.
 * Per Xahau Hooks specification:
 * - All bits except bit 99 (`ttINVOKE`) are INVERTED: 0 = trigger Hook, 1 = ignore.
 * - Bit 99 (`ttINVOKE`) is NON-INVERTED: 1 = trigger Hook, 0 = ignore.
 */
export function computeHookOnBitmask(txTypes: string[]): string {
  // Start with a mask that triggers NOTHING (all 1s except bit 99 = 0)
  let mask = ALL_256_ONES ^ INVOKE_BIT;

  for (const name of txTypes) {
    const code = TT_CODE_BY_NAME.get(name);
    if (code === undefined) continue;
    if (code === 99) {
      mask |= INVOKE_BIT;
    } else {
      mask &= ~(1n << BigInt(code));
    }
  }

  return mask.toString(16).toUpperCase().padStart(64, '0');
}

/**
 * Decodes a 64-hex Xahau HookOn bitmask back into the list of known triggered tx types.
 */
export function decodeHookOnBitmask(hookOnHex: string): string[] {
  const cleaned = hookOnHex.trim().replace(/^0x/i, '').toUpperCase();
  if (!/^[0-9A-F]{1,64}$/.test(cleaned)) return [];

  const mask = BigInt(`0x${cleaned}`);
  const triggered: string[] = [];

  for (const [code, name] of NAME_BY_TT_CODE.entries()) {
    const bitSet = (mask & (1n << BigInt(code))) !== 0n;
    if (code === 99) {
      if (bitSet) triggered.push(name);
    } else if (!bitSet) {
      triggered.push(name);
    }
  }

  return triggered;
}

export interface DecodedHookExecution {
  hookAccount: string;
  hookHash: string;
  returnCode: string;
  returnString: string;
  instructionCount: string;
  resultCode: number;
  resultLabel: 'ACCEPT' | 'ROLLBACK' | 'OTHER';
  emitCount: number;
  stateChangeCount: number;
}

export interface DecodedEmitDetails {
  emitParentTxnId?: string;
  emitHookHash?: string;
  emitBurden?: string;
  emitNonce?: string;
  emitCallback?: string;
}

export interface HookTraceReport {
  executions: DecodedHookExecution[];
  emitDetails: DecodedEmitDetails | null;
}

/**
 * Extracts and decodes Xahau `meta.HookExecutions` and transaction `EmitDetails`
 * from a validated `tx` RPC payload (supports both `result.meta` and `result.metaData`).
 */
export function decodeHookExecutions(rawTxPayload: unknown): HookTraceReport {
  if (!rawTxPayload || typeof rawTxPayload !== 'object') {
    return { executions: [], emitDetails: null };
  }

  const root = rawTxPayload as Record<string, unknown>;
  const txObj = (root.tx_json ?? root.tx ?? root) as Record<string, unknown>;
  const meta = (root.meta ?? root.metaData ?? txObj.meta) as Record<string, unknown> | undefined;

  const executions: DecodedHookExecution[] = [];
  const rawExecs = Array.isArray(meta?.HookExecutions)
    ? (meta!.HookExecutions as Array<Record<string, unknown>>)
    : [];

  for (const entry of rawExecs) {
    const he = (entry.HookExecution ?? entry) as Record<string, unknown> | undefined;
    if (!he || typeof he !== 'object') continue;

    const resultCode = Number(he.HookResult ?? 0);
    const rawReturnString = typeof he.HookReturnString === 'string' ? he.HookReturnString : '';
    const decodedReturn = rawReturnString
      ? (decodeHexAscii(rawReturnString) ?? '').replace(/\u0000+$/g, '').trim()
      : '';

    let resultLabel: DecodedHookExecution['resultLabel'] = 'OTHER';
    if (resultCode === 3) resultLabel = 'ACCEPT';
    else if (resultCode === 1) resultLabel = 'ROLLBACK';

    executions.push({
      hookAccount: String(he.HookAccount ?? ''),
      hookHash: String(he.HookHash ?? ''),
      returnCode: String(he.HookReturnCode ?? '0'),
      returnString: decodedReturn,
      instructionCount: String(he.HookInstructionCount ?? '0'),
      resultCode,
      resultLabel,
      emitCount: Number(he.HookEmitCount ?? 0) || 0,
      stateChangeCount: Number(he.HookStateChangeCount ?? 0) || 0,
    });
  }

  let emitDetails: DecodedEmitDetails | null = null;
  const rawEmit = (txObj.EmitDetails ?? root.EmitDetails) as Record<string, unknown> | undefined;
  if (rawEmit && typeof rawEmit === 'object') {
    emitDetails = {
      emitParentTxnId: typeof rawEmit.EmitParentTxnID === 'string' ? rawEmit.EmitParentTxnID : undefined,
      emitHookHash: typeof rawEmit.EmitHookHash === 'string' ? rawEmit.EmitHookHash : undefined,
      emitBurden: rawEmit.EmitBurden !== undefined ? String(rawEmit.EmitBurden) : undefined,
      emitNonce: typeof rawEmit.EmitNonce === 'string' ? rawEmit.EmitNonce : undefined,
      emitCallback: typeof rawEmit.EmitCallback === 'string' ? rawEmit.EmitCallback : undefined,
    };
  }

  return { executions, emitDetails };
}

export interface BalanceRewardStatus {
  enrolled: boolean;
  eligibleNow: boolean;
  lastClaimUnixMs: number | null;
  nextClaimUnixMs: number | null;
  remainingSec: number;
  elapsedSec: number;
  progressPct: number;
  estimatedClaimableXah: number;
  countdownLabel: string;
}

export function formatDurationCompact(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  if (sec === 0) return '0m';
  const days = Math.floor(sec / 86_400);
  const hours = Math.floor((sec % 86_400) / 3_600);
  const mins = Math.floor((sec % 3_600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

/**
 * Computes exact Xahau Balance Rewards eligibility, 30-day cycle progress,
 * and estimated accrued claimable XAH from AccountRoot reward fields.
 */
export function computeBalanceRewardStatus(params: {
  balanceXah: number;
  rewardLgrFirst?: number;
  rewardTime?: number;
  rewardAccumulator?: string;
  currentLedgerIndex?: number;
  nowUnixMs?: number;
}): BalanceRewardStatus {
  const nowUnixMs = params.nowUnixMs ?? Date.now();
  const balanceXah = Math.max(0, Number(params.balanceXah) || 0);

  if (!params.rewardLgrFirst || params.rewardLgrFirst <= 0) {
    return {
      enrolled: false,
      eligibleNow: false,
      lastClaimUnixMs: null,
      nextClaimUnixMs: null,
      remainingSec: 0,
      elapsedSec: 0,
      progressPct: 0,
      estimatedClaimableXah: 0,
      countdownLabel: 'Not enrolled',
    };
  }

  const lastClaimUnixMs =
    typeof params.rewardTime === 'number' && params.rewardTime > 0
      ? (params.rewardTime + RIPPLE_EPOCH_UNIX_SEC) * 1000
      : null;

  const nextClaimUnixMs =
    lastClaimUnixMs !== null ? lastClaimUnixMs + XAHAU_REWARD_DELAY_SEC * 1000 : null;

  const elapsedSec =
    lastClaimUnixMs !== null ? Math.max(0, Math.floor((nowUnixMs - lastClaimUnixMs) / 1000)) : 0;

  const remainingSec =
    nextClaimUnixMs !== null ? Math.max(0, Math.floor((nextClaimUnixMs - nowUnixMs) / 1000)) : 0;

  const eligibleNow = nextClaimUnixMs !== null && nowUnixMs >= nextClaimUnixMs;

  const progressPct =
    lastClaimUnixMs !== null
      ? Math.min(100, Math.max(0, Number(((elapsedSec / XAHAU_REWARD_DELAY_SEC) * 100).toFixed(1))))
      : 0;

  // Estimate average XAH balance from RewardAccumulator if ledger span > 0
  let effectiveAvgXah = balanceXah;
  const ledgerSpan =
    params.currentLedgerIndex && params.currentLedgerIndex > params.rewardLgrFirst
      ? params.currentLedgerIndex - params.rewardLgrFirst
      : 0;

  if (ledgerSpan > 0 && params.rewardAccumulator) {
    try {
      const accVal = Number(BigInt(params.rewardAccumulator));
      if (Number.isFinite(accVal) && accVal > 0) {
        const avgDrops = accVal / ledgerSpan;
        const avgXah = avgDrops / 1_000_000;
        if (avgXah > 0 && Number.isFinite(avgXah)) {
          effectiveAvgXah = avgXah;
        }
      }
    } catch {
      // keep balanceXah fallback
    }
  }

  // Cap accrual window at 12 months for realistic projection
  const cappedElapsedSec = Math.min(elapsedSec, 31_536_000);
  const estimatedClaimableXah = Number(
    (effectiveAvgXah * XAHAU_REWARD_RATE_ANNUAL * (cappedElapsedSec / 31_536_000)).toFixed(4)
  );

  const countdownLabel = eligibleNow
    ? 'Claim Ready NOW'
    : nextClaimUnixMs !== null
      ? `${formatDurationCompact(remainingSec)} left`
      : 'Enrolled';

  return {
    enrolled: true,
    eligibleNow,
    lastClaimUnixMs,
    nextClaimUnixMs,
    remainingSec,
    elapsedSec,
    progressPct,
    estimatedClaimableXah,
    countdownLabel,
  };
}

export interface GovernanceSummary {
  networkId: number | null;
  buildVersion: string | null;
  validationQuorum: number | null;
  ledgerSeq: number | null;
  baseFeeXah: number | null;
  reserveBaseXah: number | null;
  reserveIncXah: number | null;
  importVlKey: string | null;
  activeValidators: Array<{ account: string; publicKey: string }>;
}

export function parseGovernanceSummary(govReport: Record<string, unknown> | null): GovernanceSummary | null {
  if (!govReport) return null;

  const unlOuter = govReport.unl_report as Record<string, unknown> | undefined;
  const reportObj = (unlOuter?.report ?? unlOuter ?? {}) as Record<string, unknown>;
  const rawActive = Array.isArray(reportObj.ActiveValidators)
    ? (reportObj.ActiveValidators as Array<Record<string, unknown>>)
    : [];

  const activeValidators: Array<{ account: string; publicKey: string }> = [];
  for (const row of rawActive) {
    const inner = (row.ActiveValidator ?? row) as Record<string, unknown> | undefined;
    if (!inner) continue;
    const account = String(inner.Account ?? '');
    const publicKey = String(inner.PublicKey ?? '');
    if (account || publicKey) {
      activeValidators.push({ account, publicKey });
    }
  }

  const valLedger = (govReport.validated_ledger ?? {}) as Record<string, unknown>;

  return {
    networkId: typeof govReport.network_id === 'number' ? govReport.network_id : null,
    buildVersion: typeof govReport.build_version === 'string' ? govReport.build_version : null,
    validationQuorum:
      typeof govReport.validation_quorum === 'number' ? govReport.validation_quorum : null,
    ledgerSeq: typeof valLedger.seq === 'number' ? valLedger.seq : null,
    baseFeeXah: typeof valLedger.base_fee_xrp === 'number' ? valLedger.base_fee_xrp : null,
    reserveBaseXah:
      typeof valLedger.reserve_base_xrp === 'number' ? valLedger.reserve_base_xrp : null,
    reserveIncXah:
      typeof valLedger.reserve_inc_xrp === 'number' ? valLedger.reserve_inc_xrp : null,
    importVlKey: typeof reportObj.ImportVLKey === 'string' ? reportObj.ImportVLKey : null,
    activeValidators,
  };
}

export interface OrderbookMidPrice {
  bestBidXah: number | null;
  bestAskXah: number | null;
  midPriceXah: number | null;
  spreadPct: number | null;
}

export function computeOrderbookMidPrice(
  bids: OrderbookLevel[],
  asks: OrderbookLevel[]
): OrderbookMidPrice {
  const bestBidXah = bids.length > 0 && Number.isFinite(bids[0].price) && bids[0].price > 0 ? bids[0].price : null;
  const bestAskXah = asks.length > 0 && Number.isFinite(asks[0].price) && asks[0].price > 0 ? asks[0].price : null;

  if (bestBidXah !== null && bestAskXah !== null) {
    const mid = (bestBidXah + bestAskXah) / 2;
    const spreadPct = mid > 0 ? Number((((bestAskXah - bestBidXah) / mid) * 100).toFixed(2)) : null;
    return { bestBidXah, bestAskXah, midPriceXah: mid, spreadPct };
  }

  return {
    bestBidXah,
    bestAskXah,
    midPriceXah: bestBidXah ?? bestAskXah,
    spreadPct: null,
  };
}
