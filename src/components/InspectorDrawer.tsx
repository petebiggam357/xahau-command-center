import React, { useMemo, useState } from 'react';
import { BellPlus, BookPlus, Code2, Cpu, ExternalLink, Loader2, MessageSquareText, Send, Share2, Tag, X } from 'lucide-react';
import { decodeXrplMemos, resolveAddressLabel } from '../shared/betaUtils';
import { buildAccountFlowGraph } from '../shared/v024Utils';
import { buildExternalExplorerUrls } from '../shared/v027Utils';
import { decodeHookExecutions, decodeObjectRemarks } from '../shared/xahauUtils';
import { decodeBurn2MintImport } from '../shared/v004Utils';
import { formatCompactNumber, shortenAddress } from '../shared/xrplCodec';
import { useCommandStore } from '../store/useCommandStore';

export const InspectorDrawer: React.FC = () => {
  const inspectorOpen = useCommandStore((s) => s.inspectorOpen);
  const inspectorLoading = useCommandStore((s) => s.inspectorLoading);
  const inspectorResult = useCommandStore((s) => s.inspectorResult);
  const closeInspector = useCommandStore((s) => s.closeInspector);
  const inspectQuery = useCommandStore((s) => s.inspectQuery);
  const addWatchlistEntry = useCommandStore((s) => s.addWatchlistEntry);
  const addContact = useCommandStore((s) => s.addContact);
  const contacts = useCommandStore((s) => s.contacts);
  const vaultAccounts = useCommandStore((s) => s.vaultStatus.accounts);
  const networkId = useCommandStore((s) => s.streamStatus.networkId);
  const handoffToWallet = useCommandStore((s) => s.handoffToWallet);

  const [showRaw, setShowRaw] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const decodedMemos = useMemo(
    () => (inspectorResult?.kind === 'transaction' ? decodeXrplMemos(inspectorResult.raw) : []),
    [inspectorResult]
  );

  const hookTrace = useMemo(
    () => (inspectorResult?.kind === 'transaction' ? decodeHookExecutions(inspectorResult.raw) : null),
    [inspectorResult]
  );

  const decodedRemarks = useMemo(
    () => (inspectorResult && inspectorResult.kind !== 'error' ? decodeObjectRemarks(inspectorResult.raw) : []),
    [inspectorResult]
  );

  const importProof = useMemo(() => {
    if (inspectorResult?.kind !== 'transaction' || !inspectorResult.raw || typeof inspectorResult.raw !== 'object') {
      return null;
    }
    const rawObj = inspectorResult.raw as Record<string, unknown>;
    if (rawObj.TransactionType !== 'Import') return null;
    return decodeBurn2MintImport(rawObj);
  }, [inspectorResult]);

  const resolvedLabel = useMemo(
    () =>
      inspectorResult?.kind === 'account'
        ? resolveAddressLabel(inspectorResult.query, contacts, vaultAccounts)
        : null,
    [inspectorResult, contacts, vaultAccounts]
  );

  const flowGraph = useMemo(() => {
    if (inspectorResult?.kind !== 'account' || !inspectorResult.transactions?.length) {
      return null;
    }
    const graph = buildAccountFlowGraph(inspectorResult.query, inspectorResult.transactions, 8);
    return graph.edges.length > 0 ? graph : null;
  }, [inspectorResult]);

  if (!inspectorOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full max-w-xl bg-panel/98 backdrop-blur-xl border-l border-cyan-400/30 shadow-2xl flex flex-col">
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800">
        <div className="min-w-0">
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-400">
            On-Ledger Deep Inspector
          </div>
          <h3 className="text-sm font-mono font-bold text-white truncate flex items-center gap-2">
            <span className="truncate">
              {inspectorLoading ? 'Querying Xahau Node…' : inspectorResult?.title ?? 'Inspector'}
            </span>
            {resolvedLabel && (
              <span className="shrink-0 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-mono text-emerald-200">
                {resolvedLabel.label}
              </span>
            )}
          </h3>
          {inspectorResult?.subtitle && (
            <div className="text-[11px] font-mono text-slate-400 truncate">
              {inspectorResult.subtitle}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {inspectorResult?.kind === 'account' && (
            <>
              <button
                type="button"
                onClick={() =>
                  handoffToWallet({
                    subTab: 'send-trust',
                    sendDest: inspectorResult.query,
                  })
                }
                className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-xs font-mono text-cyan-200 hover:bg-cyan-500/30"
                title="Send XAH or token to this address in Wallets & DeFi"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
              <button
                type="button"
                onClick={() => {
                  addContact({
                    label: inspectorResult.flags?.domain ?? shortenAddress(inspectorResult.query),
                    address: inspectorResult.query,
                    category: 'other',
                    requireTag: Boolean(inspectorResult.flags?.requireDestTag),
                  });
                  setSavedNotice('Saved to Address Book');
                  setTimeout(() => setSavedNotice(null), 2200);
                }}
                className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs font-mono text-emerald-200 hover:bg-emerald-500/25"
                title="Save account to Address Book"
              >
                <BookPlus className="w-3.5 h-3.5" />
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  addWatchlistEntry({
                    label: inspectorResult.flags?.domain ?? shortenAddress(inspectorResult.query),
                    type: 'account',
                    target: inspectorResult.query,
                    notifyOs: true,
                  });
                  setSavedNotice('Added to Watchlist');
                  setTimeout(() => setSavedNotice(null), 2200);
                }}
                className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-xs font-mono text-cyan-200 hover:bg-cyan-500/25"
              >
                <BellPlus className="w-3.5 h-3.5" />
                Watch
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowRaw((v) => !v)}
            className={`p-1.5 rounded-lg border ${
              showRaw
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title="Toggle raw JSON"
          >
            <Code2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={closeInspector}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {savedNotice && (
          <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-3 py-1.5 text-xs font-mono text-emerald-200">
            {savedNotice}
          </div>
        )}
        {inspectorLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-cyan-300 font-mono text-xs gap-2">
            <Loader2 className="w-6 h-6 animate-spin" />
            Fetching validated ledger state...
          </div>
        ) : inspectorResult ? (
          <>
            {inspectorResult.kind !== 'error' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {buildExternalExplorerUrls(networkId, inspectorResult.kind, inspectorResult.query).map((ext) => (
                  <a
                    key={ext.url}
                    href={ext.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-cyan-400/50 text-[10px] font-mono text-slate-300 hover:text-cyan-200"
                  >
                    <ExternalLink className="w-3 h-3" />
                    {ext.label}
                  </a>
                ))}
              </div>
            )}

            {inspectorResult.summary.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {inspectorResult.summary.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 font-mono"
                  >
                    <div className="text-[10px] uppercase text-slate-500">{item.label}</div>
                    <div
                      className={`text-xs font-semibold mt-0.5 break-all ${
                        item.tone === 'cyan'
                          ? 'text-cyan-300'
                          : item.tone === 'mint'
                            ? 'text-emerald-300'
                            : item.tone === 'amber'
                              ? 'text-amber-300'
                              : item.tone === 'rose'
                                ? 'text-rose-300'
                                : 'text-slate-200'
                      }`}
                    >
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {importProof && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/40 p-3 space-y-1.5 font-mono text-[11px]">
                <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                  Xahau Burn2Mint (`Import` / tt=97) Proof
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-200">
                  <div>Blob Size: <span className="text-white">{importProof.blobByteLength.toLocaleString()} bytes</span></div>
                  {importProof.importVlSequence !== null && (
                    <div>VL Seq: <span className="text-amber-300">{importProof.importVlSequence}</span></div>
                  )}
                  {importProof.mintedXahDisplay && (
                    <div>Amount: <span className="text-emerald-300">{importProof.mintedXahDisplay}</span></div>
                  )}
                </div>
                {importProof.blobPreviewHex && (
                  <div className="text-[10px] text-slate-400 break-all">{importProof.blobPreviewHex}</div>
                )}
              </div>
            )}

            {decodedRemarks.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-amber-300">
                  <Tag className="w-3.5 h-3.5" />
                  XLS-56 On-Ledger Remarks ({decodedRemarks.length})
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                  {decodedRemarks.map((rmk, idx) => (
                    <div
                      key={`${rmk.nameHex}-${idx}`}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/35 text-amber-100 flex items-center gap-1.5"
                    >
                      <span className="text-amber-300 font-semibold">{rmk.name}:</span>
                      <span className="text-slate-100">{rmk.value || '(empty)'}</span>
                      {rmk.immutable && (
                        <span className="px-1 rounded bg-slate-900 border border-amber-400/40 text-[9px] text-amber-300">
                          IMMUTABLE
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {hookTrace && (hookTrace.executions.length > 0 || hookTrace.emitDetails) && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-amber-300">
                  <Cpu className="w-3.5 h-3.5" />
                  Xahau Layer-1 Hook Execution Trace ({hookTrace.executions.length})
                </div>

                {/* Interactive SVG Hook Execution Flow Diagram */}
                {hookTrace.executions.length > 0 && (
                  <svg
                    viewBox="0 0 420 94"
                    className="w-full h-24 rounded-xl bg-slate-950 border border-amber-400/25"
                  >
                    <line x1="88" y1="47" x2="152" y2="47" stroke="#fbbf24" strokeWidth="2" />
                    <line
                      x1="268"
                      y1="47"
                      x2="330"
                      y2="47"
                      stroke={hookTrace.executions.some((e) => e.resultLabel === 'ROLLBACK') ? '#fb7185' : '#34d399'}
                      strokeWidth="2"
                    />
                    <rect x="10" y="24" width="78" height="46" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
                    <text x="49" y="44" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontFamily="monospace" fontWeight="bold">
                      {hookTrace.emitDetails ? 'EMITTED TX' : 'TRIGGER TX'}
                    </text>
                    <text x="49" y="58" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                      {shortenAddress(inspectorResult.query, 4, 4)}
                    </text>

                    <rect x="152" y="18" width="116" height="58" rx="8" fill="#181207" stroke="#fbbf24" strokeWidth="1.8" />
                    <text x="210" y="39" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                      WASM HOOK ×{hookTrace.executions.length}
                    </text>
                    <text x="210" y="53" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
                      {hookTrace.executions.reduce((s, e) => s + (Number(e.instructionCount) || 0), 0)} instr
                    </text>
                    <text x="210" y="66" textAnchor="middle" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">
                      {hookTrace.executions.reduce((s, e) => s + e.stateChangeCount, 0)} state Δ •{' '}
                      {hookTrace.executions.reduce((s, e) => s + e.emitCount, 0)} emit
                    </text>

                    <rect
                      x="330"
                      y="24"
                      width="80"
                      height="46"
                      rx="8"
                      fill="#0f172a"
                      stroke={hookTrace.executions.some((e) => e.resultLabel === 'ROLLBACK') ? '#fb7185' : '#34d399'}
                      strokeWidth="1.5"
                    />
                    <text
                      x="370"
                      y="44"
                      textAnchor="middle"
                      fill={hookTrace.executions.some((e) => e.resultLabel === 'ROLLBACK') ? '#fda4af' : '#6ee7b7'}
                      fontSize="9.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {hookTrace.executions.some((e) => e.resultLabel === 'ROLLBACK') ? 'ROLLBACK' : 'ACCEPT'}
                    </text>
                    <text x="370" y="58" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                      {hookTrace.executions.reduce((s, e) => s + e.emitCount, 0) > 0 ? '+ Emitted Tx' : 'L1 Final'}
                    </text>
                  </svg>
                )}

                {hookTrace.emitDetails && (
                  <div className="rounded-xl bg-violet-500/10 border border-violet-400/35 p-2.5 font-mono text-xs space-y-1">
                    <div className="text-[10px] uppercase text-violet-300 font-semibold">
                      Emitted Transaction (`EmitDetails`)
                    </div>
                    {hookTrace.emitDetails.emitParentTxnId && (
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-400">Parent Tx:</span>
                        <button
                          type="button"
                          onClick={() => void inspectQuery(hookTrace.emitDetails!.emitParentTxnId!)}
                          className="text-cyan-300 hover:underline truncate max-w-[260px]"
                        >
                          {shortenAddress(hookTrace.emitDetails.emitParentTxnId, 12, 8)}
                        </button>
                      </div>
                    )}
                    {hookTrace.emitDetails.emitHookHash && (
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-400">Emitting Hook:</span>
                        <span className="text-slate-200 truncate max-w-[260px]">
                          {shortenAddress(hookTrace.emitDetails.emitHookHash, 10, 8)}
                        </span>
                      </div>
                    )}
                    {hookTrace.emitDetails.emitBurden && (
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-400">Emit Burden:</span>
                        <span className="text-amber-300">{hookTrace.emitDetails.emitBurden}</span>
                      </div>
                    )}
                  </div>
                )}

                {hookTrace.executions.map((exec, idx) => (
                  <div
                    key={`${exec.hookHash}-${idx}`}
                    className={`rounded-xl border p-2.5 font-mono text-xs space-y-1 ${
                      exec.resultLabel === 'ACCEPT'
                        ? 'bg-emerald-500/10 border-emerald-400/35'
                        : exec.resultLabel === 'ROLLBACK'
                          ? 'bg-rose-500/10 border-rose-400/35'
                          : 'bg-amber-500/10 border-amber-400/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          exec.resultLabel === 'ACCEPT'
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : exec.resultLabel === 'ROLLBACK'
                              ? 'bg-rose-500/20 text-rose-200'
                              : 'bg-amber-500/20 text-amber-200'
                        }`}
                      >
                        {exec.resultLabel} (Result {exec.resultCode} • Code {exec.returnCode})
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {exec.instructionCount} instr • {exec.emitCount} emit • {exec.stateChangeCount} state Δ
                      </span>
                    </div>
                    {exec.returnString && (
                      <div className="text-slate-100 break-words">
                        Return: &ldquo;{exec.returnString}&rdquo;
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <button
                        type="button"
                        onClick={() => exec.hookAccount && void inspectQuery(exec.hookAccount)}
                        className="text-cyan-300 hover:underline"
                      >
                        Hook Account: {shortenAddress(exec.hookAccount, 8, 5)}
                      </button>
                      <span title={exec.hookHash}>Hash: {shortenAddress(exec.hookHash, 8, 6)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {decodedMemos.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-cyan-300">
                  <MessageSquareText className="w-3.5 h-3.5" />
                  Decoded UTF-8 Transaction Memos ({decodedMemos.length})
                </div>
                <div className="space-y-1.5">
                  {decodedMemos.map((m, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-cyan-500/5 border border-cyan-400/25 p-2.5 font-mono text-xs space-y-0.5"
                    >
                      {m.type && <div className="text-[10px] text-cyan-300">Type: {m.type}</div>}
                      {m.data && <div className="text-slate-100 break-words">{m.data}</div>}
                      {m.format && <div className="text-[10px] text-slate-500">Format: {m.format}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {inspectorResult.flags && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">AccountRoot Flags</div>
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                    Blackholed: {inspectorResult.flags.blackholed ? 'YES' : 'NO'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                    GlobalFreeze: {inspectorResult.flags.globalFreeze ? 'ON' : 'OFF'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                    NoFreeze: {inspectorResult.flags.noFreeze ? 'ON' : 'OFF'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                    Clawback: {inspectorResult.flags.allowClawback ? 'ON' : 'OFF'}
                  </span>
                </div>
              </div>
            )}

            {inspectorResult.trustlines && inspectorResult.trustlines.length > 0 && (
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400 mb-2">
                  TrustLines ({inspectorResult.trustlines.length})
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {inspectorResult.trustlines.map((tl, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-950/75 border border-slate-800 font-mono text-xs"
                    >
                      <div>
                        <span className="text-emerald-300 font-bold">{tl.currency}</span>
                        <button
                          type="button"
                          onClick={() => void inspectQuery(tl.account)}
                          className="ml-2 text-[10px] text-slate-400 hover:text-cyan-300"
                        >
                          {shortenAddress(tl.account, 6, 4)}
                        </button>
                      </div>
                      <span className="text-slate-200 tabular-nums">{tl.balance}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {flowGraph && (
              <div className="rounded-xl bg-slate-950/80 border border-cyan-400/25 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-cyan-300">
                    <Share2 className="w-3.5 h-3.5" />
                    Account Fund-Flow Graph (Click node to hop)
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    <span className="text-emerald-300">In {formatCompactNumber(flowGraph.totalInboundXrp)}</span> •{' '}
                    <span className="text-cyan-300">Out {formatCompactNumber(flowGraph.totalOutboundXrp)} XAH</span>
                  </div>
                </div>

                <svg viewBox="0 0 420 220" className="w-full h-52 rounded-lg bg-slate-950 border border-slate-800/80">
                  {flowGraph.edges.map((edge, idx) => {
                    const angle = (idx / flowGraph.edges.length) * Math.PI * 2 - Math.PI / 2;
                    const cx = 210;
                    const cy = 110;
                    const rx = 148;
                    const ry = 78;
                    const nx = cx + Math.cos(angle) * rx;
                    const ny = cy + Math.sin(angle) * ry;
                    const weight =
                      flowGraph.maxEdgeVolumeXrp > 0
                        ? 1.2 + (edge.totalVolumeXrp / flowGraph.maxEdgeVolumeXrp) * 3.5
                        : 1.5;
                    const stroke =
                      edge.direction === 'in'
                        ? '#34d399'
                        : edge.direction === 'out'
                          ? '#22d3ee'
                          : '#a78bfa';
                    const cpLabel =
                      resolveAddressLabel(edge.counterparty, contacts, vaultAccounts)?.label ??
                      shortenAddress(edge.counterparty, 5, 4);

                    return (
                      <g
                        key={edge.counterparty}
                        onClick={() => void inspectQuery(edge.counterparty)}
                        className="cursor-pointer group"
                      >
                        <line
                          x1={cx}
                          y1={cy}
                          x2={nx}
                          y2={ny}
                          stroke={stroke}
                          strokeOpacity={0.65}
                          strokeWidth={weight}
                        />
                        <circle
                          cx={nx}
                          cy={ny}
                          r={14}
                          fill="#0f172a"
                          stroke={stroke}
                          strokeWidth={1.6}
                        />
                        <text
                          x={nx}
                          y={ny + 3}
                          textAnchor="middle"
                          fontSize="8"
                          fill="#e2e8f0"
                          fontFamily="monospace"
                        >
                          {edge.txCount}tx
                        </text>
                        <text
                          x={nx}
                          y={ny + 24}
                          textAnchor="middle"
                          fontSize="8.5"
                          fill="#94a3b8"
                          fontFamily="monospace"
                        >
                          {cpLabel.slice(0, 14)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Center Inspected Account Node */}
                  <circle cx={210} cy={110} r={22} fill="#082f49" stroke="#22d3ee" strokeWidth={2} />
                  <text
                    x={210}
                    y={108}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="bold"
                    fill="#67e8f9"
                    fontFamily="monospace"
                  >
                    CENTER
                  </text>
                  <text
                    x={210}
                    y={119}
                    textAnchor="middle"
                    fontSize="7"
                    fill="#cbd5e1"
                    fontFamily="monospace"
                  >
                    {shortenAddress(flowGraph.centerAccount, 4, 3)}
                  </text>
                </svg>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span className="text-emerald-300">● Inbound</span>
                  <span className="text-cyan-300">● Outbound</span>
                  <span className="text-violet-300">● Bidirectional</span>
                </div>
              </div>
            )}

            {inspectorResult.transactions && inspectorResult.transactions.length > 0 && (
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400 mb-2">
                  Transactions ({inspectorResult.transactions.length})
                </div>
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {inspectorResult.transactions.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => void inspectQuery(tx.hash)}
                      className="w-full text-left flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-950/75 border border-slate-800 hover:border-cyan-400/50 font-mono text-xs"
                    >
                      <span className="text-slate-200">{tx.txType}</span>
                      <span className="text-cyan-300 tabular-nums">{tx.amountDisplay}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showRaw && (
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400 mb-1.5">Raw JSON</div>
                <pre className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-[11px] font-mono text-cyan-100 overflow-x-auto max-h-80">
                  {JSON.stringify(inspectorResult.raw, null, 2)}
                </pre>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
};
