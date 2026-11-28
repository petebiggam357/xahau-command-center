import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Image,
  Layers,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tag,
  XCircle,
} from 'lucide-react';
import { resolveSafeMediaUri } from '../shared/betaUtils';
import { shortenAddress } from '../shared/xrplCodec';
import { useCommandStore } from '../store/useCommandStore';

type UriTab = 'mint' | 'batch' | 'market' | 'playbook';

const XAHAU_URITOKEN_CHECKLIST = [
  {
    id: 'ipfs',
    title: 'Pin metadata & artwork to IPFS (or immutable HTTPS)',
    detail: 'URIToken URIs are immutable once minted (max 256 bytes UTF-8). Always pin CIDs before minting.',
  },
  {
    id: 'burnable',
    title: 'Decide on tfBurnable flag before minting',
    detail: 'Set tfBurnable (0x01) if you want the issuer to retain burn rights (e.g. redeemable event tickets or passes).',
  },
  {
    id: 'reserve',
    title: 'Fund 0.2 XAH owner reserve per URIToken',
    detail: 'Each XLS-35 URIToken is a single direct ledger object (0.2 XAH owner reserve), far simpler than legacy XLS-20 pages.',
  },
  {
    id: 'digest',
    title: 'Optional SHA-512Half Digest verification',
    detail: 'Attach a 64-hex SHA-512Half Digest to cryptographically bind off-chain JSON metadata to the on-ledger URIToken.',
  },
  {
    id: 'testnet',
    title: 'Dry-run on Xahau Testnet (NetworkID 21338) first',
    detail: 'Switch to Xahau Testnet, fund via the 1-click Xahau Testnet Faucet, and test mint + sell offer + buy end-to-end.',
  },
];

