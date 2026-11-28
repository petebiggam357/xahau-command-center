import { sha256 } from '@noble/hashes/sha256';
import type { LiveTransaction, OrderbookLevel } from './types';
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
  { txType: 'SetRemarks', ttCode: 94, description: 'XLS-56 on-ledger object metadata remarks' },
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

// ============================================================================
// v0.0.3-alpha: Xahau XFL 64-Bit Float Codec, AccountID <-> r-Address,
// Smart HookState Decoder, XLS-56 Remarks, Hook Heartbeat & Reference Recipes
// ============================================================================

const XAHAU_B58_ALPHABET = 'rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz';
const XAHAU_B58_MAP = new Map(
  Array.from(XAHAU_B58_ALPHABET).map((ch, idx) => [ch, BigInt(idx)])
);

function bytesToHexUpper(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out.toUpperCase();
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().replace(/^0x/i, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base58EncodeXahau(bytes: Uint8Array): string {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  let num = 0n;
  for (let i = 0; i < bytes.length; i++) {
    num = (num << 8n) | BigInt(bytes[i]);
  }
  let encoded = '';
  while (num > 0n) {
    const rem = Number(num % 58n);
    num /= 58n;
    encoded = XAHAU_B58_ALPHABET[rem] + encoded;
  }
  return XAHAU_B58_ALPHABET[0].repeat(zeros) + encoded;
}

function base58DecodeXahau(str: string): Uint8Array | null {
  if (!str) return null;
  let zeros = 0;
  while (zeros < str.length && str[zeros] === XAHAU_B58_ALPHABET[0]) zeros++;
  let num = 0n;
  for (let i = 0; i < str.length; i++) {
    const val = XAHAU_B58_MAP.get(str[i]);
    if (val === undefined) return null;
    num = num * 58n + val;
  }
  const bytes: number[] = [];
  while (num > 0n) {
    bytes.push(Number(num & 0xffn));
    num >>= 8n;
  }
  bytes.reverse();
  const out = new Uint8Array(zeros + bytes.length);
  out.set(bytes, zeros);
  return out;
}

/**
 * Converts a 40-hex (20-byte) Xahau AccountID into its canonical classic r-address.
 */
export function accountIdHexToClassicAddress(accountIdHex: string): string | null {
  const clean = accountIdHex.trim().replace(/^0x/i, '').toUpperCase();
  if (!/^[0-9A-F]{40}$/.test(clean)) return null;
  const payload = new Uint8Array(21);
  payload[0] = 0x00; // XRPL/Xahau classic account prefix
  payload.set(hexToBytes(clean), 1);
  const checksum = sha256(sha256(payload)).slice(0, 4);
  const full = new Uint8Array(25);
  full.set(payload, 0);
  full.set(checksum, 21);
  return base58EncodeXahau(full);
}

/**
 * Converts a classic Xahau r-address into its 40-character uppercase hex (20-byte) AccountID.
 */
export function classicAddressToAccountIdHex(address: string): string | null {
  const trimmed = address.trim();
  if (!/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(trimmed)) return null;
  const decoded = base58DecodeXahau(trimmed);
  if (!decoded || decoded.length !== 25 || decoded[0] !== 0x00) return null;
  const payload = decoded.slice(0, 21);
  const expected = sha256(sha256(payload)).slice(0, 4);
  for (let i = 0; i < 4; i++) {
    if (decoded[21 + i] !== expected[i]) return null;
  }
  return bytesToHexUpper(decoded.slice(1, 21));
}

export interface XflEncodeResult {
  ok: boolean;
  xflInt64?: string;
  hexBE?: string;
  hexLE?: string;
  normalized?: string;
  error?: string;
}

export interface XflDecodeResult {
  ok: boolean;
  value?: string;
  sign?: '+' | '-';
  exponent?: number;
  mantissa?: string;
  error?: string;
}

const XFL_MIN_MANTISSA = 1_000_000_000_000_000n; // 10^15
const XFL_MAX_MANTISSA = 9_999_999_999_999_999n; // 10^16 - 1
const XFL_MIN_EXP = -96;
const XFL_MAX_EXP = 80;

/**
 * Encodes a decimal number string into Xahau's canonical 64-bit XFL floating-point format
 * used across Layer-1 Hooks (`float_set` / `HookState`).
 */
export function encodeXflFloat(input: string | number): XflEncodeResult {
  const raw = String(input).trim();
  if (!raw || !/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(raw)) {
    return { ok: false, error: 'Enter a valid decimal number (e.g. 12.5, 0.0001, -42).' };
  }

  const num = Number(raw);
  if (!Number.isFinite(num)) {
    return { ok: false, error: 'Number must be finite.' };
  }
  if (num === 0) {
    return {
      ok: true,
      xflInt64: '0',
      hexBE: '0000000000000000',
      hexLE: '0000000000000000',
      normalized: '0',
    };
  }

  const isNeg = raw.startsWith('-');
  const unsigned = raw.replace(/^[+-]/, '');
  const [coeffPart, expPart] = unsigned.toLowerCase().split('e');
  let exp = expPart ? parseInt(expPart, 10) : 0;
  const dotIdx = coeffPart.indexOf('.');
  let digits = coeffPart.replace('.', '');
  if (dotIdx !== -1) {
    exp -= coeffPart.length - dotIdx - 1;
  }
  digits = digits.replace(/^0+/, '');
  if (!digits) {
    return {
      ok: true,
      xflInt64: '0',
      hexBE: '0000000000000000',
      hexLE: '0000000000000000',
      normalized: '0',
    };
  }

  // Trim or pad to 16 significant digits so mantissa fits [10^15, 10^16 - 1]
  if (digits.length > 16) {
    exp += digits.length - 16;
    digits = digits.slice(0, 16);
  }
  let mantissa = BigInt(digits);
  while (mantissa < XFL_MIN_MANTISSA) {
    mantissa *= 10n;
    exp -= 1;
  }
  while (mantissa > XFL_MAX_MANTISSA) {
    mantissa /= 10n;
    exp += 1;
  }

  if (exp < XFL_MIN_EXP || exp > XFL_MAX_EXP) {
    return { ok: false, error: `Exponent ${exp} is outside Xahau XFL range [${XFL_MIN_EXP}, ${XFL_MAX_EXP}].` };
  }

  const signBit = isNeg ? 0n : 1n;
  const biasedExp = BigInt(exp + 97);
  const xfl = (signBit << 62n) | (biasedExp << 54n) | mantissa;
  const hexBE = xfl.toString(16).toUpperCase().padStart(16, '0');
  const hexLE = hexBE.match(/.{2}/g)!.reverse().join('');

  return {
    ok: true,
    xflInt64: xfl.toString(10),
    hexBE,
    hexLE,
    normalized: `${isNeg ? '-' : ''}${mantissa.toString()}e${exp}`,
  };
}

/**
 * Decodes a Xahau XFL value from 16-hex (BE or LE) or signed 64-bit decimal string.
 */
export function decodeXflFloat(input: string, littleEndianHex = false): XflDecodeResult {
  const cleaned = input.trim();
  if (!cleaned) return { ok: false, error: 'Empty XFL input' };

  let xfl: bigint;
  try {
    if (/^(0x)?[0-9a-fA-F]{16}$/.test(cleaned)) {
      const pureHex = cleaned.replace(/^0x/i, '').toUpperCase();
      const ordered = littleEndianHex ? pureHex.match(/.{2}/g)!.reverse().join('') : pureHex;
      xfl = BigInt(`0x${ordered}`);
    } else if (/^\d+$/.test(cleaned)) {
      xfl = BigInt(cleaned);
    } else {
      return { ok: false, error: 'Provide a 16-character hex XFL or unsigned 64-bit integer.' };
    }
  } catch {
    return { ok: false, error: 'Unable to parse XFL integer.' };
  }

  if (xfl === 0n) {
    return { ok: true, value: '0', sign: '+', exponent: 0, mantissa: '0' };
  }
  if (xfl < 0n || xfl >= 1n << 63n) {
    return { ok: false, error: 'Invalid XFL (negative or exceeds 63-bit XFL space).' };
  }

  const isPositive = ((xfl >> 62n) & 1n) === 1n;
  const biasedExp = Number((xfl >> 54n) & 0xffn);
  const exp = biasedExp - 97;
  const mantissa = xfl & ((1n << 54n) - 1n);

  if (exp < XFL_MIN_EXP || exp > XFL_MAX_EXP || mantissa < XFL_MIN_MANTISSA || mantissa > XFL_MAX_MANTISSA) {
    return { ok: false, error: 'Value does not match canonical Xahau XFL encoding.' };
  }

  const mStr = mantissa.toString(10);
  const decimalVal = formatMantissaExp(isPositive ? '' : '-', mStr, exp);
  return {
    ok: true,
    value: decimalVal,
    sign: isPositive ? '+' : '-',
    exponent: exp,
    mantissa: mStr,
  };
}

function formatMantissaExp(signPrefix: string, mantissaStr: string, exp: number): string {
  // Trim trailing zeros from mantissa while adjusting exponent
  let digits = mantissaStr;
  let e = exp;
  while (digits.length > 1 && digits.endsWith('0')) {
    digits = digits.slice(0, -1);
    e += 1;
  }
  if (e >= 0 && e <= 12) {
    return `${signPrefix}${digits}${'0'.repeat(e)}`;
  }
  const pointPos = digits.length + e;
  if (pointPos > 0 && pointPos < digits.length) {
    return `${signPrefix}${digits.slice(0, pointPos)}.${digits.slice(pointPos)}`;
  }
  if (pointPos <= 0 && pointPos >= -8) {
    return `${signPrefix}0.${'0'.repeat(-pointPos)}${digits}`;
  }
  return `${signPrefix}${digits[0]}${digits.length > 1 ? '.' + digits.slice(1) : ''}e${e + digits.length - 1}`;
}

export interface DecodedHookStateEntry {
  keyHex: string;
  keyDecoded: string;
  keyKind: 'utf8' | 'address' | 'uint64' | 'hex';
  dataHex: string;
  dataDecoded: string;
  dataKind: 'utf8' | 'address' | 'xfl' | 'uint64' | 'hex';
  altInterpretations: string[];
}

function isPrintableAscii(s: string): boolean {
  if (!s) return false;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 || c > 0x7e) return false;
  }
  return true;
}

