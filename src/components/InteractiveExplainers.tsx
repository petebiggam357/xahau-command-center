import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Code2,
  Cpu,
  Pause,
  Play,
  RotateCcw,
  Server,
  ShieldCheck,
} from 'lucide-react';

type ExplainerSceneId = 'consensus' | 'fees' | 'hooks-lifecycle' | 'balance-rewards' | 'docker-node' | 'quantum';

interface ExplainerMeta {
  id: ExplainerSceneId;
  title: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  keyPoints: string[];
}

export const INTERACTIVE_EXPLAINERS: ExplainerMeta[] = [
  {
    id: 'consensus',
    title: 'Xahau Consensus & 80% UNL Quorum',
    badge: '~3.5s Finality',
    icon: ShieldCheck,
    summary:
      'Watch how independent Xahau UNL validators exchange transaction sets and converge to an 80% supermajority in ~3.5 seconds with zero Proof-of-Work mining.',
    keyPoints: [
      'OPEN: Transactions (stamped with NetworkID 21337/21338) enter the open ledger and propagate across P2P nodes.',
      'ESTABLISH: Validators compare candidate transaction sets over 2–3 fast rounds.',
      '80% QUORUM → VALIDATED: Once ≥80% of trusted UNL validators sign the identical ledger hash, the ledger is irreversibly final.',
    ],
  },
  {
    id: 'fees',
    title: 'Fee Escalation & Open-Ledger Queue',
    badge: 'Spam Defense',
    icon: Activity,
    summary:
      'Drag the Load Multiplier slider (or click "Try 945x Spike") to watch how Xahau protects the network from spam via dynamic open-ledger fee auctions—while still keeping costs tiny.',
    keyPoints: [
      'Normal base fee is 10 drops (0.00001 XAH). Every drop paid is permanently burned.',
      'When transactions exceed expected ledger capacity, overflow queues up and the open-ledger fee escalates automatically.',
      'Once spam subsides, fees immediately return to 10 drops without permanent fee bloat.',
    ],
  },
  {
    id: 'hooks-lifecycle',
    title: 'Layer-1 WebAssembly Hooks Lifecycle',
    badge: 'WASM L1',
    icon: Code2,
    summary:
      'Switch between ACCEPT, ROLLBACK, and ACCEPT + EMIT to watch a Xahau WebAssembly Hook intercept a transaction inside consensus, update HookState, or emit an autonomous child transaction.',
    keyPoints: [
      'A 256-bit HookOn bitmask selects exactly which transactions wake up your Hook (Payment, Invoke, Remit, Cron, etc.).',
      'Hooks run deterministically in xahaud: accept() lets the tx settle, while rollback() rejects it atomically before balances change.',
      'emit() schedules a brand-new on-ledger child transaction (with EmitDetails & EmitParentTxnID) executed automatically by validators.',
    ],
  },
  {
    id: 'balance-rewards',
    title: 'Native ~4% APY Balance Rewards',
    badge: 'Zero Lockup',
    icon: Award,
    summary:
      'Watch how Xahau’s on-ledger RewardAccumulator measures your time-weighted average XAH balance across the 30-day cycle and mints rewards via ClaimReward with zero staking lockup.',
    keyPoints: [
      'Your first ClaimReward opts your account into the on-ledger RewardAccumulator (recording RewardLgrFirst and RewardTime).',
      'Your XAH remains 100% liquid in your own wallet—no delegation, no third-party pools, and zero slashing risk.',
      'After the 30-day RewardDelay (2,592,000s), submitting ClaimReward mints ~4% APY directly to your balance.',
    ],
  },
  {
    id: 'docker-node',
    title: 'Local Docker xahaud Node Sync',
    badge: 'Trustless RPC',
    icon: Server,
    summary:
      'See how a local xahaud stock node (ghcr.io/xahau/xahaud:latest) verifies vl.xahau.org manifests, syncs current state with online_delete, and streams 1ms local WS/RPC to Command Center.',
    keyPoints: [
      'Stock Mode independently validates every Xahau ledger without needing a 24/7 validator signing key.',
      'Connects over Xahau peer port 21337 and verifies signed UNL manifests from vl.xahau.org.',
      'online_delete automatically prunes older ledgers so your SSD stays compact while serving trustless 127.0.0.1:6006 telemetry.',
    ],
  },
  {
    id: 'quantum',
    title: 'Post-Quantum Shield vs. Shor’s Algorithm',
    badge: 'PQC Ready',
    icon: Cpu,
    summary:
      'Toggle between a Receive-Only Cold Vault (PubKey hidden behind SHA-256/RIPEMD-160), a Spent Classical Account, and Xahau’s future NIST ML-DSA / SLH-DSA RegularKey rotation.',
    keyPoints: [
      'AES-256-GCM + Argon2id (our Rust xahau-vault-sidecar at rest) keeps 128-bit security against Grover’s quantum algorithm.',
      'An unspent Xahau r-address never reveals its raw public key on-ledger — Shor’s algorithm has nothing to attack!',
      'Xahau’s native SetRegularKey lets accounts rotate to future NIST ML-DSA / SLH-DSA keys without changing their r-address.',
    ],
  },
];

