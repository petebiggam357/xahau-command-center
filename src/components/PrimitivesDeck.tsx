import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Copy,
  FileCode2,
  Layers,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
} from 'lucide-react';
import { getXrplBridge } from '../services/xrplBridge';
import { generateXrpLedgerToml, validateXrpLedgerToml } from '../shared/studioUtils';
import type { AssetSpec } from '../shared/types';
import { decodeBurn2MintImport } from '../shared/v004Utils';
import { shortenAddress } from '../shared/xrplCodec';
import { useCommandStore } from '../store/useCommandStore';

type PrimTab = 'remit' | 'remarks' | 'import' | 'clawback' | 'toml';

export const PrimitivesDeck: React.FC = () => {
  const vaultStatus = useCommandStore((s) => s.vaultStatus);
  const selectedWalletId = useCommandStore((s) => s.selectedWalletId);
  const streamStatus = useCommandStore((s) => s.streamStatus);
  const openTxConfirmModal = useCommandStore((s) => s.openTxConfirmModal);
  const setActiveTab = useCommandStore((s) => s.setActiveTab);

  const activeAccount =
    vaultStatus.accounts.find((a) => a.id === selectedWalletId) ?? vaultStatus.accounts[0] ?? null;

  const [subTab, setSubTab] = useState<PrimTab>('remit');

  // XLS-55 Remit State
  const [remitDest, setRemitDest] = useState('');
  const [remitInform, setRemitInform] = useState('');
  const [remitMemo, setRemitMemo] = useState('');
  const [remitAssets, setRemitAssets] = useState<AssetSpec[]>([
    { currency: 'XAH', value: '5' },
  ]);

  // XLS-56 SetRemarks State
  const [remarkObjectId, setRemarkObjectId] = useState('');
  // Burn2Mint Import (tt=97) Proof Decoder State (v0.0.4-alpha)
  const [importBlobInput, setImportBlobInput] = useState('');
  const [importTxHash, setImportTxHash] = useState('');
  const [importTxLoading, setImportTxLoading] = useState(false);
  const [importTxRaw, setImportTxRaw] = useState<Record<string, unknown> | null>(null);
  const [importTxError, setImportTxError] = useState<string | null>(null);
  const importReport = useMemo(
    () => (importTxRaw ? decodeBurn2MintImport(importTxRaw) : importBlobInput.trim() ? decodeBurn2MintImport(importBlobInput) : null),
    [importTxRaw, importBlobInput]
  );
  const [remarkLoadingId, setRemarkLoadingId] = useState(false);
  const [remarkError, setRemarkError] = useState<string | null>(null);
  const [remarkRows, setRemarkRows] = useState<
    Array<{ name: string; value: string; immutable: boolean; remove: boolean }>
  >([{ name: 'invoice', value: 'INV-2026-001', immutable: false, remove: false }]);

  const handleLoadMyAccountObjectId = async () => {
    if (!activeAccount) return;
    setRemarkLoadingId(true);
    setRemarkError(null);
    try {
      const res = await getXrplBridge().rpcRequest('account_info', {
        account: activeAccount.address,
        ledger_index: 'validated',
      });
      const acctData = ((res.result as Record<string, unknown> | undefined)?.account_data ??
        {}) as Record<string, unknown>;
      const idx = typeof acctData.index === 'string' ? acctData.index : '';
      if (idx) {
        setRemarkObjectId(idx);
      } else {
        setRemarkError('AccountRoot index not returned (account may be unfunded).');
      }
    } catch (err) {
      setRemarkError(err instanceof Error ? err.message : 'Unable to fetch AccountRoot index');
    } finally {
      setRemarkLoadingId(false);
    }
  };

  // Clawback State
  const [clawCurrency, setClawCurrency] = useState('USD');
  const [clawHolder, setClawHolder] = useState('');
  const [clawValue, setClawValue] = useState('10');

  // xahau.toml State
  const [tomlDomain, setTomlDomain] = useState('example.org');
  const [tomlOrg, setTomlOrg] = useState('Xahau Project');
  const [tomlEmail, setTomlEmail] = useState('ops@example.org');
  const [tomlCurrency, setTomlCurrency] = useState('EVR');
  const [tomlCurrencyName, setTomlCurrencyName] = useState('Ecosystem Token');
  const [tomlValidatorKey, setTomlValidatorKey] = useState('');
  const [copiedToml, setCopiedToml] = useState(false);

  const generatedToml = useMemo(
    () =>
      generateXrpLedgerToml({
        domain: tomlDomain,
        orgName: tomlOrg,
        orgEmail: tomlEmail,
        issuerAddress: activeAccount?.address,
        validatorPubKey: tomlValidatorKey || undefined,
        network: streamStatus.networkId,
        currencyCode: tomlCurrency || undefined,
        currencyName: tomlCurrencyName || undefined,
      }),
    [
      tomlDomain,
      tomlOrg,
      tomlEmail,
      activeAccount?.address,
      tomlValidatorKey,
      streamStatus.networkId,
      tomlCurrency,
      tomlCurrencyName,
    ]
  );

  const tomlValidation = useMemo(() => validateXrpLedgerToml(generatedToml), [generatedToml]);

  return (
    <div className="space-y-4">
      <div className="hud-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-cyan-300">
            <Building2 className="w-4 h-4" />
            Xahau Protocol Primitives Studio
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Build native Xahau <code className="text-emerald-300">Remit</code> (XLS-55 atomic multi-asset push),
            manage issuer <code className="text-amber-300">AccountSet</code> flags &amp; regulated{' '}
            <code className="text-amber-300">Clawback</code>, and generate/anchor{' '}
            <code className="text-cyan-300">xahau.toml</code> domain verification.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            { id: 'remit', label: 'Remit Push (XLS-55)', icon: Send },
            { id: 'remarks', label: 'SetRemarks (XLS-56)', icon: Tag },
            { id: 'import', label: 'Burn2Mint (Import)', icon: Layers },
            { id: 'clawback', label: 'Issuer Flags & Clawback', icon: ShieldAlert },
            { id: 'toml', label: 'xahau.toml & Domain', icon: FileCode2 },
          ] as const).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono transition-colors ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                    : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="hud-panel rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2 text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Signing Account:</span>
          {activeAccount ? (
            <span className="text-white font-semibold">
              {activeAccount.label} ({shortenAddress(activeAccount.address, 8, 6)})
            </span>
          ) : (
            <span className="text-amber-300">No active wallet — unlock your vault in Wallets &amp; DeFi</span>
          )}
        </div>
        {!activeAccount && (
          <button
            type="button"
            onClick={() => setActiveTab('wallets')}
            className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200"
          >
            Open Wallets
          </button>
        )}
      </div>

      {subTab === 'remit' && (
        <div className="hud-panel rounded-2xl p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              Xahau Atomic Multi-Asset Push (`Remit` / XLS-55)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Push native XAH and multiple IOUs in a single atomic transaction — sender automatically funds missing
              destination account activation and trustline reserves so recipients never get stuck.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                Destination r-address *
              </label>
              <input
                type="text"
                value={remitDest}
                onChange={(e) => setRemitDest(e.target.value)}
                placeholder="r..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                Inform Hook Account (Optional)
              </label>
              <input
                type="text"
                value={remitInform}
                onChange={(e) => setRemitInform(e.target.value)}
                placeholder="r... (triggers third-party Hook)"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                Optional Memo
              </label>
              <input
                type="text"
                value={remitMemo}
                onChange={(e) => setRemitMemo(e.target.value)}
                placeholder="Batch payout / onboarding bundle"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400">
                Bundled Assets (`Amounts` Array)
              </span>
              <button
                type="button"
                onClick={() =>
                  setRemitAssets((prev) => [
                    ...prev,
                    { currency: 'EVR', issuer: 'rEvernodee8dJLaFsujS6q1EiXvZYmHXr8', value: '1' },
                  ])
                }
                className="flex items-center gap-1 text-xs font-mono text-emerald-300 hover:text-emerald-200"
              >
                <Plus className="w-3.5 h-3.5" /> Add Asset
              </button>
            </div>

            {remitAssets.map((a, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={a.currency}
                  onChange={(e) =>
                    setRemitAssets((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, currency: e.target.value } : item))
                    )
                  }
                  placeholder="XAH / EVR"
                  className="col-span-3 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-white"
                />
                <input
                  type="text"
                  value={a.value}
                  onChange={(e) =>
                    setRemitAssets((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                    )
                  }
                  placeholder="Amount"
                  className="col-span-3 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-white"
                />
                <input
                  type="text"
                  disabled={a.currency.trim().toUpperCase() === 'XAH'}
                  value={a.currency.trim().toUpperCase() === 'XAH' ? '(Native XAH)' : a.issuer ?? ''}
                  onChange={(e) =>
                    setRemitAssets((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, issuer: e.target.value } : item))
                    )
                  }
                  placeholder="Issuer r-address"
                  className="col-span-5 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-white disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setRemitAssets((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center p-1.5 text-slate-500 hover:text-rose-400"
                  title="Remove asset"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={
              !activeAccount ||
              activeAccount.kind === 'watch-only' ||
              !remitDest.trim() ||
              remitAssets.length === 0
            }
            onClick={() =>
              activeAccount &&
              void openTxConfirmModal(activeAccount.id, {
                kind: 'Remit',
                account: activeAccount.address,
                destination: remitDest.trim(),
                amounts: remitAssets.map((a) => ({
                  currency: a.currency.trim(),
                  value: a.value.trim(),
                  ...(a.currency.trim().toUpperCase() === 'XAH' ? {} : { issuer: a.issuer?.trim() }),
                })),
                inform: remitInform.trim() || undefined,
                memoText: remitMemo.trim() || undefined,
              })
            }
            className="px-5 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-50"
          >
            Preview &amp; Sign Atomic `Remit` Transaction
          </button>
        </div>
      )}

      {subTab === 'clawback' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-6 hud-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">1-Click Issuer `AccountSet` Compliance Flags</h3>
            <p className="text-xs text-slate-400">
              Configure standard Xahau issuer account flags via <code className="text-cyan-300">AccountSet</code>.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { label: 'Enable DefaultRipple (asf=8)', patch: { enableDefaultRipple: true }, desc: 'Required for transferable IOUs' },
                { label: 'Require Dest Tag (asf=1)', patch: { enableRequireDest: true }, desc: 'Blocks untagged deposits' },
                { label: 'Allow Clawback (asf=16)', patch: { enableAllowClawback: true }, desc: 'Must enable before issuing' },
                { label: 'Permanent NoFreeze (asf=6)', patch: { enableNoFreeze: true }, desc: 'Irreversibly disables freeze' },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                  onClick={() =>
                    activeAccount &&
                    void openTxConfirmModal(activeAccount.id, {
                      kind: 'AccountSet',
                      account: activeAccount.address,
                      ...btn.patch,
                    })
                  }
                  className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-cyan-400/50 text-left disabled:opacity-50"
                >
                  <div className="text-xs font-mono font-semibold text-cyan-200">{btn.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{btn.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="xl:col-span-6 hud-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Regulated Issuer `Clawback`</h3>
            <p className="text-xs text-slate-400">
              Reclaim issued IOU tokens from a holder account (only valid if{' '}
              <code className="text-amber-300">lsfAllowTrustLineClawback</code> was enabled prior to issuance).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={clawCurrency}
                onChange={(e) => setClawCurrency(e.target.value)}
                placeholder="Currency (e.g. USD)"
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
              <input
                type="text"
                value={clawValue}
                onChange={(e) => setClawValue(e.target.value)}
                placeholder="Amount"
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
              <input
                type="text"
                value={clawHolder}
                onChange={(e) => setClawHolder(e.target.value)}
                placeholder="Holder r-address"
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <button
              type="button"
              disabled={!activeAccount || activeAccount.kind === 'watch-only' || !clawHolder.trim()}
              onClick={() =>
                activeAccount &&
                void openTxConfirmModal(activeAccount.id, {
                  kind: 'Clawback',
                  account: activeAccount.address,
                  currency: clawCurrency.trim(),
                  holder: clawHolder.trim(),
                  value: clawValue.trim(),
                })
              }
              className="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
            >
              Preview &amp; Sign `Clawback`
            </button>
          </div>
        </div>
      )}

      {subTab === 'toml' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-5 hud-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Generate `/.well-known/xahau.toml`</h3>
            <div className="space-y-2.5 text-xs">
              <input
                type="text"
                value={tomlDomain}
                onChange={(e) => setTomlDomain(e.target.value)}
                placeholder="Domain (e.g. yourproject.org)"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 font-mono text-white"
              />
              <input
                type="text"
                value={tomlOrg}
                onChange={(e) => setTomlOrg(e.target.value)}
                placeholder="Organization Name"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 font-mono text-white"
              />
              <input
                type="text"
                value={tomlEmail}
                onChange={(e) => setTomlEmail(e.target.value)}
                placeholder="Contact Email"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 font-mono text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={tomlCurrency}
                  onChange={(e) => setTomlCurrency(e.target.value)}
                  placeholder="Currency Code"
                  className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 font-mono text-white"
                />
                <input
                  type="text"
                  value={tomlCurrencyName}
                  onChange={(e) => setTomlCurrencyName(e.target.value)}
                  placeholder="Token Display Name"
                  className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 font-mono text-white"
                />
              </div>
              <input
                type="text"
                value={tomlValidatorKey}
                onChange={(e) => setTomlValidatorKey(e.target.value)}
                placeholder="Optional Validator PubKey (nHU...)"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 font-mono text-white"
              />
            </div>

            <button
              type="button"
              disabled={!activeAccount || activeAccount.kind === 'watch-only' || !tomlDomain.trim()}
              onClick={() =>
                activeAccount &&
                void openTxConfirmModal(activeAccount.id, {
                  kind: 'AccountSet',
                  account: activeAccount.address,
                  domain: tomlDomain.trim(),
                })
              }
              className="w-full py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 disabled:opacity-50"
            >
              Anchor Domain On-Ledger via `AccountSet`
            </button>
          </div>

          <div className="xl:col-span-7 hud-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono">
                <CheckCircle2 className={`w-4 h-4 ${tomlValidation.valid ? 'text-emerald-400' : 'text-amber-400'}`} />
                <span className={tomlValidation.valid ? 'text-emerald-300' : 'text-amber-300'}>
                  {tomlValidation.valid
                    ? `Valid TOML (${tomlValidation.sectionsFound.join(', ')})`
                    : `${tomlValidation.issues.length} issue(s)`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(generatedToml);
                  setCopiedToml(true);
                  setTimeout(() => setCopiedToml(false), 1500);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-slate-200 hover:border-cyan-400"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedToml ? 'Copied!' : 'Copy xahau.toml'}
              </button>
            </div>
            <pre className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 text-[11px] font-mono text-cyan-200 overflow-auto max-h-80">
              {generatedToml}
            </pre>
          </div>
        </div>
      )}

      {/* TAB: XLS-56 SETREMARKS */}
      {subTab === 'remarks' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 hud-panel rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-amber-400" />
                Attach On-Ledger Object Metadata (`SetRemarks` / XLS-56)
              </h3>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 font-mono text-[10px] text-amber-200">
                XAHAU EXCLUSIVE
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-mono uppercase text-slate-400">
                  Target Ledger `ObjectID` (64-Hex Index of Account, URIToken, TrustLine, Offer or Escrow)
                </label>
                <button
                  type="button"
                  disabled={!activeAccount || remarkLoadingId}
                  onClick={() => void handleLoadMyAccountObjectId()}
                  className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300 hover:underline disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${remarkLoadingId ? 'animate-spin' : ''}`} />
                  Load My AccountRoot ID
                </button>
              </div>
              <input
                type="text"
                value={remarkObjectId}
                onChange={(e) => setRemarkObjectId(e.target.value)}
                placeholder="64-character uppercase hex ObjectID…"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-amber-100 focus:outline-none focus:border-amber-400"
              />
              {remarkError && (
                <div className="text-[11px] font-mono text-rose-300">{remarkError}</div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400">
                  Remarks Key-Value Entries ({remarkRows.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setRemarkRows((p) => [...p, { name: '', value: '', immutable: false, remove: false }])
                  }
                  className="flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-cyan-200"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Remark
                </button>
              </div>

              {remarkRows.map((row, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2 font-mono text-xs"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        setRemarkRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                        )
                      }
                      placeholder="RemarkName (e.g. invoice, tier, provenance)"
                      className="w-2/5 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white"
                    />
                    <input
                      type="text"
                      disabled={row.remove}
                      value={row.value}
                      onChange={(e) =>
                        setRemarkRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r))
                        )
                      }
                      placeholder={row.remove ? '(Will delete remark)' : 'RemarkValue (UTF-8)'}
                      className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white disabled:opacity-40"
                    />
                    <button
                      type="button"
                      onClick={() => setRemarkRows((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-4 text-[10px] text-slate-400">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={row.immutable}
                        onChange={(e) =>
                          setRemarkRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, immutable: e.target.checked } : r))
                          )
                        }
                      />
                      tfImmutable (Permanent — cannot be edited or deleted)
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={row.remove}
                        onChange={(e) =>
                          setRemarkRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, remove: e.target.checked } : r))
                          )
                        }
                      />
                      Delete Mutable Remark
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={
                !activeAccount ||
                activeAccount.kind === 'watch-only' ||
                remarkObjectId.trim().length < 64
              }
              onClick={() =>
                activeAccount &&
                void openTxConfirmModal(activeAccount.id, {
                  kind: 'SetRemarks',
                  account: activeAccount.address,
                  objectId: remarkObjectId.trim(),
                  remarks: remarkRows
                    .filter((r) => r.name.trim().length > 0)
                    .map((r) => ({
                      name: r.name.trim(),
                      value: r.remove ? undefined : r.value,
                      immutable: r.immutable,
                      remove: r.remove,
                    })),
                })
              }
              className="w-full py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
            >
              Preview &amp; Sign `SetRemarks` (XLS-56)
            </button>
          </div>

          <div className="xl:col-span-5 hud-panel rounded-2xl p-4 space-y-3 text-xs text-slate-300">
            <h4 className="font-mono text-xs uppercase tracking-wider text-amber-300">
              What Can You Tag With XLS-56 Remarks?
            </h4>
            <ul className="space-y-2 list-disc list-inside text-slate-400 leading-relaxed">
              <li>
                <strong className="text-slate-200">AccountRoot:</strong> Attach verified role tags, treasury labels, or
                public metadata directly on your account.
              </li>
              <li>
                <strong className="text-slate-200">URITokens (XLS-35):</strong> Stamp immutable provenance, grading
                scores, or edition notes onto minted collectibles.
              </li>
              <li>
                <strong className="text-slate-200">TrustLines &amp; Escrows:</strong> Attach on-ledger invoice numbers
                or compliance statuses visible automatically in the Deep Inspector Drawer.
              </li>
            </ul>
          </div>
        </div>
      )}

      {subTab === 'import' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 hud-panel rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              Xahau Burn2Mint (`Import` / `tt = 97`) Proof &amp; Blob Inspector
            </h3>
            <p className="text-xs text-slate-400">
              Fetch any on-ledger Xahau <code className="text-amber-300">Import</code> transaction hash or paste a raw hex <code className="text-cyan-300">Blob</code> / XPOP proof to verify cross-chain Burn2Mint payload size, VL sequence, and decoded metadata.
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                value={importTxHash}
                onChange={(e) => setImportTxHash(e.target.value)}
                placeholder="Paste 64-char Xahau Import transaction hash…"
                className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
              <button
                type="button"
                disabled={importTxLoading || importTxHash.trim().length < 64}
                onClick={async () => {
                  setImportTxLoading(true);
                  setImportTxError(null);
                  try {
                    const res = (await getXrplBridge().rpcRequest('tx', {
                      transaction: importTxHash.trim().toUpperCase(),
                    })) as { result?: Record<string, unknown> };
                    if (!res?.result) throw new Error('Transaction not found on connected Xahau node');
                    setImportTxRaw(res.result);
                  } catch (err) {
                    setImportTxError(err instanceof Error ? err.message : 'Failed to fetch Import tx');
                    setImportTxRaw(null);
                  } finally {
                    setImportTxLoading(false);
                  }
                }}
                className="px-3.5 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-xs font-mono text-amber-200 hover:bg-amber-500/30 disabled:opacity-50"
              >
                {importTxLoading ? 'Fetching…' : 'Fetch Import Tx'}
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                Or Paste Raw `Blob` Hex Proof
              </label>
              <textarea
                rows={4}
                value={importBlobInput}
                onChange={(e) => {
                  setImportTxRaw(null);
                  setImportBlobInput(e.target.value);
                }}
                placeholder="Hex-encoded Burn2Mint XPOP Blob payload…"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
            </div>

            {importTxError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-mono text-rose-200">
                {importTxError}
              </div>
            )}
          </div>

          <div className="xl:col-span-5 hud-panel rounded-2xl p-5 space-y-3">
            <h4 className="font-mono text-xs uppercase tracking-wider text-cyan-300">
              Decoded Burn2Mint Proof Summary
            </h4>
            {importReport ? (
              <div className="space-y-2.5 text-xs font-mono">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5">
                    <div className="text-[10px] text-slate-500 uppercase">Import Tx</div>
                    <div className="text-emerald-300 font-bold mt-0.5">{importReport.isImportTx ? 'VALIDATED' : 'RAW BLOB'}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5">
                    <div className="text-[10px] text-slate-500 uppercase">Blob Size</div>
                    <div className="text-white font-bold mt-0.5">{importReport.blobByteLength.toLocaleString()} bytes</div>
                  </div>
                </div>
                {importReport.account && (
                  <div className="text-slate-300">Account: <span className="text-cyan-300">{importReport.account}</span></div>
                )}
                {importReport.importVlSequence !== null && (
                  <div className="text-slate-300">ImportVLSequence: <span className="text-amber-300">{importReport.importVlSequence}</span></div>
                )}
                {importReport.mintedXahDisplay && (
                  <div className="text-slate-300">Minted / Burn Fee: <span className="text-emerald-300">{importReport.mintedXahDisplay}</span></div>
                )}
                {importReport.hasEmbeddedJson && (
                  <div className="text-slate-300">
                    XPOP JSON Keys: <span className="text-cyan-200">{importReport.embeddedKeys.join(', ')}</span>
                  </div>
                )}
                {importReport.blobPreviewHex && (
                  <div className="rounded-lg bg-slate-950 border border-slate-800 p-2 text-[11px] text-slate-400 break-all">
                    {importReport.blobPreviewHex}
                  </div>
                )}
                {importReport.warnings.map((w, i) => (
                  <div key={i} className="text-amber-300 text-[11px]">⚠ {w}</div>
                ))}
              </div>
            ) : (
              <div className="text-xs font-mono text-slate-500">
                Fetch an `Import` tx hash or paste a hex `Blob` payload to inspect Burn2Mint proof fields.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
