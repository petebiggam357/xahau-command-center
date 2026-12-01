import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BellRing,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  ExternalLink,
  FileCode2,
  Hash,
  Landmark,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
  Upload,
} from 'lucide-react';
import { getXrplBridge } from '../services/xrplBridge';
import {
  computeBalanceRewardStatus,
  computeHookOnBitmask,
  decodeHookStateEntries,
  parseGovernanceSummary,
  XAHAU_HOOK_RECIPES,
  XAHAU_HOOKON_TX_OPTIONS,
  type BalanceRewardStatus,
  type DecodedHookStateEntry,
} from '../shared/xahauUtils';
import {
  decodeEvernodeHostState,
  EVERNODE_REGISTRY_ADDRESS,
  type EvernodeHostInspection,
} from '../shared/v004Utils';
import { dropsToXrpNumber, shortenAddress } from '../shared/xrplCodec';
import { useCommandStore } from '../store/useCommandStore';

type StudioTab = 'rewards' | 'hooks' | 'cron' | 'evernode' | 'governance';

const REWARD_RATE_APY = 0.04; // Xahau target ~4% APY native Balance Rewards

interface MultiWalletRewardRow {
  walletId: string;
  label: string;
  address: string;
  kind: 'custodial' | 'watch-only' | 'hardware-ledger';
  balanceXah: number;
  status: BalanceRewardStatus;
  error?: string;
}

