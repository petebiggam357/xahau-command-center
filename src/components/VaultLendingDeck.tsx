import React, { useMemo, useState } from 'react';
import {
  Award,
  Code2,
  Cpu,
  ExternalLink,
  Landmark,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getXrplBridge } from '../services/xrplBridge';
import { shortenAddress } from '../shared/xrplCodec';
import { useCommandStore } from '../store/useCommandStore';

type StudioTab = 'rewards' | 'hooks' | 'governance';

const REWARD_RATE_APY = 0.04; // Xahau target ~4% APY native Balance Rewards

export const VaultLendingDeck: React.FC = () => {
  const vaultStatus = useCommandStore((s) => s.vaultStatus);
  const selectedWalletId = useCommandStore((s) => s.selectedWalletId);
  const walletPortfolio = useCommandStore((s) => s.walletPortfolio);
  const openTxConfirmModal = useCommandStore((s) => s.openTxConfirmModal);
  const setActiveTab = useCommandStore((s) => s.setActiveTab);

  const activeAccount =
    vaultStatus.accounts.find((a) => a.id === selectedWalletId) ?? vaultStatus.accounts[0] ?? null;

  const [subTab, setSubTab] = useState<StudioTab>('rewards');

  // Balance Rewards Simulator State
  const [simBalanceXah, setSimBalanceXah] = useState('25000');
  const [simMonths, setSimMonths] = useState('12');
  const [simCompound, setSimCompound] = useState(true);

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
  const [inspectError, setInspectError] = useState<string | null>(null);

  // Governance / UNL Report State
  const [govLoading, setGovLoading] = useState(false);
  const [govReport, setGovReport] = useState<Record<string, unknown> | null>(null);
  const [govError, setGovError] = useState<string | null>(null);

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

  const handleInspectHooks = async () => {
    const account = (inspectAddr || activeAccount?.address || '').trim();
    if (!account) {
      setInspectError('Enter a Xahau classic r-address to inspect Hooks.');
      return;
    }
    setInspectLoading(true);
    setInspectError(null);
    setInspectResult(null);
    try {
      const bridge = getXrplBridge();
      const ns = inspectNamespace.trim();
      if (ns) {
        const res = await bridge.rpcRequest('account_namespace', {
          account,
          namespace_id: ns,
          ledger_index: 'validated',
        });
        setInspectResult(JSON.stringify(res.result ?? res, null, 2));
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
            Xahau Hooks, Balance Rewards &amp; Governance Studio
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Claim native ~4% APY XAH Balance Rewards (<code className="text-amber-300">ClaimReward</code>), invoke
            on-ledger Layer-1 WebAssembly Hooks (<code className="text-cyan-300">Invoke</code>), inspect{' '}
            <code className="text-cyan-300">account_namespace</code> state, and audit Xahau Governance{' '}
            <code className="text-emerald-300">UNLReport</code> status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {([
            { id: 'rewards', label: 'Balance Rewards (4% APY)', icon: Award },
            { id: 'hooks', label: 'Hooks & Invoke Studio', icon: Code2 },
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
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span>
            Hooks Installed:{' '}
            <strong className="text-cyan-300">{walletPortfolio?.hookCount ?? 0}</strong>
          </span>
          <span>
            Rewards Opt-In:{' '}
            <strong className={walletPortfolio?.rewardLgrFirst ? 'text-emerald-300' : 'text-amber-300'}>
              {walletPortfolio?.rewardLgrFirst ? `Active (Lgr #${walletPortfolio.rewardLgrFirst.toLocaleString()})` : 'Not Opted In'}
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

      {/* TAB 1: BALANCE REWARDS */}
      {subTab === 'rewards' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-6 hud-panel rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                Xahau Native Balance Rewards (`ClaimReward`)
              </h3>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 font-mono text-[10px] text-emerald-300">
                ~4% APY • ZERO LOCKUP
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Xahau rewards active accounts natively at the Layer-1 protocol level without staking lockups or
              custodial pools. Your first <code className="text-amber-300">ClaimReward</code> opts your account into
              the Reward Accumulator; subsequent claims (at least every ~30 days) mint your accrued XAH directly to
              your balance via the Genesis Mint Hook.
            </p>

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
                <div className="text-[10px] text-slate-500 uppercase">Last Claim Time</div>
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
                Opt In / Claim XAH Rewards (`ClaimReward`)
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
            <h3 className="text-sm font-semibold text-white">Balance Rewards Yield Simulator (~4% APY)</h3>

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

            <p className="text-[11px] text-slate-500">
              Note: Actual on-ledger reward rate is governed dynamically by Xahau&apos;s Governance Game (target 4%
              annualized). Claiming requires waiting the minimum reward delay (~30 days) between claims.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: HOOKS & INVOKE STUDIO */}
      {subTab === 'hooks' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Invoke Transaction Builder */}
          <div className="xl:col-span-6 hud-panel rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Play className="w-4 h-4 text-cyan-400" />
                Invoke Xahau Hook (`Invoke`)
              </h3>
              <span className="text-[10px] font-mono text-cyan-300">Layer-1 Smart Contract Call</span>
            </div>

            <p className="text-xs text-slate-400">
              Send a lightweight <code className="text-cyan-300">Invoke</code> transaction to trigger a Hook installed
              on a destination account (or your own account) with custom typed <code className="text-cyan-300">HookParameters</code> and optional hex <code className="text-cyan-300">Blob</code>.
            </p>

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
                Optional Hex Blob Payload
              </label>
              <input
                type="text"
                value={hookBlobHex}
                onChange={(e) => setHookBlobHex(e.target.value)}
                placeholder="e.g. 48454C4C4F (optional uppercase hex)"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400">HookParameters</span>
                <button
                  type="button"
                  onClick={() => setHookParams((p) => [...p, { name: '', value: '' }])}
                  className="flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
                >
                  <Plus className="w-3 h-3" /> Add Param
                </button>
              </div>

              {hookParams.map((hp, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={hp.name}
                    onChange={(e) =>
                      setHookParams((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                      )
                    }
                    placeholder="Param Name (UTF-8)"
                    className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                  />
                  <input
                    type="text"
                    value={hp.value}
                    onChange={(e) =>
                      setHookParams((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                      )
                    }
                    placeholder="Value (UTF-8 or hex)"
                    className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => setHookParams((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-slate-500 hover:text-rose-400"
                    title="Remove parameter"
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
              className="w-full py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 disabled:opacity-50"
            >
              Preview &amp; Sign Hook `Invoke` Transaction
            </button>
          </div>

          {/* On-Ledger Hook & Namespace State Inspector */}
          <div className="xl:col-span-6 hud-panel rounded-2xl p-4 space-y-3.5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-violet-400" />
              On-Ledger Hook &amp; Namespace State Inspector
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Account r-address
                </label>
                <input
                  type="text"
                  value={inspectAddr}
                  onChange={(e) => setInspectAddr(e.target.value)}
                  placeholder={activeAccount?.address || 'r...'}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-violet-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Hook Namespace ID (Optional 64-hex)
                </label>
                <input
                  type="text"
                  value={inspectNamespace}
                  onChange={(e) => setInspectNamespace(e.target.value)}
                  placeholder="Leave blank to list installed Hooks"
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-violet-400"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={inspectLoading}
                onClick={() => void handleInspectHooks()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-500/20 border border-violet-400/50 text-xs font-mono text-violet-100 hover:bg-violet-500/30 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${inspectLoading ? 'animate-spin' : ''}`} />
                {inspectNamespace.trim() ? 'Query account_namespace' : 'Inspect Installed Hooks'}
              </button>
              <a
                href="https://hooks-builder.xrpl.org/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-300 hover:text-cyan-300"
              >
                Hooks Builder IDE <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {inspectError && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300">
                {inspectError}
              </div>
            )}

            <pre className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 text-[11px] font-mono text-cyan-200 max-h-72 overflow-auto">
              {inspectResult ??
                '// Click "Inspect Installed Hooks" to query Hook objects, HookNamespaces, and Reward fields live from xahaud.'}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 3: GOVERNANCE & UNL REPORT */}
      {subTab === 'governance' && (
        <div className="hud-panel rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Landmark className="w-4 h-4 text-emerald-400" />
                Xahau Governance Game &amp; Live `unl_report`
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Query the connected <code className="text-emerald-300">xahaud</code> node for live active UNL
                validator reports, governance seats, and network consensus parameters.
              </p>
            </div>
            <button
              type="button"
              disabled={govLoading}
              onClick={() => void handleFetchGovernance()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs font-mono text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${govLoading ? 'animate-spin' : ''}`} />
              Poll Live Governance / UNL Report
            </button>
          </div>

          {govError && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs font-mono text-amber-200">
              {govError}
            </div>
          )}

          <pre className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 text-[11px] font-mono text-emerald-200 max-h-96 overflow-auto">
            {govReport
              ? JSON.stringify(govReport, null, 2)
              : '// Click "Poll Live Governance / UNL Report" to inspect active Xahau UNLReport validators and ledger governance parameters.'}
          </pre>
        </div>
      )}
    </div>
  );
};
