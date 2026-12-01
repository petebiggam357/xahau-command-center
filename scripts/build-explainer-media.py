#!/usr/bin/env python3
"""
Compose a crisp 1920x1080 MP4 promo explainer video and a lightweight
animated GIF tour from real XAHAU Command Center screenshots.
"""

import os
import subprocess
import tempfile
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS_DIR = os.path.join(ROOT, "docs", "media", "screenshots")
OUT_MP4 = os.path.join(ROOT, "docs", "media", "xahau-command-center-promo.mp4")
OUT_GIF = os.path.join(ROOT, "docs", "media", "xahau-command-center-tour.gif")

W, H = 1920, 1080
FPS = 30

SLIDES = [
    (
        "01-command-deck.png",
        "01 / COMMAND DECK",
        "60fps Live Xahau Consensus Core, Particle River & Hooks Heartbeat",
        "Watch NetworkID 21337 close every ~3.5s with live Hook/Cron telemetry, mempool radar & Whale alerts.",
        (251, 191, 36),
    ),
    (
        "02-wallets-defi.png",
        "02 / WALLETS, REWARDS & PRO DEFI",
        "Rust Argon2id Vault + Balance Rewards, Ledger, Trezor & Cold QR",
        "Process-isolated signing, 30-day ClaimReward countdown, PQ Exposure Scanner & Security Audit (.md).",
        (52, 211, 153),
    ),
    (
        "03-3d-globe.png",
        "03 / 3D HOLOGRAPHIC CONSENSUS GLOBE",
        "Interactive WebGL2 Global Xahau UNL Validator & Peer Topology",
        "Lit bathymetric continents, Fresnel atmosphere, click-to-inspect node details & geodesic quorum arcs.",
        (34, 211, 238),
    ),
    (
        "04-tokens-dex.png",
        "04 / TOKENS & PRO DEX EXPLORER",
        "Live XAH/USD OHLCV Charts, EVR Evernode & On-Ledger CLOB Depth",
        "Technical indicators (EMA, Bollinger, VWAP, RSI, MACD), issuer risk flags & real-time stream discovery.",
        (167, 139, 250),
    ),
    (
        "05-uritoken-studio.png",
        "05 / XLS-35 URITOKEN STUDIO",
        "Native Xahau 1-of-1 & Collection Batch Minter + Offer Manager",
        "256-byte URI validation, SHA-512Half digest support, exact 0.2 XAH reserve math & instant sell offers.",
        (232, 121, 249),
    ),
    (
        "06-hooks-rewards.png",
        "06 / HOOKS & BALANCE REWARDS STUDIO",
        "Zero-Bytecode HookHash Installer, Multi-Wallet Sweeper & CronSet",
        "Install SetHook recipes, decode HookState namespaces (XFL/UTF-8/r-address) & schedule Layer-1 Crons.",
        (251, 191, 36),
    ),
    (
        "07-node-ops.png",
        "07 / MY NODE OPS & 1-CLICK DOCKER",
        "Self-Hosted xahaud Node, Custom Drive Picker & Node Health Doctor",
        "Spin up a local Xahau 21337 node in 1 click, edit xahaud.cfg with live diffs & stream 1ms RPC data.",
        (34, 211, 238),
    ),
    (
        "08-xahau-academy-animations.png",
        "08 / XAHAU ACADEMY & VISUAL EXPLAINERS",
        "12 Xahau Lessons + 6 Interactive 60fps Protocol Animations",
        "Master Layer-1 Hooks, 30-Day Balance Rewards, XLS-35 URITokens, XLS-55 Remit & Governance Game.",
        (52, 211, 153),
    ),
]