function decodeHexSmart(hexRaw: string): {
  primary: string;
  kind: 'utf8' | 'address' | 'xfl' | 'uint64' | 'hex';
  alts: string[];
} {
  const hex = hexRaw.trim().replace(/^0x/i, '').toUpperCase();
  const alts: string[] = [];
  if (!hex || !/^[0-9A-F]+$/.test(hex) || hex.length % 2 !== 0) {
    return { primary: hexRaw, kind: 'hex', alts };
  }

  // 1) Check 20-byte AccountID (or 32-byte HookStateKey padded with 12 leading zero bytes)
  if (hex.length === 40) {
    const addr = accountIdHexToClassicAddress(hex);
    if (addr) {
      return { primary: addr, kind: 'address', alts: [`AccountID: ${hex}`] };
    }
  }
  if (hex.length === 64 && hex.startsWith('000000000000000000000000')) {
    const tail40 = hex.slice(24);
    if (!/^0+$/.test(tail40)) {
      const addr = accountIdHexToClassicAddress(tail40);
      if (addr) {
        alts.push(`Padded r-address: ${addr}`);
      }
    }
  }

  // 2) Check 8-byte XFL float or uint64
  if (hex.length === 16) {
    const xflBe = decodeXflFloat(hex, false);
    const xflLe = decodeXflFloat(hex, true);
    const u64Be = BigInt(`0x${hex}`).toString(10);
    const u64Le = BigInt(`0x${hex.match(/.{2}/g)!.reverse().join('')}`).toString(10);

    if (xflLe.ok && xflLe.value && xflLe.value !== '0') {
      alts.push(`uint64 LE: ${u64Le}`, `uint64 BE: ${u64Be}`);
      return { primary: `${xflLe.value} (XFL LE)`, kind: 'xfl', alts };
    }
    if (xflBe.ok && xflBe.value && xflBe.value !== '0') {
      alts.push(`uint64 BE: ${u64Be}`, `uint64 LE: ${u64Le}`);
      return { primary: `${xflBe.value} (XFL BE)`, kind: 'xfl', alts };
    }

    const ascii8 = (decodeHexAscii(hex) ?? '').replace(/\u0000+$/g, '');
    if (ascii8.length >= 2 && isPrintableAscii(ascii8)) {
      alts.push(`uint64 BE: ${u64Be}`, `uint64 LE: ${u64Le}`);
      return { primary: ascii8, kind: 'utf8', alts };
    }
    alts.push(`uint64 LE: ${u64Le}`);
    return { primary: u64Be, kind: 'uint64', alts };
  }

  // 3) Check printable UTF-8 (strip leading/trailing null padding common in 32-byte keys)
  const strippedHex = hex.replace(/^(00)+|(00)+$/g, '');
  if (strippedHex.length >= 2 && strippedHex.length % 2 === 0) {
    const txt = decodeHexAscii(strippedHex) ?? '';
    if (txt.length >= 2 && isPrintableAscii(txt)) {
      return { primary: txt, kind: 'utf8', alts };
    }
  }

  return { primary: hex, kind: 'hex', alts };
}