export const VaultLendingDeck: React.FC = () => {
  const vaultStatus = useCommandStore((s) => s.vaultStatus);
  const selectedWalletId = useCommandStore((s) => s.selectedWalletId);
  const walletPortfolio = useCommandStore((s) => s.walletPortfolio);
  const ledgers = useCommandStore((s) => s.ledgers);
  const openTxConfirmModal = useCommandStore((s) => s.openTxConfirmModal);
  const setActiveTab = useCommandStore((s) => s.setActiveTab);
  const inspectQuery = useCommandStore((s) => s.inspectQuery);
  const streamStatus = useCommandStore((s) => s.streamStatus);
  const connectNetwork = useCommandStore((s) => s.connectNetwork);
  const [playgroundNote, setPlaygroundNote] = useState<string | null>(null);
  const [faucetBusy, setFaucetBusy] = useState(false);

  const activeAccount =
    vaultStatus.accounts.find((a) => a.id === selectedWalletId) ?? vaultStatus.accounts[0] ?? null;

  const latestLedgerIndex = ledgers[0]?.ledgerIndex;

  const [subTab, setSubTab] = useState<StudioTab>('rewards');
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Live Balance Rewards Countdown & Claimable Calculator (Active Account)
  const rewardStatus = useMemo(
    () =>
      computeBalanceRewardStatus({
        balanceXah: walletPortfolio?.totalXrp ?? 0,
        rewardLgrFirst: walletPortfolio?.rewardLgrFirst,
        rewardTime: walletPortfolio?.rewardTime,
        rewardAccumulator: walletPortfolio?.rewardAccumulator,
        currentLedgerIndex: latestLedgerIndex,
        nowUnixMs: nowTick,
      }),
    [walletPortfolio, latestLedgerIndex, nowTick]
  );

  // Multi-Wallet "Claim All Rewards" Sweeper Matrix State
  const [matrixRows, setMatrixRows] = useState<MultiWalletRewardRow[]>([]);
  const [matrixScanning, setMatrixScanning] = useState(false);
  const [matrixNotifyOs, setMatrixNotifyOs] = useState(true);

  const handleScanAllWalletRewards = async () => {
    if (vaultStatus.accounts.length === 0) return;
    setMatrixScanning(true);
    const bridge = getXrplBridge();
    const now = Date.now();
    try {
      const results = await Promise.all(
        vaultStatus.accounts.map(async (acct): Promise<MultiWalletRewardRow> => {
          try {
            const res = await bridge.rpcRequest('account_info', {
              account: acct.address,
              ledger_index: 'validated',
            });
            const data = ((res.result as Record<string, unknown> | undefined)?.account_data ??
              null) as Record<string, unknown> | null;
            if (!data) {
              return {
                walletId: acct.id,
                label: acct.label,
                address: acct.address,
                kind: acct.kind,
                balanceXah: 0,
                status: computeBalanceRewardStatus({ balanceXah: 0, nowUnixMs: now }),
                error: 'Unfunded',
              };
            }
            const balXah = dropsToXrpNumber(String(data.Balance ?? '0'));
            const st = computeBalanceRewardStatus({
              balanceXah: balXah,
              rewardLgrFirst: typeof data.RewardLgrFirst === 'number' ? data.RewardLgrFirst : undefined,
              rewardTime: typeof data.RewardTime === 'number' ? data.RewardTime : undefined,
              rewardAccumulator:
                typeof data.RewardAccumulator === 'string' ? data.RewardAccumulator : undefined,
              currentLedgerIndex: latestLedgerIndex,
              nowUnixMs: now,
            });
            return {
              walletId: acct.id,
              label: acct.label,
              address: acct.address,
              kind: acct.kind,
              balanceXah: balXah,
              status: st,
            };
          } catch (err) {
            return {
              walletId: acct.id,
              label: acct.label,
              address: acct.address,
              kind: acct.kind,
              balanceXah: 0,
              status: computeBalanceRewardStatus({ balanceXah: 0, nowUnixMs: now }),
              error: err instanceof Error ? err.message : 'RPC error',
            };
          }
        })
      );
      setMatrixRows(results);

      const readyRows = results.filter((r) => r.status.eligibleNow);
      if (matrixNotifyOs && readyRows.length > 0) {
        const totalClaimable = readyRows.reduce((acc, r) => acc + r.status.estimatedClaimableXah, 0);
        void bridge.notifyDesktop({
          title: `Xahau Rewards Ready (${readyRows.length} Wallet${readyRows.length > 1 ? 's' : ''})`,
          body: `Est. +${totalClaimable.toFixed(2)} XAH ready to claim via ClaimReward.`,
        });
      }
    } finally {
      setMatrixScanning(false);
    }
  };

  const matrixTotals = useMemo(() => {
    const eligibleCount = matrixRows.filter((r) => r.status.eligibleNow).length;
    const enrolledCount = matrixRows.filter((r) => r.status.enrolled).length;
    const totalClaimableXah = matrixRows.reduce((s, r) => s + r.status.estimatedClaimableXah, 0);
    return { eligibleCount, enrolledCount, totalClaimableXah };
  }, [matrixRows]);

  // Balance Rewards Simulator State
  const [simBalanceXah, setSimBalanceXah] = useState('25000');
  const [simMonths, setSimMonths] = useState('12');
  const [simCompound, setSimCompound] = useState(true);

  // SetHook Deploy / Reference-Install / Delete Builder State (v0.0.4-alpha: Slots 0-9 & HookGrants)
  const [setHookMode, setSetHookMode] = useState<'reference' | 'install'>('reference');
  const [hookSlotIndex, setHookSlotIndex] = useState<number>(0);
  const [hookGrants, setHookGrants] = useState<Array<{ hookHash: string; authorize: string }>>([]);
  const [refHookHash, setRefHookHash] = useState('');

  // Evernode (EVR) Host & HookState Inspector State (v0.0.4-alpha)
  const [evrHostAddr, setEvrHostAddr] = useState(EVERNODE_REGISTRY_ADDRESS);
  const [evrHostNs, setEvrHostNs] = useState('');
  const [evrHostLoading, setEvrHostLoading] = useState(false);
  const [evrHostReport, setEvrHostReport] = useState<EvernodeHostInspection | null>(null);
  const [evrHostError, setEvrHostError] = useState<string | null>(null);

  const inspectEvernodeHost = async () => {
    const addr = evrHostAddr.trim();
    if (!addr) return;
    setEvrHostLoading(true);
    setEvrHostError(null);
    try {
      const bridge = getXrplBridge();
      const [infoRes, linesRes, objsRes, nsRes] = await Promise.all([
        bridge.rpcRequest('account_info', { account: addr, ledger_index: 'validated' }) as Promise<{ result?: Record<string, unknown> }>,
        bridge.rpcRequest('account_lines', { account: addr, ledger_index: 'validated', limit: 200 }) as Promise<{ result?: Record<string, unknown> }>,
        bridge.rpcRequest('account_objects', { account: addr, ledger_index: 'validated', limit: 200 }) as Promise<{ result?: Record<string, unknown> }>,
        evrHostNs.trim().length === 64
          ? (bridge.rpcRequest('account_namespace', {
              account: addr,
              namespace_id: evrHostNs.trim().toUpperCase(),
              limit: 40,
            }) as Promise<{ result?: { namespace_entries?: Array<{ HookStateKey?: string; HookStateData?: string }> } }>)
          : Promise.resolve({ result: { namespace_entries: [] } }),
      ]);
      setEvrHostReport(
        decodeEvernodeHostState({
          hostAddress: addr,
          accountInfoResult: infoRes?.result,
          accountLinesResult: linesRes?.result,
          accountObjectsResult: objsRes?.result,
          namespaceEntries: nsRes?.result?.namespace_entries ?? [],
        })
      );
    } catch (err) {
      setEvrHostError(err instanceof Error ? err.message : 'Failed to inspect Evernode host');
    } finally {
      setEvrHostLoading(false);
    }
  };
  const [wasmHex, setWasmHex] = useState('');
  const [wasmFileName, setWasmFileName] = useState<string | null>(null);
  const [hookOnSelected, setHookOnSelected] = useState<string[]>(['Payment', 'Invoke']);
  const [hookNamespace, setHookNamespace] = useState('0'.repeat(64));
  const [hookOverride, setHookOverride] = useState(true);
  const [hookDeleteNs, setHookDeleteNs] = useState(false);
  const [deployHookParams, setDeployHookParams] = useState<Array<{ name: string; value: string }>>([]);

  const computedHookOnHex = useMemo(
    () => computeHookOnBitmask(hookOnSelected),
    [hookOnSelected]
  );

  // Hook Invoke Builder State
  const [hookDest, setHookDest] = useState('');
  const [hookBlobHex, setHookBlobHex] = useState('');
  const [hookParams, setHookParams] = useState<Array<{ name: string; value: string }>>([
    { name: 'action', value: 'ping' },
  ]);

  // Hook & Namespace Inspector State
  const [inspectAddr, setInspectAddr] = useState('');
  const [inspectNamespace, setInspectNamespace] = useState('');
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectResult, setInspectResult] = useState<string | null>(null);
  const [decodedStates, setDecodedStates] = useState<DecodedHookStateEntry[]>([]);
  const [showRawInspectJson, setShowRawInspectJson] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);

  // Scheduled CronSet (XLS-75) State
  const [cronStartDelayMin, setCronStartDelayMin] = useState('5');
  const [cronRepeatCount, setCronRepeatCount] = useState('12');
  const [cronDelaySeconds, setCronDelaySeconds] = useState('3600');

  // Governance / UNL Report State
  const [govLoading, setGovLoading] = useState(false);
  const [govReport, setGovReport] = useState<Record<string, unknown> | null>(null);
  const [govError, setGovError] = useState<string | null>(null);
  const [showRawGovJson, setShowRawGovJson] = useState(false);

  const govSummary = useMemo(() => parseGovernanceSummary(govReport), [govReport]);

  const rewardProjection = useMemo(() => {
    const principal = Math.max(0, Number(simBalanceXah) || 0);
    const months = Math.max(1, Math.min(120, Math.round(Number(simMonths) || 12)));
    const monthlyRate = REWARD_RATE_APY / 12;
    const finalBalance = simCompound
      ? principal * Math.pow(1 + monthlyRate, months)
      : principal * (1 + monthlyRate * months);
    const earnedXah = Math.max(0, finalBalance - principal);
    const monthlyAvg = earnedXah / months;
    return { principal, months, finalBalance, earnedXah, monthlyAvg };
  }, [simBalanceXah, simMonths, simCompound]);

  const handleLoadWasmFile = (file: File | null) => {
    if (!file) return;
    setWasmFileName(file.name);
    setSetHookMode('install');
    const reader = new FileReader();
    reader.onload = () => {
      const buf = reader.result;
      if (buf instanceof ArrayBuffer) {
        const bytes = new Uint8Array(buf);
        let hex = '';
        for (let i = 0; i < bytes.length; i++) {
          hex += bytes[i].toString(16).padStart(2, '0');
        }
        setWasmHex(hex.toUpperCase());
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const applyHookRecipe = (recipeId: string) => {
    const recipe = XAHAU_HOOK_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    setHookOnSelected([...recipe.recommendedHookOn]);
    setHookNamespace(recipe.defaultNamespaceSeed);
    setDeployHookParams(recipe.parameters.map((p) => ({ name: p.name, value: p.value })));
  };

  const toggleHookOnType = (txType: string) => {
    setHookOnSelected((prev) =>
      prev.includes(txType) ? prev.filter((x) => x !== txType) : [...prev, txType]
    );
  };

  const handleInspectHooks = async () => {
    const account = (inspectAddr || activeAccount?.address || '').trim();
    if (!account) {
      setInspectError('Enter a Xahau classic r-address to inspect Hooks.');
      return;
    }
    setInspectLoading(true);
    setInspectError(null);
    setInspectResult(null);
    setDecodedStates([]);
    try {
      const bridge = getXrplBridge();
      const ns = inspectNamespace.trim();
      if (ns) {
        const res = await bridge.rpcRequest('account_namespace', {
          account,
          namespace_id: ns,
          ledger_index: 'validated',
        });
        const decoded = decodeHookStateEntries(res.result ?? res);
        setDecodedStates(decoded);
        setInspectResult(JSON.stringify(res.result ?? res, null, 2));
        setShowRawInspectJson(decoded.length === 0);
      } else {
        const [infoRes, objsRes] = await Promise.allSettled([
          bridge.rpcRequest('account_info', { account, ledger_index: 'validated' }),
          bridge.rpcRequest('account_objects', { account, type: 'hook', ledger_index: 'validated' }),
        ]);
        const payload = {
          account,
          hooksObjects:
            objsRes.status === 'fulfilled'
              ? ((objsRes.value.result as Record<string, unknown> | undefined)?.account_objects ?? [])
              : [],
          rewardFields:
            infoRes.status === 'fulfilled'
              ? (() => {
                  const d = ((infoRes.value.result as Record<string, unknown> | undefined)?.account_data ??
                    {}) as Record<string, unknown>;
                  return {
                    RewardLgrFirst: d.RewardLgrFirst ?? null,
                    RewardTime: d.RewardTime ?? null,
                    RewardAccumulator: d.RewardAccumulator ?? null,
                    HookNamespaces: d.HookNamespaces ?? [],
                  };
                })()
              : null,
        };
        setInspectResult(JSON.stringify(payload, null, 2));
        setShowRawInspectJson(true);
      }
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : 'Hook inspection failed');
    } finally {
      setInspectLoading(false);
    }
  };

  const handleFetchGovernance = async () => {
    setGovLoading(true);
    setGovError(null);
    try {
      const bridge = getXrplBridge();
      const [unlRes, infoRes] = await Promise.allSettled([
        bridge.rpcRequest('unl_report', {}),
        bridge.rpcRequest('server_info', {}),
      ]);
      const out: Record<string, unknown> = {};
      if (unlRes.status === 'fulfilled') {
        out.unl_report = unlRes.value.result ?? unlRes.value;
      }
      if (infoRes.status === 'fulfilled') {
        const info = ((infoRes.value.result as Record<string, unknown> | undefined)?.info ??
          {}) as Record<string, unknown>;
        out.network_id = info.network_id;
        out.build_version = info.build_version;
        out.validation_quorum = info.validation_quorum;
        out.validated_ledger = info.validated_ledger;
      }
      if (Object.keys(out).length === 0) {
        setGovError('Connected xahaud node did not return Governance / UNL report data.');
      } else {
        setGovReport(out);
      }
    } catch (err) {
      setGovError(err instanceof Error ? err.message : 'Failed to query Governance / UNL report');
    } finally {
      setGovLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="hud-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-amber-300">
            <Cpu className="w-4 h-4" />
            Xahau Hooks, Balance Rewards, CronSet &amp; Governance Studio
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Sweep multi-wallet ~4% APY XAH Balance Rewards (<code className="text-amber-300">ClaimReward</code>),
            install Hooks by zero-bytecode <code className="text-amber-300">HookHash</code> or{' '}
            <code className="text-cyan-300">.wasm</code> upload (<code className="text-cyan-300">SetHook</code>),
            decode <code className="text-emerald-300">HookState</code> (XFL / r-address / UTF-8), schedule{' '}
            <code className="text-violet-300">CronSet</code>, and audit Governance seats.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {([
            { id: 'rewards', label: 'Balance Rewards (4% APY)', icon: Award },
            { id: 'hooks', label: 'SetHook, Recipes & State', icon: Code2 },
            { id: 'cron', label: 'CronSet (XLS-75)', icon: Timer },
            { id: 'evernode', label: 'Evernode (EVR) Host', icon: Cpu },
            { id: 'governance', label: 'Governance & UNL', icon: Landmark },
          ] as const).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono transition-colors ${
                  active
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                    : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Signing Wallet Bar */}
      <div className="hud-panel rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2 text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Active Account:</span>
          {activeAccount ? (
            <span className="text-white font-semibold">
              {activeAccount.label} ({shortenAddress(activeAccount.address, 8, 6)})
            </span>
          ) : (
            <span className="text-amber-300">No wallet selected — open Wallets &amp; DeFi to unlock or add one</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span>
            Hooks Installed: <strong className="text-cyan-300">{walletPortfolio?.hookCount ?? 0}</strong>
          </span>
          <span>
            Rewards:{' '}
            <strong
              className={
                rewardStatus.eligibleNow
                  ? 'text-emerald-300'
                  : rewardStatus.enrolled
                    ? 'text-amber-300'
                    : 'text-slate-400'
              }
            >
              {rewardStatus.countdownLabel}
            </strong>
          </span>
          {!activeAccount && (
            <button
              type="button"
              onClick={() => setActiveTab('wallets')}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/30"
            >
              Open Wallets
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: BALANCE REWARDS WITH LIVE COUNTDOWN & MULTI-WALLET SWEEPER MATRIX */}
      {subTab === 'rewards' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-6 hud-panel rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  Active Wallet Balance Rewards (`ClaimReward`)
                </h3>
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10px] border ${
                    rewardStatus.eligibleNow
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 font-bold'
                      : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                  }`}
                >
                  {rewardStatus.eligibleNow ? 'CLAIM READY NOW' : '~4% APY • ZERO LOCKUP'}
                </span>
              </div>

              {/* Live Cycle Progress & Estimated Claimable XAH */}
              <div className="rounded-xl bg-slate-950/90 border border-amber-400/30 p-3.5 space-y-2.5 font-mono">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    30-Day Reward Cycle
                  </span>
                  <span
                    className={
                      rewardStatus.eligibleNow
                        ? 'text-emerald-300 font-bold'
                        : rewardStatus.enrolled
                          ? 'text-amber-300 font-semibold'
                          : 'text-slate-500'
                    }
                  >
                    {rewardStatus.countdownLabel} ({rewardStatus.progressPct}%)
                  </span>
                </div>

                <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      rewardStatus.eligibleNow
                        ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                        : 'bg-gradient-to-r from-amber-500 to-yellow-300'
                    }`}
                    style={{ width: `${rewardStatus.progressPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Est. Claimable</div>
                    <div className="text-emerald-300 font-bold tabular-nums">
                      +{rewardStatus.estimatedClaimableXah.toLocaleString(undefined, { maximumFractionDigits: 4 })} XAH
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Last Claim</div>
                    <div className="text-slate-200">
                      {rewardStatus.lastClaimUnixMs
                        ? new Date(rewardStatus.lastClaimUnixMs).toLocaleDateString()
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Next Eligible</div>
                    <div className="text-amber-200">
                      {rewardStatus.nextClaimUnixMs
                        ? new Date(rewardStatus.nextClaimUnixMs).toLocaleDateString()
                        : 'Enroll first'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 font-mono text-xs">
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500 uppercase">RewardLgrFirst</div>
                  <div className="text-white font-semibold mt-1">
                    {walletPortfolio?.rewardLgrFirst
                      ? `#${walletPortfolio.rewardLgrFirst.toLocaleString()}`
                      : 'Not enrolled'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500 uppercase">RewardTime</div>
                  <div className="text-white font-semibold mt-1">
                    {walletPortfolio?.rewardTime ? String(walletPortfolio.rewardTime) : '—'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500 uppercase">Accumulator</div>
                  <div className="text-cyan-300 font-semibold mt-1 truncate" title={walletPortfolio?.rewardAccumulator}>
                    {walletPortfolio?.rewardAccumulator ?? '0'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                  onClick={() =>
                    activeAccount &&
                    void openTxConfirmModal(activeAccount.id, {
                      kind: 'ClaimReward',
                      account: activeAccount.address,
                    })
                  }
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  {rewardStatus.enrolled
                    ? 'Claim Accrued XAH Rewards (`ClaimReward`)'
                    : 'Opt In to Balance Rewards (`ClaimReward`)'}
                </button>

                <button
                  type="button"
                  disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                  onClick={() =>
                    activeAccount &&
                    void openTxConfirmModal(activeAccount.id, {
                      kind: 'ClaimReward',
                      account: activeAccount.address,
                      optOut: true,
                    })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300 hover:border-rose-400/50 hover:text-rose-200 disabled:opacity-50"
                >
                  Opt Out (`tfOptOut`)
                </button>
              </div>
            </div>

            {/* Interactive 4% APY Simulator */}
            <div className="xl:col-span-6 hud-panel rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Balance Rewards Yield Simulator (~4% APY)</h3>
                {walletPortfolio && walletPortfolio.totalXrp > 0 && (
                  <button
                    type="button"
                    onClick={() => setSimBalanceXah(String(Math.floor(walletPortfolio.totalXrp)))}
                    className="text-[10px] font-mono text-amber-300 hover:underline"
                  >
                    Use My Balance ({Math.floor(walletPortfolio.totalXrp).toLocaleString()} XAH)
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                    Account Balance (XAH)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={simBalanceXah}
                    onChange={(e) => setSimBalanceXah(e.target.value)}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                    Horizon (Months)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={simMonths}
                    onChange={(e) => setSimMonths(e.target.value)}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simCompound}
                  onChange={(e) => setSimCompound(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-900"
                />
                Monthly compounding (claim once per ~30-day cycle)
              </label>

              <div className="grid grid-cols-3 gap-3 font-mono">
                <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-3">
                  <div className="text-[10px] text-amber-300 uppercase">Projected Rewards</div>
                  <div className="text-base font-bold text-white mt-1 tabular-nums">
                    +{rewardProjection.earnedXah.toLocaleString(undefined, { maximumFractionDigits: 2 })} XAH
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400 uppercase">Avg / Month</div>
                  <div className="text-base font-bold text-emerald-300 mt-1 tabular-nums">
                    +{rewardProjection.monthlyAvg.toLocaleString(undefined, { maximumFractionDigits: 2 })} XAH
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400 uppercase">Ending Balance</div>
                  <div className="text-base font-bold text-cyan-300 mt-1 tabular-nums">
                    {rewardProjection.finalBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })} XAH
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Xahau computes rewards via an on-ledger Area-Under-the-Curve accumulator (`RewardAccumulator`), rewarding
                your time-weighted average XAH balance with zero staking lockups or slashing.
              </p>
            </div>
          </div>

          {/* Multi-Wallet Vault Rewards Sweeper Matrix */}
          <div className="hud-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  Multi-Wallet Vault Rewards Matrix ({vaultStatus.accounts.length} Tracked Account
                  {vaultStatus.accounts.length === 1 ? '' : 's'})
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Check every tracked wallet&apos;s 30-day cycle at once and step through claiming all eligible XAH
                  rewards in sequence.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex items-center gap-1.5 text-[11px] font-mono text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={matrixNotifyOs}
                    onChange={(e) => setMatrixNotifyOs(e.target.checked)}
                  />
                  <BellRing className="w-3.5 h-3.5 text-amber-300" />
                  OS Alert if Ready
                </label>
                <button
                  type="button"
                  disabled={matrixScanning || vaultStatus.accounts.length === 0}
                  onClick={() => void handleScanAllWalletRewards()}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-xs font-mono text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${matrixScanning ? 'animate-spin' : ''}`} />
                  {matrixScanning ? 'Scanning Vault…' : 'Scan All Wallets'}
                </button>
              </div>
            </div>

            {matrixRows.length > 0 && (
              <>
                <div className="grid grid-cols-3 gap-2.5 font-mono text-xs">
                  <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-2.5">
                    <div className="text-[10px] text-slate-500 uppercase">Enrolled Wallets</div>
                    <div className="text-white font-bold mt-0.5">
                      {matrixTotals.enrolledCount} / {matrixRows.length}
                    </div>
                  </div>
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-2.5">
                    <div className="text-[10px] text-emerald-300 uppercase">Ready to Claim NOW</div>
                    <div className="text-emerald-200 font-bold mt-0.5">{matrixTotals.eligibleCount}</div>
                  </div>
                  <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-2.5">
                    <div className="text-[10px] text-amber-300 uppercase">Total Vault Accrued</div>
                    <div className="text-amber-100 font-bold mt-0.5 tabular-nums">
                      +{matrixTotals.totalClaimableXah.toLocaleString(undefined, { maximumFractionDigits: 4 })} XAH
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs border-collapse">
                    <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2 px-2">Wallet</th>
                        <th className="py-2 px-2 text-right">Balance</th>
                        <th className="py-2 px-2">30-Day Cycle</th>
                        <th className="py-2 px-2 text-right">Est. Accrued</th>
                        <th className="py-2 px-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {matrixRows.map((row) => (
                        <tr key={row.walletId} className="hover:bg-slate-900/50">
                          <td className="py-2 px-2">
                            <div className="text-white font-semibold">{row.label}</div>
                            <button
                              type="button"
                              onClick={() => void inspectQuery(row.address)}
                              className="text-[10px] text-slate-400 hover:text-amber-300"
                            >
                              {shortenAddress(row.address, 8, 6)}
                            </button>
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums text-slate-200">
                            {row.error ? (
                              <span className="text-slate-500">{row.error}</span>
                            ) : (
                              `${row.balanceXah.toLocaleString(undefined, { maximumFractionDigits: 2 })} XAH`
                            )}
                          </td>
                          <td className="py-2 px-2">
                            <div className="flex items-center gap-2">
                              <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  className={row.status.eligibleNow ? 'h-full bg-emerald-400' : 'h-full bg-amber-400'}
                                  style={{ width: `${row.status.progressPct}%` }}
                                />
                              </div>
                              <span
                                className={
                                  row.status.eligibleNow
                                    ? 'text-emerald-300 font-bold'
                                    : row.status.enrolled
                                      ? 'text-amber-300'
                                      : 'text-slate-500'
                                }
                              >
                                {row.status.countdownLabel}
                              </span>
                            </div>
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums text-emerald-300">
                            +{row.status.estimatedClaimableXah.toFixed(4)} XAH
                          </td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              disabled={row.kind === 'watch-only'}
                              onClick={() =>
                                void openTxConfirmModal(row.walletId, {
                                  kind: 'ClaimReward',
                                  account: row.address,
                                })
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[11px] disabled:opacity-40 ${
                                row.status.eligibleNow
                                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100 hover:bg-emerald-500/30 font-semibold'
                                  : 'bg-slate-900 border-slate-700 text-amber-200 hover:border-amber-400/50'
                              }`}
                            >
                              {row.kind === 'watch-only'
                                ? 'Watch-Only'
                                : row.status.eligibleNow
                                  ? 'Claim NOW'
                                  : row.status.enrolled
                                    ? 'Claim'
                                    : 'Opt In'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SETHOOK (REFERENCE HASH + WASM), RECIPES, INVOKE & SMART HOOKSTATE DECODER */}
      {subTab === 'hooks' && (
        <div className="space-y-4">
          {/* v0.1.0-beta: 1-Click JSHooks / Testnet Playground Strip */}
          <div className="hud-panel rounded-2xl p-3.5 border border-cyan-500/30 bg-cyan-500/5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.14em] text-cyan-300 flex items-center gap-1.5">
                <Cpu className="w-4 h-4" />
                JSHooks &amp; Xahau Testnet 1-Click Hook Playground
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Current Network: <span className="text-amber-300 font-mono">{streamStatus.networkId}</span> ({streamStatus.endpoint}). Switch to JSHooks Devnet (`21338`), fund your active wallet from the faucet, and test `SetHook` / `Invoke` safely with zero mainnet XAH risk.
              </p>
              {playgroundNote && (
                <div className="text-[11px] font-mono text-emerald-300 mt-1">{playgroundNote}</div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await connectNetwork('devnet');
                  setPlaygroundNote('Switched to Xahau JSHooks Devnet (NetworkID 21338).');
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-xs font-mono text-cyan-100 hover:bg-cyan-500/30"
              >
                Switch to JSHooks Devnet
              </button>
              <button
                type="button"
                disabled={!activeAccount || faucetBusy}
                onClick={async () => {
                  if (!activeAccount) return;
                  setFaucetBusy(true);
                  try {
                    const res = await getXrplBridge().walletFundFaucet(
                      activeAccount.address,
                      streamStatus.networkId === 'mainnet' ? 'testnet' : streamStatus.networkId
                    );
                    setPlaygroundNote(
                      res.ok
                        ? `Faucet funded ${shortenAddress(activeAccount.address)} on Xahau Testnet/Devnet.`
                        : res.error || 'Faucet request failed'
                    );
                  } finally {
                    setFaucetBusy(false);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-xs font-mono text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-50"
              >
                {faucetBusy ? 'Funding…' : '1-Click Faucet Fund'}
              </button>
              <button
                type="button"
                onClick={() => {
                  applyHookRecipe('payment-firewall');
                  setHookSlotIndex(0);
                  setPlaygroundNote('Loaded Payment Firewall Hook recipe into Slot 0.');
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-xs font-mono text-amber-100 hover:bg-amber-500/30"
              >
                Load Starter Recipe
              </button>
            </div>
          </div>

          {/* Curated Xahau Hook Configuration Recipes */}
          <div className="hud-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-amber-300">
                <Sparkles className="w-4 h-4" />
                Quick Hook Configuration Recipes (1-Click HookOn + Namespace + Parameters)
              </div>
              <span className="text-[10px] font-mono text-slate-500">
                Pair with any on-ledger HookHash or compiled .wasm
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
              {XAHAU_HOOK_RECIPES.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => applyHookRecipe(rec.id)}
                  className="text-left p-3 rounded-xl bg-slate-950/85 border border-slate-800 hover:border-amber-400/60 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-white truncate">{rec.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 font-mono text-[9px] text-amber-200 shrink-0">
                      {rec.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{rec.description}</p>
                  <div className="text-[10px] font-mono text-cyan-300">
                    HookOn: {rec.recommendedHookOn.join(', ')}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* SetHook Deploy / Reference-Install / Delete Builder */}
          <div className="hud-panel rounded-2xl p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-amber-400" />
                Install, Update or Delete Layer-1 Hook (`SetHook`)
              </h3>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => setSetHookMode('reference')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border ${
                    setHookMode === 'reference'
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Hash className="w-3.5 h-3.5" />
                  Reference HookHash (Zero Bytecode)
                </button>
                <button
                  type="button"
                  onClick={() => setSetHookMode('install')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border ${
                    setHookMode === 'install'
                      ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload .wasm Bytecode
                </button>
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-400/50">
                  <Upload className="w-3.5 h-3.5 text-amber-300" />
                  {wasmFileName ? wasmFileName : 'Pick .wasm File'}
                  <input
                    type="file"
                    accept=".wasm,application/wasm"
                    className="hidden"
                    onChange={(e) => handleLoadWasmFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-6 space-y-3">
                {setHookMode === 'reference' ? (
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-amber-300 mb-1">
                      Existing On-Ledger `HookHash` (64-Hex SHA-512Half — Tiny Fee, Zero WASM Upload)
                    </label>
                    <input
                      type="text"
                      value={refHookHash}
                      onChange={(e) => setRefHookHash(e.target.value)}
                      placeholder="64-character uppercase hex HookHash already deployed on Xahau…"
                      className="w-full rounded-lg bg-slate-950 border border-amber-400/40 px-3 py-2 text-xs font-mono text-amber-100 focus:outline-none focus:border-amber-300"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Hook WebAssembly Bytecode Hex (`CreateCode`)
                      {wasmHex ? ` • ${(wasmHex.length / 2).toLocaleString()} bytes` : ''}
                    </label>
                    <textarea
                      rows={3}
                      value={wasmHex}
                      onChange={(e) => setWasmHex(e.target.value)}
                      placeholder="0061736D01000000... (Load a compiled .wasm file above or paste hex bytecode)"
                      className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-[11px] font-mono text-cyan-200 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                    HookNamespace (64-Hex Identifier)
                  </label>
                  <input
                    type="text"
                    value={hookNamespace}
                    onChange={(e) => setHookNamespace(e.target.value)}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* Install-time HookParameters */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase text-slate-400">
                      Install-Time `HookParameters` ({deployHookParams.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeployHookParams((p) => [...p, { name: '', value: '' }])}
                      className="flex items-center gap-1 text-[11px] font-mono text-amber-300 hover:text-amber-200"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Install Param
                    </button>
                  </div>
                  {deployHookParams.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) =>
                          setDeployHookParams((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                          )
                        }
                        placeholder="Key (e.g. DEST)"
                        className="w-1/3 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-xs font-mono text-white"
                      />
                      <input
                        type="text"
                        value={row.value}
                        onChange={(e) =>
                          setDeployHookParams((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                          )
                        }
                        placeholder="Value (UTF-8 or Hex)"
                        className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-xs font-mono text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setDeployHookParams((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 rounded bg-slate-900 border border-slate-700 text-slate-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-slate-300 font-mono">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hookOverride}
                      onChange={(e) => setHookOverride(e.target.checked)}
                    />
                    hsfOverride (Allow overwriting slot 0)
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hookDeleteNs}
                      onChange={(e) => setHookDeleteNs(e.target.checked)}
                    />
                    hsfNSDelete (Clear Namespace state)
                  </label>
                </div>
              </div>

              {/* Interactive HookOn Bitmask Builder */}
              <div className="xl:col-span-6 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-amber-300">
                    HookOn Trigger Transactions ({hookOnSelected.length} selected)
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">Auto-computes inverted Xahau bitmask</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[10px]">
                  {XAHAU_HOOKON_TX_OPTIONS.slice(0, 16).map((opt) => {
                    const checked = hookOnSelected.includes(opt.txType);
                    return (
                      <button
                        key={opt.txType}
                        type="button"
                        onClick={() => toggleHookOnType(opt.txType)}
                        title={opt.description}
                        className={`px-2 py-1.5 rounded-lg border text-left truncate transition-colors ${
                          checked
                            ? 'bg-amber-500/20 border-amber-400/60 text-amber-100 font-semibold'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {checked ? '✓ ' : ''}
                        {opt.txType}
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-lg bg-slate-950/90 border border-slate-800 px-2.5 py-1.5 font-mono text-[10px] text-slate-400 break-all">
                  <span className="text-amber-300">HookOn:</span> {computedHookOnHex}
                </div>
              </div>
            </div>

            {/* v0.0.4-alpha: Multi-Slot Hook Chain Selector (Slots 0–9) + HookGrants Builder */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                  Target Hook Chain Slot (0–9)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setHookSlotIndex(slot)}
                      className={`w-7 h-7 rounded-lg font-mono text-xs border transition-colors ${
                        hookSlotIndex === slot
                          ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
                <div className="text-[10px] text-slate-500">
                  Preceding slots are automatically padded with no-op placeholders so existing Hooks remain untouched.
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                    Cross-Hook Grants (`HookGrants`)
                  </span>
                  <button
                    type="button"
                    onClick={() => setHookGrants((g) => [...g, { hookHash: '', authorize: '' }])}
                    className="text-[10px] font-mono text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Grant
                  </button>
                </div>
                {hookGrants.length === 0 ? (
                  <div className="text-[11px] text-slate-500 font-mono">
                    No cross-account HookGrants attached (optional).
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {hookGrants.map((g, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={g.hookHash}
                          onChange={(e) =>
                            setHookGrants((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, hookHash: e.target.value } : item))
                            )
                          }
                          placeholder="64-hex HookHash"
                          className="flex-1 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-[11px] font-mono text-white"
                        />
                        <input
                          type="text"
                          value={g.authorize}
                          onChange={(e) =>
                            setHookGrants((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, authorize: e.target.value } : item))
                            )
                          }
                          placeholder="Optional r-address"
                          className="w-36 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-[11px] font-mono text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setHookGrants((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-slate-400 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={
                  !activeAccount ||
                  activeAccount.kind === 'watch-only' ||
                  (setHookMode === 'reference'
                    ? refHookHash.trim().length < 64
                    : wasmHex.trim().length < 8)
                }
                onClick={() =>
                  activeAccount &&
                  void openTxConfirmModal(activeAccount.id, {
                    kind: 'SetHook',
                    account: activeAccount.address,
                    mode: setHookMode,
                    slotIndex: hookSlotIndex,
                    hookHashHex: setHookMode === 'reference' ? refHookHash.trim() : undefined,
                    createCodeHex: setHookMode === 'install' ? wasmHex.trim() : undefined,
                    hookOnHex: computedHookOnHex,
                    hookNamespaceHex: hookNamespace.trim(),
                    override: hookOverride,
                    deleteNamespace: hookDeleteNs,
                    hookParameters: deployHookParams.filter((p) => p.name.trim().length > 0),
                    hookGrants: hookGrants
                      .filter((g) => g.hookHash.trim().length > 0)
                      .map((g) => ({
                        hookHash: g.hookHash.trim(),
                        ...(g.authorize.trim() ? { authorize: g.authorize.trim() } : {}),
                      })),
                  })
                }
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/60 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
              >
                {setHookMode === 'reference' ? <Hash className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
                {setHookMode === 'reference'
                  ? `Reference-Install in Slot ${hookSlotIndex} (\`SetHook\`)`
                  : `Deploy WASM to Slot ${hookSlotIndex} (\`SetHook\`)`}
              </button>

              <button
                type="button"
                disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                onClick={() =>
                  activeAccount &&
                  void openTxConfirmModal(activeAccount.id, {
                    kind: 'SetHook',
                    account: activeAccount.address,
                    mode: 'delete',
                    slotIndex: hookSlotIndex,
                    hookNamespaceHex: hookDeleteNs ? hookNamespace.trim() : undefined,
                    deleteNamespace: hookDeleteNs,
                  })
                }
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs font-mono text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Hook Slot {hookSlotIndex}
              </button>
            </div>
          </div>

          {/* Row 2: Invoke + Smart HookState Namespace Decoder */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-5 hud-panel rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Play className="w-4 h-4 text-cyan-400" />
                  Invoke Xahau Hook (`Invoke`)
                </h3>
                <span className="text-[10px] font-mono text-cyan-300">L1 Contract Call</span>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Target Hook Account (Optional r-address)
                </label>
                <input
                  type="text"
                  value={hookDest}
                  onChange={(e) => setHookDest(e.target.value)}
                  placeholder="r... (leave blank to invoke self)"
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Optional Hex Blob Payload (`Blob`)
                </label>
                <input
                  type="text"
                  value={hookBlobHex}
                  onChange={(e) => setHookBlobHex(e.target.value)}
                  placeholder="Optional uppercase hex payload (e.g. CAFEBABE)"
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Hook Parameters</span>
                  <button
                    type="button"
                    onClick={() => setHookParams((p) => [...p, { name: '', value: '' }])}
                    className="flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Param
                  </button>
                </div>

                {hookParams.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        setHookParams((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                        )
                      }
                      placeholder="Param Name"
                      className="w-1/3 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                    <input
                      type="text"
                      value={row.value}
                      onChange={(e) =>
                        setHookParams((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                        )
                      }
                      placeholder="Value (UTF-8 or Hex)"
                      className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setHookParams((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                onClick={() =>
                  activeAccount &&
                  void openTxConfirmModal(activeAccount.id, {
                    kind: 'Invoke',
                    account: activeAccount.address,
                    destination: hookDest.trim() || undefined,
                    blobHex: hookBlobHex.trim() || undefined,
                    hookParameters: hookParams.filter((p) => p.name.trim().length > 0),
                  })
                }
                className="w-full py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/60 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 disabled:opacity-50"
              >
                Preview &amp; Sign `Invoke` Transaction
              </button>
            </div>

            {/* Smart HookState & Namespace Decoder */}
            <div className="xl:col-span-7 hud-panel rounded-2xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Search className="w-4 h-4 text-emerald-400" />
                  Smart Hook &amp; `HookState` Decoder (XFL / r-Address / UTF-8)
                </h3>
                <a
                  href="https://hooks-builder.xrpl.org/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300 hover:underline"
                >
                  Hooks Builder IDE <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                    Account r-address
                  </label>
                  <input
                    type="text"
                    value={inspectAddr}
                    onChange={(e) => setInspectAddr(e.target.value)}
                    placeholder={activeAccount?.address ?? 'r...'}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                    Namespace ID (64-hex for Smart State Decode)
                  </label>
                  <input
                    type="text"
                    value={inspectNamespace}
                    onChange={(e) => setInspectNamespace(e.target.value)}
                    placeholder="Leave blank to list installed Hooks"
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={inspectLoading}
                  onClick={() => void handleInspectHooks()}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs font-mono text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${inspectLoading ? 'animate-spin' : ''}`} />
                  {inspectLoading ? 'Querying xahaud…' : 'Query & Decode Hooks / Namespace'}
                </button>
                {decodedStates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowRawInspectJson((v) => !v)}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300 hover:text-white"
                  >
                    {showRawInspectJson ? 'Show Decoded Table' : 'Show Raw JSON'}
                  </button>
                )}
              </div>

              {inspectError && (
                <div className="rounded-lg bg-rose-500/15 border border-rose-400/40 px-3 py-2 text-xs font-mono text-rose-200">
                  {inspectError}
                </div>
              )}

              {decodedStates.length > 0 && !showRawInspectJson && (
                <div className="overflow-auto max-h-72 rounded-xl border border-slate-800">
                  <table className="w-full text-left font-mono text-[11px] border-collapse">
                    <thead className="sticky top-0 bg-slate-950 text-[10px] uppercase text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-1.5 px-2.5">Decoded Key</th>
                        <th className="py-1.5 px-2.5">Decoded Value</th>
                        <th className="py-1.5 px-2.5">Type</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 bg-slate-950/60">
                      {decodedStates.map((row, i) => (
                        <tr key={`${row.keyHex}-${i}`}>
                          <td className="py-1.5 px-2.5 text-cyan-200 break-all" title={row.keyHex}>
                            {row.keyKind === 'address' ? (
                              <button
                                type="button"
                                onClick={() => void inspectQuery(row.keyDecoded)}
                                className="underline hover:text-amber-300"
                              >
                                {row.keyDecoded}
                              </button>
                            ) : (
                              row.keyDecoded
                            )}
                          </td>
                          <td className="py-1.5 px-2.5 text-emerald-200 break-all" title={row.dataHex}>
                            {row.dataKind === 'address' ? (
                              <button
                                type="button"
                                onClick={() => void inspectQuery(row.dataDecoded)}
                                className="underline hover:text-amber-300"
                              >
                                {row.dataDecoded}
                              </button>
                            ) : (
                              row.dataDecoded
                            )}
                            {row.altInterpretations.length > 0 && (
                              <div className="text-[9px] text-slate-500 mt-0.5">
                                {row.altInterpretations.join(' • ')}
                              </div>
                            )}
                          </td>
                          <td className="py-1.5 px-2.5">
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-[9px] uppercase text-amber-200">
                              {row.dataKind}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {inspectResult && (showRawInspectJson || decodedStates.length === 0) && (
                <pre className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-[11px] font-mono text-cyan-200 overflow-auto max-h-72">
                  {inspectResult}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SCHEDULED CRONSET (XLS-75) */}
      {subTab === 'cron' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 hud-panel rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Timer className="w-4 h-4 text-violet-400" />
                Scheduled Layer-1 Cron (`CronSet` / XLS-75)
              </h3>
              <span className="px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/40 font-mono text-[10px] text-violet-200">
                ON-LEDGER AUTOMATION
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Xahau&apos;s XLS-75 <code className="text-violet-300">CronSet</code> amendment lets accounts schedule
              autonomous on-ledger <code className="text-violet-300">Cron</code> transactions that fire automatically at
              your chosen interval—ideal for triggering recurring Hook logic without external off-chain keepers!
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Start In (Minutes)
                </label>
                <input
                  type="number"
                  min="1"
                  max="43200"
                  value={cronStartDelayMin}
                  onChange={(e) => setCronStartDelayMin(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-violet-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Repeat Count (1–256)
                </label>
                <input
                  type="number"
                  min="1"
                  max="256"
                  value={cronRepeatCount}
                  onChange={(e) => setCronRepeatCount(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-violet-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Delay Interval (Seconds)
                </label>
                <input
                  type="number"
                  min="10"
                  value={cronDelaySeconds}
                  onChange={(e) => setCronDelaySeconds(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-violet-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                onClick={() => {
                  if (!activeAccount) return;
                  const delayMin = Math.max(1, Number(cronStartDelayMin) || 5);
                  void openTxConfirmModal(activeAccount.id, {
                    kind: 'CronSet',
                    account: activeAccount.address,
                    mode: 'schedule',
                    startTimeUnixMs: Date.now() + delayMin * 60_000,
                    repeatCount: Math.max(1, Math.min(256, Math.round(Number(cronRepeatCount) || 1))),
                    delaySeconds: Math.max(1, Math.round(Number(cronDelaySeconds) || 60)),
                  });
                }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500/20 border border-violet-400/60 text-xs font-semibold text-violet-100 hover:bg-violet-500/30 disabled:opacity-50"
              >
                <Timer className="w-4 h-4 text-violet-300" />
                Schedule Cron (`CronSet`)
              </button>

              <button
                type="button"
                disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                onClick={() =>
                  activeAccount &&
                  void openTxConfirmModal(activeAccount.id, {
                    kind: 'CronSet',
                    account: activeAccount.address,
                    mode: 'cancel',
                  })
                }
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300 hover:border-rose-400/50 hover:text-rose-200 disabled:opacity-50"
              >
                Cancel Active Cron (`tfCronUnset`)
              </button>
            </div>
          </div>

          <div className="xl:col-span-5 hud-panel rounded-2xl p-4 space-y-3 text-xs text-slate-300">
            <h4 className="font-mono text-xs uppercase tracking-wider text-violet-300">
              How XLS-75 Cron + Hooks Work Together
            </h4>
            <ul className="space-y-2 list-disc list-inside text-slate-400 leading-relaxed">
              <li>
                Enable <code className="text-amber-300">Cron</code> in your Hook&apos;s{' '}
                <code className="text-amber-300">HookOn</code> bitmask so your Hook wakes up on each scheduled tick.
              </li>
              <li>
                Each account can hold one active <code className="text-violet-300">Cron</code> ledger object (0.2 XAH
                owner reserve until completed or cancelled).
              </li>
              <li>
                Validators deterministically fire <code className="text-violet-300">Cron</code> pseudo-transactions with
                zero off-chain bot infrastructure.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 4: STRUCTURED GOVERNANCE & UNL REPORT */}
      {subTab === 'evernode' && (
        <div className="hud-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" />
                Evernode (`EVR`) Host &amp; HookState Telemetry Inspector
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Query any Evernode host or registry address directly on Xahau Mainnet (`21337`) via native RPC — zero third-party indexers required.
              </p>
            </div>
            <button
              type="button"
              disabled={evrHostLoading}
              onClick={() => void inspectEvernodeHost()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs font-mono text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              {evrHostLoading ? 'Querying Xahau…' : 'Inspect Evernode Host'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                Evernode Host or Registry r-Address
              </label>
              <input
                type="text"
                value={evrHostAddr}
                onChange={(e) => setEvrHostAddr(e.target.value)}
                placeholder="rEvernodeHost..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                Optional HookNamespace (64-hex to decode Host HookState)
              </label>
              <input
                type="text"
                value={evrHostNs}
                onChange={(e) => setEvrHostNs(e.target.value)}
                placeholder="Optional 64-char hex HookNamespace"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
            </div>
          </div>

          {evrHostError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-mono text-rose-200">
              {evrHostError}
            </div>
          )}

          {evrHostReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Host Status</div>
                  <div className="text-sm font-mono font-bold text-emerald-300 mt-1 uppercase">
                    {evrHostReport.status}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-500">XAH Balance</div>
                  <div className="text-sm font-mono font-bold text-white mt-1">
                    {evrHostReport.xahBalance.toLocaleString()} XAH
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-500">EVR Balance</div>
                  <div className="text-sm font-mono font-bold text-amber-300 mt-1">
                    {evrHostReport.evrBalance.toLocaleString()} EVR
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Installed Hooks</div>
                  <div className="text-sm font-mono font-bold text-cyan-300 mt-1">
                    {evrHostReport.hookCount}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-500">EVR Lease URITokens</div>
                  <div className="text-sm font-mono font-bold text-violet-300 mt-1">
                    {evrHostReport.evernodeLeaseTokens} / {evrHostReport.uriTokenCount}
                  </div>
                </div>
              </div>

              {evrHostReport.domain && (
                <div className="text-xs font-mono text-cyan-300">
                  Verified Account Domain: <span className="text-white">{evrHostReport.domain}</span>
                </div>
              )}

              {evrHostReport.decodedStateEntries.length > 0 && (
                <div className="rounded-xl border border-slate-800 overflow-hidden">
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead className="bg-slate-950 text-slate-400">
                      <tr>
                        <th className="px-3 py-2">HookState Key</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Decoded Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {evrHostReport.decodedStateEntries.map((row, i) => (
                        <tr key={i} className="bg-panel/40">
                          <td className="px-3 py-1.5 text-slate-300">{row.keyShort}</td>
                          <td className="px-3 py-1.5 text-amber-300">{row.decodedType}</td>
                          <td className="px-3 py-1.5 text-emerald-200">{row.valueDisplay}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {subTab === 'governance' && (
        <div className="hud-panel rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Landmark className="w-4 h-4 text-amber-400" />
                Xahau Governance Game &amp; Live UNLReport Seats
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Queries <code className="text-emerald-300">unl_report</code> and{' '}
                <code className="text-cyan-300">server_info</code> directly from your connected{' '}
                <code className="text-amber-300">xahaud</code> node.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {govReport && (
                <button
                  type="button"
                  onClick={() => setShowRawGovJson((v) => !v)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300 hover:text-white"
                >
                  {showRawGovJson ? 'Hide Raw JSON' : 'Show Raw JSON'}
                </button>
              )}
              <button
                type="button"
                disabled={govLoading}
                onClick={() => void handleFetchGovernance()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-xs font-mono text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${govLoading ? 'animate-spin' : ''}`} />
                {govLoading ? 'Fetching…' : 'Load Live Governance & UNL Report'}
              </button>
            </div>
          </div>

          {govError && (
            <div className="rounded-lg bg-rose-500/15 border border-rose-400/40 px-3 py-2 text-xs font-mono text-rose-200">
              {govError}
            </div>
          )}

          {govSummary ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono text-xs">
                <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500 uppercase">Network ID</div>
                  <div className="text-amber-300 font-bold mt-1">{govSummary.networkId ?? '21337'}</div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500 uppercase">UNL Quorum</div>
                  <div className="text-emerald-300 font-bold mt-1">{govSummary.validationQuorum ?? '—'}</div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500 uppercase">Active Seats</div>
                  <div className="text-cyan-300 font-bold mt-1">{govSummary.activeValidators.length}</div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500 uppercase">Validated Ledger</div>
                  <div className="text-white font-bold mt-1">
                    {govSummary.ledgerSeq ? `#${govSummary.ledgerSeq.toLocaleString()}` : '—'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500 uppercase">Base Reserve</div>
                  <div className="text-white font-bold mt-1">
                    {govSummary.reserveBaseXah !== null ? `${govSummary.reserveBaseXah} XAH` : '1 XAH'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500 uppercase">Owner Reserve</div>
                  <div className="text-white font-bold mt-1">
                    {govSummary.reserveIncXah !== null ? `${govSummary.reserveIncXah} XAH` : '0.2 XAH'}
                  </div>
                </div>
              </div>

              {govSummary.activeValidators.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10px] font-mono uppercase text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Active UNLReport Governance Validators ({govSummary.activeValidators.length})
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 font-mono text-[11px]">
                    {govSummary.activeValidators.map((seat, idx) => (
                      <div
                        key={`${seat.account}-${idx}`}
                        className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 space-y-1 hover:border-amber-400/40"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-amber-300 font-bold">SEAT #{idx + 1}</span>
                          {seat.account && (
                            <button
                              type="button"
                              onClick={() => void inspectQuery(seat.account)}
                              className="text-cyan-300 hover:underline text-[10px]"
                            >
                              {shortenAddress(seat.account, 8, 5)}
                            </button>
                          )}
                        </div>
                        {seat.publicKey && (
                          <div className="text-[10px] text-slate-500 truncate" title={seat.publicKey}>
                            Key: {seat.publicKey}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showRawGovJson && (
                <pre className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-[11px] font-mono text-emerald-200 overflow-auto max-h-80">
                  {JSON.stringify(govReport, null, 2)}
                </pre>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-6 text-center text-xs font-mono text-slate-500">
              Click &ldquo;Load Live Governance &amp; UNL Report&rdquo; to inspect Xahau&apos;s on-ledger validator seats,
              reserve schedule, and build parameters.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