export const NftStudioDeck: React.FC = () => {
  const vaultStatus = useCommandStore((s) => s.vaultStatus);
  const selectedWalletId = useCommandStore((s) => s.selectedWalletId);
  const walletPortfolio = useCommandStore((s) => s.walletPortfolio);
  const openTxConfirmModal = useCommandStore((s) => s.openTxConfirmModal);
  const setActiveTab = useCommandStore((s) => s.setActiveTab);

  const activeAccount =
    vaultStatus.accounts.find((a) => a.id === selectedWalletId) ?? vaultStatus.accounts[0] ?? null;

  const [subTab, setSubTab] = useState<UriTab>('mint');

  const [uriText, setUriText] = useState('ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf4dfuylqabf3oclgtqy55fbzdi');
  const [burnable, setBurnable] = useState(true);
  const [digestHex, setDigestHex] = useState('');
  const [initialSaleXah, setInitialSaleXah] = useState('');
  const [initialBuyer, setInitialBuyer] = useState('');

  const [batchBaseUri, setBatchBaseUri] = useState('ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf4dfuylqabf3oclgtqy55fbzdi/');
  const [batchCount, setBatchCount] = useState('5');
  const [batchSuffix, setBatchSuffix] = useState('.json');
  const [batchBurnable, setBatchBurnable] = useState(true);
  const [batchCursor, setBatchCursor] = useState(0);

  const [marketTokenId, setMarketTokenId] = useState('');
  const [marketPriceXah, setMarketPriceXah] = useState('10');
  const [marketBuyerDest, setMarketBuyerDest] = useState('');
  const [buyTokenId, setBuyTokenId] = useState('');
  const [buyPriceXah, setBuyPriceXah] = useState('10');

  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  const uriBytes = useMemo(() => new TextEncoder().encode(uriText.trim()).length, [uriText]);
  const mediaPreview = useMemo(() => resolveSafeMediaUri(uriText.trim()), [uriText]);

  const batchItems = useMemo(() => {
    const count = Math.max(1, Math.min(100, Math.floor(Number(batchCount) || 1)));
    const base = batchBaseUri.trim();
    const suf = batchSuffix.trim();
    return Array.from({ length: count }, (_, idx) => `${base}${idx + 1}${suf}`);
  }, [batchBaseUri, batchCount, batchSuffix]);

  const batchReserveXah = (batchItems.length * 0.2).toFixed(2);
  const completedCount = XAHAU_URITOKEN_CHECKLIST.filter((c) => checkedSteps[c.id]).length;
  const ownedUriTokens = walletPortfolio?.nfts ?? [];

  return (
    <div className="space-y-4">
      <div className="hud-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-fuchsia-300">
            <Image className="w-4 h-4" />
            Xahau XLS-35 URIToken Studio &amp; Launchpad
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Mint, batch-launch, list, buy, and burn native Xahau <code className="text-fuchsia-300">URIToken</code>{' '}
            assets (<code className="text-cyan-300">URITokenMint</code>,{' '}
            <code className="text-cyan-300">URITokenCreateSellOffer</code>,{' '}
            <code className="text-cyan-300">URITokenBuy</code>,{' '}
            <code className="text-cyan-300">URITokenBurn</code>) with automatic{' '}
            <code className="text-amber-300">NetworkID</code> signing.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            { id: 'mint', label: '1-of-1 Mint', icon: Sparkles },
            { id: 'batch', label: 'Batch Minter', icon: Layers },
            { id: 'market', label: `Offers / Buy / Burn (${ownedUriTokens.length})`, icon: Tag },
            { id: 'playbook', label: `XLS-35 Checklist (${completedCount}/${XAHAU_URITOKEN_CHECKLIST.length})`, icon: CheckCircle2 },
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
                    ? 'bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-100'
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
          <span>Active Minter / Owner:</span>
          {activeAccount ? (
            <span className="text-white font-semibold">
              {activeAccount.label} ({shortenAddress(activeAccount.address, 8, 6)})
            </span>
          ) : (
            <span className="text-amber-300">Unlock your vault in Wallets &amp; DeFi to mint or trade URITokens</span>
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

      {subTab === 'mint' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 hud-panel rounded-2xl p-4 space-y-3.5">
            <h3 className="text-sm font-semibold text-white">Mint Single XLS-35 URIToken (`URITokenMint`)</h3>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-mono uppercase text-slate-400">
                  Metadata / Asset URI *
                </label>
                <span className={`text-[10px] font-mono ${uriBytes > 256 ? 'text-rose-400' : 'text-emerald-300'}`}>
                  {uriBytes} / 256 bytes
                </span>
              </div>
              <input
                type="text"
                value={uriText}
                onChange={(e) => setUriText(e.target.value)}
                placeholder="ipfs://... or https://..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-fuchsia-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Optional SHA-512Half Digest (64 hex)
                </label>
                <input
                  type="text"
                  value={digestHex}
                  onChange={(e) => setDigestHex(e.target.value)}
                  placeholder="Optional 64-char hex hash"
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Optional Instant List Price (XAH)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={initialSaleXah}
                  onChange={(e) => setInitialSaleXah(e.target.value)}
                  placeholder="Leave blank to keep unlisted"
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                />
              </div>
            </div>

            {initialSaleXah.trim() !== '' && Number(initialSaleXah) > 0 && (
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                  Restrict Initial Sale to Specific Buyer (Optional r-address)
                </label>
                <input
                  type="text"
                  value={initialBuyer}
                  onChange={(e) => setInitialBuyer(e.target.value)}
                  placeholder="r... (optional)"
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={burnable}
                onChange={(e) => setBurnable(e.target.checked)}
                className="rounded border-slate-600 bg-slate-900"
              />
              Enable <code className="text-fuchsia-300">tfBurnable</code> (allows issuer or owner to burn this URIToken later)
            </label>

            <button
              type="button"
              disabled={!activeAccount || activeAccount.kind === 'watch-only' || !uriText.trim() || uriBytes > 256}
              onClick={() =>
                activeAccount &&
                void openTxConfirmModal(activeAccount.id, {
                  kind: 'URITokenMint',
                  account: activeAccount.address,
                  uriText: uriText.trim(),
                  burnable,
                  digestHex: digestHex.trim() || undefined,
                  amountXah: initialSaleXah.trim() || undefined,
                  destination: initialBuyer.trim() || undefined,
                })
              }
              className="w-full py-2.5 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/60 text-xs font-semibold text-fuchsia-100 hover:bg-fuchsia-500/30 disabled:opacity-50"
            >
              Preview &amp; Mint XLS-35 URIToken (`URITokenMint`)
            </button>
          </div>

          <div className="xl:col-span-5 hud-panel rounded-2xl p-4 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
              On-Ledger URIToken Summary
            </div>
            <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 space-y-2.5 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Standard</span>
                <span className="text-fuchsia-300 font-semibold">Xahau XLS-35 URIToken</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Owner Reserve</span>
                <span className="text-white">0.2 XAH (1 ledger object)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Burnable</span>
                <span className={burnable ? 'text-emerald-300' : 'text-slate-400'}>
                  {burnable ? 'YES (tfBurnable)' : 'NO'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Resolved Gateway</span>
                <span className="text-cyan-300 truncate max-w-[200px]" title={mediaPreview.gatewayUrl}>
                  {mediaPreview.gatewayUrl ?? 'Custom / Unresolved'}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Unlike legacy XRPL XLS-20 NFTs, Xahau&apos;s XLS-35 URITokens store ownership and sell-offer price
              directly inside one compact ledger object — eliminating multi-offer clutter and simplifying atomic sales.
            </p>
          </div>
        </div>
      )}

      {subTab === 'batch' && (
        <div className="hud-panel rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">XLS-35 Collection Batch Minter</h3>
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 font-mono text-xs text-amber-200">
              Est. Reserve: {batchReserveXah} XAH ({batchItems.length} URITokens × 0.2 XAH)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Base URI Prefix</label>
              <input
                type="text"
                value={batchBaseUri}
                onChange={(e) => {
                  setBatchBaseUri(e.target.value);
                  setBatchCursor(0);
                }}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Count (1–100)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={batchCount}
                onChange={(e) => {
                  setBatchCount(e.target.value);
                  setBatchCursor(0);
                }}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Suffix</label>
              <input
                type="text"
                value={batchSuffix}
                onChange={(e) => setBatchSuffix(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={batchBurnable}
              onChange={(e) => setBatchBurnable(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900"
            />
            Mint collection items with <code className="text-fuchsia-300">tfBurnable</code>
          </label>

          <div className="max-h-48 overflow-y-auto rounded-xl bg-slate-950/80 border border-slate-800 divide-y divide-slate-800/70 font-mono text-[11px]">
            {batchItems.slice(0, 20).map((u, idx) => (
              <div
                key={u}
                className={`px-3 py-1.5 flex items-center justify-between ${
                  idx === batchCursor ? 'bg-fuchsia-500/10 text-fuchsia-200' : 'text-slate-400'
                }`}
              >
                <span className="truncate">
                  #{idx + 1} — {u}
                </span>
                <button
                  type="button"
                  disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                  onClick={() => {
                    setBatchCursor(idx);
                    if (activeAccount) {
                      void openTxConfirmModal(activeAccount.id, {
                        kind: 'URITokenMint',
                        account: activeAccount.address,
                        uriText: u,
                        burnable: batchBurnable,
                      });
                    }
                  }}
                  className="px-2 py-0.5 rounded bg-fuchsia-500/20 border border-fuchsia-400/40 text-[10px] text-fuchsia-200 hover:bg-fuchsia-500/30 disabled:opacity-50"
                >
                  Mint #{idx + 1}
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={!activeAccount || activeAccount.kind === 'watch-only' || batchCursor >= batchItems.length}
            onClick={() => {
              if (!activeAccount) return;
              const target = batchItems[batchCursor];
              if (!target) return;
              void openTxConfirmModal(activeAccount.id, {
                kind: 'URITokenMint',
                account: activeAccount.address,
                uriText: target,
                burnable: batchBurnable,
              });
              setBatchCursor((c) => Math.min(batchItems.length - 1, c + 1));
            }}
            className="px-5 py-2.5 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/60 text-xs font-semibold text-fuchsia-100 hover:bg-fuchsia-500/30 disabled:opacity-50"
          >
            Mint Next Item in Queue (#{Math.min(batchCursor + 1, batchItems.length)} of {batchItems.length})
          </button>
        </div>
      )}

      {subTab === 'market' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-6 hud-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              Owned XLS-35 URITokens ({ownedUriTokens.length})
            </h3>
            {ownedUriTokens.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400 font-mono">
                No URITokens found on the active account. Mint one above or sync your wallet in Wallets &amp; DeFi.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {ownedUriTokens.map((tok) => (
                  <div
                    key={tok.nftokenId}
                    className="p-3 rounded-xl bg-slate-950/85 border border-slate-800 space-y-1.5 font-mono text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-fuchsia-300 font-semibold truncate">{tok.nftokenId}</span>
                      <button
                        type="button"
                        onClick={() => setMarketTokenId(tok.nftokenId)}
                        className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 hover:bg-slate-700 shrink-0"
                      >
                        Select
                      </button>
                    </div>
                    <div className="text-slate-400 truncate">
                      URI: {tok.uriDecoded || tok.uriHex || '—'}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                        onClick={() =>
                          activeAccount &&
                          void openTxConfirmModal(activeAccount.id, {
                            kind: 'URITokenCancelSellOffer',
                            account: activeAccount.address,
                            uriTokenId: tok.nftokenId,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:border-amber-400"
                      >
                        <XCircle className="w-3 h-3" /> Cancel Offer
                      </button>
                      <button
                        type="button"
                        disabled={!activeAccount || activeAccount.kind === 'watch-only'}
                        onClick={() =>
                          activeAccount &&
                          void openTxConfirmModal(activeAccount.id, {
                            kind: 'URITokenBurn',
                            account: activeAccount.address,
                            uriTokenId: tok.nftokenId,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 border border-rose-500/40 text-rose-200 hover:bg-rose-500/25"
                      >
                        <Flame className="w-3 h-3" /> Burn
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="xl:col-span-6 space-y-4">
            <div className="hud-panel rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-cyan-400" />
                Create Sell Offer or 0-XAH Gift (`URITokenCreateSellOffer`)
              </h3>
              <input
                type="text"
                value={marketTokenId}
                onChange={(e) => setMarketTokenId(e.target.value)}
                placeholder="64-hex URITokenID"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={marketPriceXah}
                  onChange={(e) => setMarketPriceXah(e.target.value)}
                  placeholder="Price in XAH (0 = gift)"
                  className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                />
                <input
                  type="text"
                  value={marketBuyerDest}
                  onChange={(e) => setMarketBuyerDest(e.target.value)}
                  placeholder="Optional Buyer r-address"
                  className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                />
              </div>
              <button
                type="button"
                disabled={!activeAccount || activeAccount.kind === 'watch-only' || !marketTokenId.trim()}
                onClick={() =>
                  activeAccount &&
                  void openTxConfirmModal(activeAccount.id, {
                    kind: 'URITokenCreateSellOffer',
                    account: activeAccount.address,
                    uriTokenId: marketTokenId.trim(),
                    amountXah: marketPriceXah.trim() || '0',
                    destination: marketBuyerDest.trim() || undefined,
                  })
                }
                className="w-full py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 disabled:opacity-50"
              >
                Preview &amp; Sign Sell Offer
              </button>
            </div>

            <div className="hud-panel rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-emerald-400" />
                Buy Listed URIToken (`URITokenBuy`)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={buyTokenId}
                  onChange={(e) => setBuyTokenId(e.target.value)}
                  placeholder="64-hex URITokenID"
                  className="sm:col-span-2 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                />
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={buyPriceXah}
                  onChange={(e) => setBuyPriceXah(e.target.value)}
                  placeholder="Price (XAH)"
                  className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-white"
                />
              </div>
              <button
                type="button"
                disabled={!activeAccount || activeAccount.kind === 'watch-only' || !buyTokenId.trim()}
                onClick={() =>
                  activeAccount &&
                  void openTxConfirmModal(activeAccount.id, {
                    kind: 'URITokenBuy',
                    account: activeAccount.address,
                    uriTokenId: buyTokenId.trim(),
                    amountXah: buyPriceXah.trim() || '0',
                  })
                }
                className="w-full py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-50"
              >
                Preview &amp; Sign `URITokenBuy`
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'playbook' && (
        <div className="hud-panel rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Xahau XLS-35 URIToken Pre-Launch Checklist ({completedCount}/{XAHAU_URITOKEN_CHECKLIST.length})
          </h3>
          <div className="space-y-2">
            {XAHAU_URITOKEN_CHECKLIST.map((step) => {
              const done = Boolean(checkedSteps[step.id]);
              return (
                <label
                  key={step.id}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    done
                      ? 'bg-emerald-500/10 border-emerald-400/40'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => setCheckedSteps((prev) => ({ ...prev, [step.id]: !prev[step.id] }))}
                    className="mt-0.5 rounded border-slate-600 bg-slate-900"
                  />
                  <div>
                    <div className="text-xs font-semibold text-white">{step.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{step.detail}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