/**
 * Decodes Xahau `account_namespace` RPC entries into human-readable HookState rows
 * (UTF-8 strings, classic r-addresses, XFL 64-bit floats, and uint64 counters).
 */
export function decodeHookStateEntries(rpcResult: unknown): DecodedHookStateEntry[] {
  if (!rpcResult || typeof rpcResult !== 'object') return [];
  const root = rpcResult as Record<string, unknown>;
  const rawList = Array.isArray(root.namespace_entries)
    ? (root.namespace_entries as Array<Record<string, unknown>>)
    : Array.isArray((root.result as Record<string, unknown> | undefined)?.namespace_entries)
      ? ((root.result as Record<string, unknown>).namespace_entries as Array<Record<string, unknown>>)
      : [];

  return rawList
    .filter((entry) => typeof entry.HookStateKey === 'string')
    .map((entry) => {
      const keyHex = String(entry.HookStateKey ?? '');
      const dataHex = String(entry.HookStateData ?? '');
      const k = decodeHexSmart(keyHex);
      const d = decodeHexSmart(dataHex);
      return {
        keyHex,
        keyDecoded: k.primary,
        keyKind: k.kind === 'xfl' ? 'hex' : k.kind,
        dataHex,
        dataDecoded: d.primary,
        dataKind: d.kind,
        altInterpretations: [...k.alts, ...d.alts],
      };
    });
}