export const InteractiveExplainers: React.FC = () => {
  const [scene, setScene] = useState<ExplainerSceneId>('consensus');
  const [playing, setPlaying] = useState(true);
  const [feeLoadMultiplier, setFeeLoadMultiplier] = useState(1);
  const [hookOutcome, setHookOutcome] = useState<'accept' | 'rollback' | 'emit'>('emit');
  const [claimBoost, setClaimBoost] = useState(false);
  const [pqMode, setPqMode] = useState<'shielded' | 'exposed' | 'pq-rotated'>('shielded');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simTimeRef = useRef(0);

  const activeMeta = INTERACTIVE_EXPLAINERS.find((e) => e.id === scene) ?? INTERACTIVE_EXPLAINERS[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (playing) {
        simTimeRef.current += dt;
      }
      const t = simTimeRef.current;

      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth || 760;
      const h = canvas.clientHeight || 340;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);

      // Xahau HUD Backdrop
      ctx.fillStyle = '#07090f';
      ctx.fillRect(0, 0, w, h);

      // Subtle gold-tinted grid
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 36) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 36) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      if (scene === 'consensus') {
        const cycle = (t % 7) / 7;
        const phase =
          cycle < 0.3 ? 'OPEN' : cycle < 0.7 ? 'ESTABLISH' : cycle < 0.88 ? '80% QUORUM' : 'VALIDATED';
        const cx = w * 0.5;
        const cy = h * 0.52;
        const radius = Math.min(w, h) * 0.34;
        const nodes = 10;

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = phase === 'VALIDATED' ? 'rgba(52, 211, 153, 0.5)' : 'rgba(251, 191, 36, 0.28)';
        ctx.lineWidth = 2;
        ctx.stroke();

        for (let i = 0; i < nodes; i++) {
          const a1 = (i / nodes) * Math.PI * 2 - Math.PI / 2;
          const x1 = cx + Math.cos(a1) * radius;
          const y1 = cy + Math.sin(a1) * radius;
          const agreed =
            phase === 'VALIDATED'
              ? true
              : phase === '80% QUORUM'
                ? i < 9
                : phase === 'ESTABLISH'
                  ? i < Math.floor(((cycle - 0.3) / 0.4) * 8) + 1
                  : false;

          if (phase === 'ESTABLISH' || phase === '80% QUORUM') {
            const p = (t * 1.4 + i * 0.17) % 1;
            const px = x1 + (cx - x1) * p;
            const py = y1 + (cy - y1) * p;
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fillStyle = agreed ? '#34d399' : '#fbbf24';
            ctx.fill();
          }

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(cx, cy);
          ctx.strokeStyle = agreed ? 'rgba(52, 211, 153, 0.28)' : 'rgba(148, 163, 184, 0.14)';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(x1, y1, 10, 0, Math.PI * 2);
          ctx.fillStyle = agreed ? '#064e3b' : '#111827';
          ctx.fill();
          ctx.strokeStyle = agreed ? '#34d399' : '#fbbf24';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#e2e8f0';
          ctx.font = '10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`V${i + 1}`, x1, y1 + 3.5);
        }

        const pulseR = phase === 'VALIDATED' ? 44 + Math.sin(t * 10) * 3 : 40;
        ctx.beginPath();
        ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
        ctx.fillStyle = phase === 'VALIDATED' ? 'rgba(16, 185, 129, 0.22)' : 'rgba(30, 22, 10, 0.9)';
        ctx.fill();
        ctx.strokeStyle = phase === 'VALIDATED' ? '#34d399' : '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = phase === 'VALIDATED' ? '#6ee7b7' : '#fde68a';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(phase, cx, cy - 2);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.fillText(phase === 'VALIDATED' ? 'NetID 21337' : 'Xahau UNL', cx, cy + 14);
      } else if (scene === 'fees') {
        const effDrops = Math.round(10 * feeLoadMultiplier);
        const effXah = (effDrops / 1_000_000).toFixed(6);
        const isHigh = feeLoadMultiplier >= 50;
        const isBusy = feeLoadMultiplier >= 5 && feeLoadMultiplier < 50;

        const leftX = 48;
        const midX = w * 0.44;
        const rightX = w * 0.72;
        const boxY = 85;
        const boxH = 175;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = isHigh ? '#fb7185' : isBusy ? '#fbbf24' : '#22d3ee';
        ctx.lineWidth = 2;
        ctx.fillRect(midX, boxY, 150, boxH);
        ctx.strokeRect(midX, boxY, 150, boxH);

        const fillRatio = Math.min(1, 0.25 + Math.log10(Math.max(1, feeLoadMultiplier)) / 3.2);
        const fillH = boxH * fillRatio;
        ctx.fillStyle = isHigh
          ? 'rgba(244, 63, 94, 0.28)'
          : isBusy
            ? 'rgba(245, 158, 11, 0.25)'
            : 'rgba(34, 211, 238, 0.22)';
        ctx.fillRect(midX + 2, boxY + boxH - fillH, 146, fillH - 2);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('OPEN LEDGER', midX + 75, boxY - 12);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.fillText(`${Math.round(fillRatio * 100)}% full`, midX + 75, boxY + boxH + 18);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.fillRect(rightX, boxY, 155, boxH);
        ctx.strokeRect(rightX, boxY, 155, boxH);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 11px monospace';
        ctx.fillText('FEE BURN & QUEUE', rightX + 77, boxY - 12);

        ctx.fillStyle = isHigh ? '#fda4af' : '#fde68a';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(`${effDrops.toLocaleString()}d`, rightX + 77, boxY + 62);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '11px monospace';
        ctx.fillText(`${effXah} XAH`, rightX + 77, boxY + 84);
        ctx.fillStyle = '#34d399';
        ctx.font = '10px monospace';
        ctx.fillText(`${feeLoadMultiplier}x base fee`, rightX + 77, boxY + 112);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('100% Burned Forever', rightX + 77, boxY + 140);

        const count = Math.min(28, 6 + Math.floor(Math.log2(feeLoadMultiplier + 1) * 3));
        for (let i = 0; i < count; i++) {
          const p = (t * (0.45 + (i % 4) * 0.12) + i * 0.19) % 1;
          const x = leftX + p * (midX - leftX + 20);
          const y = boxY + 20 + ((i * 29) % (boxH - 40));
          ctx.beginPath();
          ctx.arc(x, y, i % 5 === 0 ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fillStyle = i % 5 === 0 && isHigh ? '#fb7185' : '#fbbf24';
          ctx.fill();
        }
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('Incoming Tx Stream →', leftX, boxY - 12);
      } else if (scene === 'hooks-lifecycle') {
        const y = h * 0.53;
        const xTx = w * 0.14;
        const xHook = w * 0.45;
        const xOut = w * 0.80;

        // Primary path line
        ctx.strokeStyle =
          hookOutcome === 'rollback'
            ? 'rgba(244, 63, 94, 0.5)'
            : hookOutcome === 'emit'
              ? 'rgba(251, 191, 36, 0.55)'
              : 'rgba(52, 211, 153, 0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(xTx + 64, y);
        ctx.lineTo(hookOutcome === 'rollback' ? xHook - 10 : xOut - 68, y);
        ctx.stroke();

        // Emitted child path curve if outcome === 'emit'
        if (hookOutcome === 'emit') {
          ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(xHook, y + 42);
          ctx.quadraticCurveTo((xHook + xOut) / 2, h - 22, xOut, y + 42);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Moving execution pulses
        for (let i = 0; i < 5; i++) {
          const p = (t * 0.5 + i * 0.2) % 1;
          if (hookOutcome === 'rollback') {
            const x = p < 0.5 ? xTx + 64 + p * 2 * (xHook - xTx - 128) : xHook - 64 - (p - 0.5) * 2 * 60;
            ctx.beginPath();
            ctx.arc(x, y, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = p < 0.5 ? '#fbbf24' : '#fb7185';
            ctx.fill();
          } else {
            const x = xTx + 64 + p * (xOut - xTx - 132);
            ctx.beginPath();
            ctx.arc(x, y, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#34d399';
            ctx.fill();
            if (hookOutcome === 'emit' && p > 0.45) {
              const ep = (p - 0.45) / 0.55;
              const ex = xHook + ep * (xOut - xHook);
              const ey = y + 42 + Math.sin(ep * Math.PI) * (h - 22 - (y + 42)) * 0.65;
              ctx.beginPath();
              ctx.arc(ex, ey, 4, 0, Math.PI * 2);
              ctx.fillStyle = '#a78bfa';
              ctx.fill();
            }
          }
        }

        const drawNode = (cx: number, title: string, sub: string, border: string, accent: string) => {
          ctx.fillStyle = '#0d1322';
          ctx.strokeStyle = border;
          ctx.lineWidth = 2;
          ctx.fillRect(cx - 68, y - 42, 136, 84);
          ctx.strokeRect(cx - 68, y - 42, 136, 84);
          ctx.fillStyle = accent;
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(title, cx, y - 8);
          ctx.fillStyle = '#cbd5e1';
          ctx.font = '10px monospace';
          ctx.fillText(sub, cx, y + 14);
        };

        drawNode(xTx, 'INCOMING TX', 'Payment / Invoke', '#38bdf8', '#7dd3fc');
        drawNode(
          xHook,
          'WASM HOOK',
          hookOutcome === 'rollback' ? 'rollback("DENY")' : hookOutcome === 'emit' ? 'emit() + accept()' : 'accept("OK")',
          '#fbbf24',
          '#fde68a'
        );
        drawNode(
          xOut,
          hookOutcome === 'rollback' ? 'REJECTED' : hookOutcome === 'emit' ? 'SETTLED + EMIT' : 'VALIDATED',
          hookOutcome === 'rollback' ? '0 Balance Change' : hookOutcome === 'emit' ? 'Child Tx Queued' : 'State Committed',
          hookOutcome === 'rollback' ? '#fb7185' : hookOutcome === 'emit' ? '#a78bfa' : '#34d399',
          hookOutcome === 'rollback' ? '#fda4af' : hookOutcome === 'emit' ? '#ddd6fe' : '#6ee7b7'
        );

        ctx.fillStyle =
          hookOutcome === 'rollback' ? '#fda4af' : hookOutcome === 'emit' ? '#ddd6fe' : '#6ee7b7';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          hookOutcome === 'rollback'
            ? 'ROLLBACK(): Firewall Hook aborts unauthorized tx atomically — balances untouched!'
            : hookOutcome === 'emit'
              ? 'EMIT() + ACCEPT(): Hook settles tx AND emits an autonomous child tx (EmitDetails)!'
              : 'ACCEPT(): Hook verifies rules, updates HookState namespace, and commits tx in ~3.5s!',
          w * 0.5,
          44
        );
      } else if (scene === 'balance-rewards') {
        const cycleSpeed = claimBoost ? 0.35 : 0.14;
        const progress = (t * cycleSpeed) % 1.15;
        const pct = Math.min(1, progress);
        const claiming = progress >= 1;

        const barX = 64;
        const barW = w - 128;
        const barY = h * 0.54;
        const barH = 42;

        // Title banner
        ctx.fillStyle = claiming ? '#6ee7b7' : '#fde68a';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          claiming
            ? 'CLAIMREWARD EXECUTED: ~4% APY XAH Minted Directly to Self-Custodial Balance!'
            : `REWARD ACCUMULATOR: Day ${Math.floor(pct * 30)} / 30 — 100% Liquid, Zero Lockup`,
          w * 0.5,
          46
        );

        // Area under curve chart above bar
        const chartTop = 76;
        const chartH = 74;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
        ctx.beginPath();
        ctx.moveTo(barX, chartTop + chartH);
        const steps = 40;
        for (let i = 0; i <= Math.floor(steps * pct); i++) {
          const frac = i / steps;
          const x = barX + frac * barW;
          const balanceWave = 0.65 + Math.sin(frac * 7) * 0.15 + frac * 0.12;
          const y = chartTop + chartH - balanceWave * chartH;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(barX + pct * barW, chartTop + chartH);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('Area-Under-Curve (Σ Balance × Ledgers)', barX, chartTop - 6);

        // Progress bar
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = claiming ? '#34d399' : '#fbbf24';
        ctx.lineWidth = 2;
        ctx.fillRect(barX, barY, barW, barH);
        ctx.strokeRect(barX, barY, barW, barH);

        ctx.fillStyle = claiming ? 'rgba(52, 211, 153, 0.45)' : 'rgba(245, 158, 11, 0.35)';
        ctx.fillRect(barX + 2, barY + 2, Math.max(0, (barW - 4) * pct), barH - 4);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          claiming
            ? '✓ ClaimReward → +83.33 XAH Minted (25,000 XAH @ 4% APY / mo)'
            : `30-Day RewardDelay Progress: ${Math.round(pct * 100)}% (${Math.max(0, 30 - Math.floor(pct * 30))}d left)`,
          w * 0.5,
          barY + 25
        );

        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.fillText(
          'RewardDelay = 2,592,000s (~30 days) • Governed on-ledger by Xahau Governance Game',
          w * 0.5,
          barY + barH + 28
        );
      } else if (scene === 'docker-node') {
        const stageProgress = (t * 0.25) % 4;
        const stages = ['1. Peer Mesh (21337)', '2. vl.xahau.org UNL', '3. State Tree (~15 GB)', '4. FULL Validated'];
        const activeStage = Math.min(3, Math.floor(stageProgress));

        for (let i = 0; i < 4; i++) {
          const bx = 46 + i * ((w - 92) / 4) + 6;
          const bw = (w - 92) / 4 - 14;
          const by = 110;
          const bh = 120;
          const done = i < activeStage;
          const curr = i === activeStage;

          ctx.fillStyle = done
            ? 'rgba(16, 185, 129, 0.14)'
            : curr
              ? 'rgba(245, 158, 11, 0.16)'
              : 'rgba(15, 23, 42, 0.85)';
          ctx.strokeStyle = done ? '#34d399' : curr ? '#fbbf24' : '#334155';
          ctx.lineWidth = curr ? 2.5 : 1.5;
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeRect(bx, by, bw, bh);

          ctx.fillStyle = done ? '#6ee7b7' : curr ? '#fde68a' : '#94a3b8';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(stages[i], bx + bw / 2, by + 44);

          const sub =
            i === 0
              ? 'TCP 21337 Gossip'
              : i === 1
                ? 'Signed Manifests'
                : i === 2
                  ? 'NuDB online_delete'
                  : '1ms Local :6006';
          ctx.fillStyle = '#cbd5e1';
          ctx.font = '10px monospace';
          ctx.fillText(sub, bx + bw / 2, by + 72);

          if (curr) {
            const pct = Math.round((stageProgress - Math.floor(stageProgress)) * 100);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(bx + 14, by + 92, bw - 28, 7);
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(bx + 14, by + 92, ((bw - 28) * pct) / 100, 7);
          }
        }

        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          '1-Click Docker xahaud Stock Node: Verifies live Xahau Mainnet independently with online_delete',
          w * 0.5,
          62
        );
      } else if (scene === 'quantum') {
        const attackerX = w * 0.16;
        const shieldX = w * 0.5;
        const vaultX = w * 0.83;
        const cy = h * 0.54;

        const beamBlocked = pqMode !== 'exposed';
        for (let i = 0; i < 6; i++) {
          const p = (t * 0.65 + i * 0.16) % 1;
          const endX = beamBlocked ? shieldX - 24 : vaultX - 66;
          const px = attackerX + 64 + (endX - (attackerX + 64)) * p;
          const py = cy + Math.sin(p * Math.PI * 3 + i) * 8;
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = beamBlocked ? '#fbbf24' : '#fb7185';
          ctx.fill();
        }

        ctx.fillStyle = '#1e1028';
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.fillRect(attackerX - 64, cy - 42, 128, 84);
        ctx.strokeRect(attackerX - 64, cy - 42, 128, 84);
        ctx.fillStyle = '#fda4af';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('FUTURE CRQC', attackerX, cy - 8);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '10px monospace';
        ctx.fillText("Shor's Algorithm", attackerX, cy + 12);

        ctx.beginPath();
        ctx.arc(shieldX, cy, 52, 0, Math.PI * 2);
        ctx.fillStyle =
          pqMode === 'exposed'
            ? 'rgba(244, 63, 94, 0.15)'
            : pqMode === 'pq-rotated'
              ? 'rgba(245, 158, 11, 0.18)'
              : 'rgba(16, 185, 129, 0.18)';
        ctx.fill();
        ctx.strokeStyle =
          pqMode === 'exposed' ? '#fb7185' : pqMode === 'pq-rotated' ? '#fbbf24' : '#34d399';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(
          pqMode === 'shielded' ? 'HASH SHIELD' : pqMode === 'pq-rotated' ? 'ML-DSA / PQ' : 'EXPOSED ECC',
          shieldX,
          cy - 4
        );
        ctx.fillStyle = '#94a3b8';
        ctx.font = '9.5px monospace';
        ctx.fillText(
          pqMode === 'shielded'
            ? 'SHA256+RIPEMD160'
            : pqMode === 'pq-rotated'
              ? 'SetRegularKey'
              : 'PubKey On-Ledger',
          shieldX,
          cy + 14
        );

        ctx.fillStyle = '#0b1325';
        ctx.strokeStyle = beamBlocked ? '#34d399' : '#fbbf24';
        ctx.lineWidth = 2;
        ctx.fillRect(vaultX - 66, cy - 42, 132, 84);
        ctx.strokeRect(vaultX - 66, cy - 42, 132, 84);
        ctx.fillStyle = beamBlocked ? '#6ee7b7' : '#fde68a';
        ctx.font = 'bold 11px monospace';
        ctx.fillText('XAHAU ACCOUNT', vaultX, cy - 8);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '10px monospace';
        ctx.fillText(beamBlocked ? 'PRIVATE KEY SAFE' : 'SWEEP / ROTATE', vaultX, cy + 12);

        ctx.fillStyle = beamBlocked ? '#6ee7b7' : '#fda4af';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(
          pqMode === 'shielded'
            ? 'RECEIVE-ONLY COLD VAULT: Raw public key is hidden behind AccountID hash — Shor’s algorithm is blocked!'
            : pqMode === 'pq-rotated'
              ? 'CRYPTO-AGILE MIGRATION: Xahau SetRegularKey swaps to NIST ML-DSA / SLH-DSA while keeping your r-address!'
              : 'SPENT CLASSICAL ACCOUNT: Outgoing tx exposed SigningPubKey — sweep HODL funds to a fresh cold vault.',
          w * 0.5,
          44
        );
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [scene, playing, feeLoadMultiplier, hookOutcome, claimBoost, pqMode]);

  return (
    <div className="space-y-4">
      {/* Scene Selector Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
        {INTERACTIVE_EXPLAINERS.map((item) => {
          const Icon = item.icon;
          const active = scene === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setScene(item.id)}
              className={`p-3 rounded-xl border text-left transition-all ${
                active
                  ? 'bg-amber-500/15 border-amber-400/60 text-white'
                  : 'bg-panel border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <Icon className={`w-4 h-4 ${active ? 'text-amber-300' : 'text-slate-500'}`} />
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300">
                  {item.badge}
                </span>
              </div>
              <div className="text-xs font-semibold leading-tight">{item.title}</div>
            </button>
          );
        })}
      </div>

      {/* Main Interactive Animation Canvas + Controls */}
      <div className="hud-panel rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">{activeMeta.title}</h3>
            <p className="text-xs text-slate-400 mt-0.5">{activeMeta.summary}</p>
          </div>

          <div className="flex items-center gap-2">
            {scene === 'fees' && (
              <button
                type="button"
                onClick={() => setFeeLoadMultiplier(feeLoadMultiplier === 945 ? 1 : 945)}
                className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/50 text-[11px] font-mono text-rose-200 hover:bg-rose-500/30"
              >
                {feeLoadMultiplier === 945 ? 'Reset to 1x (10d)' : 'Try 945x Spike!'}
              </button>
            )}
            {scene === 'hooks-lifecycle' && (
              <div className="flex items-center gap-1 font-mono text-[10px]">
                {(
                  [
                    { id: 'accept', label: 'accept()' },
                    { id: 'rollback', label: 'rollback()' },
                    { id: 'emit', label: 'emit() + accept()' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setHookOutcome(m.id)}
                    className={`px-2 py-1 rounded-lg border ${
                      hookOutcome === m.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
            {scene === 'balance-rewards' && (
              <button
                type="button"
                onClick={() => setClaimBoost((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono ${
                  claimBoost
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                }`}
              >
                {claimBoost ? 'Normal 30-Day Speed' : 'Fast-Forward Claim Cycle'}
              </button>
            )}
            {scene === 'quantum' && (
              <div className="flex items-center gap-1 font-mono text-[10px]">
                {(
                  [
                    { id: 'shielded', label: 'Cold Vault' },
                    { id: 'exposed', label: 'Spent ECC' },
                    { id: 'pq-rotated', label: 'PQ RegularKey' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPqMode(m.id)}
                    className={`px-2 py-1 rounded-lg border ${
                      pqMode === m.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-amber-200"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => {
                simTimeRef.current = 0;
              }}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-300 hover:text-white"
              title="Restart animation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {scene === 'fees' && (
          <div className="flex items-center gap-3 font-mono text-xs bg-slate-950/75 border border-slate-800 rounded-lg px-3 py-2">
            <span className="text-slate-400 shrink-0">Load Multiplier:</span>
            <input
              type="range"
              min={1}
              max={1000}
              step={1}
              value={feeLoadMultiplier}
              onChange={(e) => setFeeLoadMultiplier(Number(e.target.value))}
              className="flex-1 accent-amber-400"
            />
            <span className="text-amber-300 font-bold w-24 text-right">{feeLoadMultiplier}x</span>
          </div>
        )}

        <div className="rounded-xl overflow-hidden border border-slate-800">
          <canvas ref={canvasRef} className="w-full h-[320px] block" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {activeMeta.keyPoints.map((pt, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 leading-relaxed"
            >
              <span className="font-mono text-amber-400 font-bold mr-1.5">0{idx + 1}.</span>
              {pt}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