def load_font(size: int, bold: bool = False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


FONT_H1 = load_font(66, True)
FONT_H2 = load_font(34, True)
FONT_SUB = load_font(24, False)
FONT_BADGE = load_font(20, True)
FONT_SMALL = load_font(18, False)


def make_grid_bg():
    img = Image.new("RGB", (W, H), (7, 11, 20))
    draw = ImageDraw.Draw(img)
    for x in range(0, W, 48):
        draw.line([(x, 0), (x, H)], fill=(20, 18, 41), width=1)
    for y in range(0, H, 48):
        draw.line([(0, y), (W, y)], fill=(20, 18, 41), width=1)
    return img


def render_title_card(title: str, subtitle: str, footer: str) -> Image.Image:
    img = make_grid_bg()
    draw = ImageDraw.Draw(img)
    # Accent frame in Xahau Gold
    draw.rounded_rectangle([120, 180, W - 120, H - 180], radius=36, fill=(11, 15, 31), outline=(251, 191, 36), width=3)
    draw.text((W // 2, 360), "XAHAU COMMAND CENTER", fill=(251, 191, 36), font=FONT_BADGE, anchor="mm")
    draw.text((W // 2, 465), title, fill=(248, 250, 252), font=FONT_H1, anchor="mm")
    draw.text((W // 2, 565), subtitle, fill=(148, 163, 184), font=FONT_SUB, anchor="mm")
    draw.rounded_rectangle([W // 2 - 440, 650, W // 2 + 440, 725], radius=16, fill=(26, 22, 12), outline=(34, 211, 238), width=2)
    draw.text((W // 2, 687), footer, fill=(103, 232, 249), font=FONT_SUB, anchor="mm")
    return img


def render_feature_card(shot_file: str, badge: str, title: str, subtitle: str, accent) -> Image.Image:
    img = make_grid_bg()
    draw = ImageDraw.Draw(img)

    # Load and fit screenshot into sleek framed viewport
    shot_path = os.path.join(SHOTS_DIR, shot_file)
    shot = Image.open(shot_path).convert("RGB")
    target_w, target_h = 1520, 820
    shot_resized = shot.resize((target_w, target_h), Image.Resampling.LANCZOS)

    sx = (W - target_w) // 2
    sy = 42
    # Glow border
    draw.rounded_rectangle([sx - 4, sy - 4, sx + target_w + 4, sy + target_h + 4], radius=20, outline=accent, width=3)
    img.paste(shot_resized, (sx, sy))

    # Lower-third glassmorphic caption bar
    bar_y1 = sy + target_h + 18
    bar_y2 = H - 30
    draw.rounded_rectangle([sx, bar_y1, sx + target_w, bar_y2], radius=20, fill=(11, 15, 31), outline=(46, 42, 74), width=2)

    # Pill badge
    draw.rounded_rectangle([sx + 28, bar_y1 + 22, sx + 470, bar_y1 + 58], radius=10, fill=(20, 24, 48), outline=accent, width=2)
    draw.text((sx + 44, bar_y1 + 40), badge, fill=accent, font=FONT_BADGE, anchor="lm")

    draw.text((sx + 28, bar_y1 + 92), title, fill=(248, 250, 252), font=FONT_H2, anchor="lm")
    draw.text((sx + 28, bar_y1 + 134), subtitle, fill=(148, 163, 184), font=FONT_SUB, anchor="lm")

    # Right-side version tag
    draw.text((sx + target_w - 28, bar_y1 + 42), "v0.0.3-alpha • Xahau 21337 • MIT Open Source", fill=(148, 163, 184), font=FONT_SMALL, anchor="rm")
    return img


def main():
    os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        cards = []
        cards.append(
            render_title_card(
                "Real-Time Xahau Network Cockpit",
                "60fps Telemetry • Hooks & Balance Rewards • Rust Argon2id Vault • 3D Globe • 1-Click Docker xahaud",
                "Linux .AppImage  •  Windows .exe  •  macOS .dmg  •  MIT Open Source",
            )
        )
        for s in SLIDES:
            cards.append(render_feature_card(*s))
        cards.append(
            render_title_card(
                "Trustless. Local. Agent-Ready.",
                "Command Xahau Mainnet 21337 & run your own xahaud node in 1 click — zero custody, zero API limits.",
                "XAHAU Command Center v0.0.3-alpha  •  Download & Verify SHA-256",
            )
        )

        # Save each card PNG and build smooth xfade MP4 using ffmpeg
        card_paths = []
        for idx, card in enumerate(cards):
            p = os.path.join(tmp, f"card_{idx:02d}.png")
            card.save(p, "PNG")
            card_paths.append(p)

        # Build ffmpeg filter_complex with 3.2s per slide & 0.5s smooth fade transitions
        inputs = []
        slide_dur = 3.2
        fade_dur = 0.5
        for p in card_paths:
            inputs += ["-loop", "1", "-t", str(slide_dur), "-i", p]

        filters = []
        for i in range(len(card_paths)):
            filters.append(f"[{i}:v]fps={FPS},format=yuv420p[v{i}]")

        cur = "v0"
        offset = slide_dur - fade_dur
        for i in range(1, len(card_paths)):
            nxt = f"xf{i}"
            filters.append(f"[{cur}][v{i}]xfade=transition=fade:duration={fade_dur}:offset={offset:.2f}[{nxt}]")
            cur = nxt
            offset += slide_dur - fade_dur

        filter_complex = ";".join(filters)
        cmd_mp4 = [
            "ffmpeg", "-y",
            *inputs,
            "-filter_complex", filter_complex,
            "-map", f"[{cur}]",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "22",
            "-movflags", "+faststart",
            OUT_MP4,
        ]
        subprocess.run(cmd_mp4, check=True)
        print("[media] Built MP4:", OUT_MP4)

        # Build compact 960x540 animated GIF tour for GitHub README (fast-loading palette)
        palette = os.path.join(tmp, "palette.png")
        subprocess.run(
            ["ffmpeg", "-y", "-i", OUT_MP4, "-vf", "fps=6,scale=960:-1:flags=lanczos,palettegen=max_colors=128", palette],
            check=True,
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", OUT_MP4, "-i", palette,
                "-lavfi", "fps=6,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3",
                OUT_GIF,
            ],
            check=True,
        )
        print("[media] Built GIF:", OUT_GIF)


if __name__ == "__main__":
    main()