export interface DecodedRemark {
  name: string;
  value: string;
  immutable: boolean;
  nameHex: string;
  valueHex: string;
}

/**
 * Extracts and decodes XLS-56 `Remarks` metadata from any inspected Xahau ledger object or account.
 */
export function decodeObjectRemarks(rawPayload: unknown): DecodedRemark[] {
  if (!rawPayload || typeof rawPayload !== 'object') return [];
  const root = rawPayload as Record<string, unknown>;
  const candidates = [
    root.Remarks,
    (root.account_data as Record<string, unknown> | undefined)?.Remarks,
    (root.node as Record<string, unknown> | undefined)?.Remarks,
    (root.tx_json as Record<string, unknown> | undefined)?.Remarks,
    (root.result as Record<string, unknown> | undefined)?.Remarks,
  ];
  const rawRemarks = candidates.find((c) => Array.isArray(c)) as
    | Array<Record<string, unknown>>
    | undefined;
  if (!rawRemarks) return [];

  const out: DecodedRemark[] = [];
  for (const item of rawRemarks) {
    const r = (item.Remark ?? item) as Record<string, unknown> | undefined;
    if (!r || typeof r !== 'object') continue;
    const nameHex = String(r.RemarkName ?? '');
    const valueHex = String(r.RemarkValue ?? '');
    const flags = Number(r.Flags ?? 0);
    const name = (decodeHexAscii(nameHex) ?? nameHex).replace(/\u0000+$/g, '').trim();
    const value = (decodeHexAscii(valueHex) ?? valueHex).replace(/\u0000+$/g, '').trim();
    if (name || nameHex) {
      out.push({
        name: name || nameHex,
        value,
        immutable: (flags & 1) === 1,
        nameHex,
        valueHex,
      });
    }
  }
  return out;
}

export interface HookHeartbeatStats {
  totalHookExecutions: number;
  acceptCount: number;
  rollbackCount: number;
  emittedTxCount: number;
  hookConfigCount: number;
  cronTxCount: number;
  recentHookTxHashes: Array<{ hash: string; txType: string; label: string; isRollback: boolean }>;
}

/**
 * Aggregates live Layer-1 Hook execution telemetry (`ACCEPT` / `ROLLBACK` / `Emitted` / `Cron`)
 * across the active Xahau transaction stream buffer.
 */
export function computeHookHeartbeat(transactions: LiveTransaction[]): HookHeartbeatStats {
  let totalHookExecutions = 0;
  let acceptCount = 0;
  let rollbackCount = 0;
  let emittedTxCount = 0;
  let hookConfigCount = 0;
  let cronTxCount = 0;
  const recentHookTxHashes: HookHeartbeatStats['recentHookTxHashes'] = [];

  for (const tx of transactions) {
    if (tx.txType === 'SetHook' || tx.txType === 'Invoke') hookConfigCount++;
    if (tx.txType === 'Cron' || tx.txType === 'CronSet') cronTxCount++;

    const trace = tx.raw ? decodeHookExecutions(tx.raw) : { executions: [], emitDetails: null };
    if (trace.emitDetails) emittedTxCount++;

    let txHadRollback = false;
    for (const ex of trace.executions) {
      totalHookExecutions++;
      if (ex.resultLabel === 'ACCEPT') acceptCount++;
      else if (ex.resultLabel === 'ROLLBACK') {
        rollbackCount++;
        txHadRollback = true;
      }
    }

    if (
      (trace.executions.length > 0 || trace.emitDetails || tx.txType === 'SetHook' || tx.txType === 'Invoke' || tx.txType === 'Cron') &&
      recentHookTxHashes.length < 6
    ) {
      recentHookTxHashes.push({
        hash: tx.hash,
        txType: tx.txType,
        label: trace.emitDetails
          ? 'EMITTED'
          : txHadRollback
            ? 'ROLLBACK'
            : trace.executions.length > 0
              ? `ACCEPT ×${trace.executions.length}`
              : tx.txType,
        isRollback: txHadRollback,
      });
    }
  }

  return {
    totalHookExecutions,
    acceptCount,
    rollbackCount,
    emittedTxCount,
    hookConfigCount,
    cronTxCount,
    recentHookTxHashes,
  };
}

export interface XahauHookRecipe {
  id: string;
  name: string;
  badge: string;
  description: string;
  recommendedHookOn: string[];
  defaultNamespaceSeed: string;
  parameters: Array<{ name: string; value: string; hint: string }>;
}

/**
 * Curated Layer-1 Hook configuration recipes for Xahau SetHook (Reference HookHash or .wasm deploy).
 */
export const XAHAU_HOOK_RECIPES: XahauHookRecipe[] = [
  {
    id: 'carbon-autosplit',
    name: 'Incoming Payment Auto-Split (Tip / Treasury)',
    badge: 'Auto-Split',
    description:
      'Automatically emits a percentage of every incoming XAH payment to a designated treasury, savings, or donation account.',
    recommendedHookOn: ['Payment'],
    defaultNamespaceSeed: '11'.repeat(32),
    parameters: [
      { name: 'DEST', value: 'rNTfyfJaYFbcqSwTKxNwTC322zFziC5LiE', hint: 'Destination r-address (or 20-byte AccountID hex)' },
      { name: 'PCT', value: '5', hint: 'Percentage to auto-forward (e.g. 5%)' },
    ],
  },
  {
    id: 'payment-firewall',
    name: 'Account Payment Firewall (Allowlist)',
    badge: 'Security',
    description:
      'Inspects outgoing payments and calls rollback() unless the destination is on your approved HookState allowlist.',
    recommendedHookOn: ['Payment', 'Remit'],
    defaultNamespaceSeed: '22'.repeat(32),
    parameters: [
      { name: 'ADMIN', value: '', hint: 'Admin account allowed to update whitelist via Invoke' },
      { name: 'MAX_XAH', value: '1000', hint: 'Max single transfer threshold before rollback' },
    ],
  },
  {
    id: 'cron-auto-task',
    name: 'Scheduled Cron Hook Runner (XLS-75)',
    badge: 'Cron + Hook',
    description:
      'Wakes up automatically on every scheduled XLS-75 Cron pseudo-transaction to run recurring payouts or treasury maintenance.',
    recommendedHookOn: ['Cron', 'Invoke'],
    defaultNamespaceSeed: '33'.repeat(32),
    parameters: [
      { name: 'MODE', value: 'recurring', hint: 'Execution mode parameter read on Cron tick' },
    ],
  },
  {
    id: 'uritoken-royalty',
    name: 'URIToken Sale & Mint Guard (XLS-35)',
    badge: 'NFT Guard',
    description:
      'Monitors XLS-35 URITokenMint and URITokenBuy events to enforce minimum floor prices or creator split rules at Layer 1.',
    recommendedHookOn: ['URITokenMint', 'URITokenBuy'],
    defaultNamespaceSeed: '44'.repeat(32),
    parameters: [
      { name: 'MIN_XAH', value: '25', hint: 'Minimum floor price in XAH' },
    ],
  },
];

