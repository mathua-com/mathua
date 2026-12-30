#!/usr/bin/env python3
"""Generate crisp, theme-native SVG diagrams for web/next-app/public/diagrams/prealgebra/.

Replaces the 21 low-resolution OpenStax raster PNGs with vector SVGs built on
Mathua's live CSS custom properties (var(--text-primary), var(--accent-blue),
var(--surface-elevated), var(--border), etc.) so every figure adapts natively
across dark and light mode without filter inversion.
"""

from __future__ import annotations

import math
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "web/next-app/public/diagrams/prealgebra"

# Shared Mathua theme tokens
INK = "var(--text-primary)"
SEC = "var(--text-secondary)"
MUTED = "var(--text-muted)"
BLUE = "var(--accent-blue)"
SURF = "var(--surface)"
ELEV = "var(--surface-elevated)"
BG = "var(--bg)"
BORDER = "var(--border)"
BSTRONG = "var(--border-strong)"


def svg_doc(width: int, height: int, body: str, title: str) -> str:
    esc = title.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return (
        f'<svg width="{width}" height="{height}" viewBox="0 0 {width} {height}" '
        f'xmlns="http://www.w3.org/2000/svg">\n'
        f"  <title>{esc}</title>\n"
        f"{body}\n"
        f"</svg>\n"
    )


def draw_bill(x: float, y: float, w: float, h: float, denom: str, accent: bool = False) -> str:
    stroke = BLUE if accent else BSTRONG
    badge = BLUE if accent else INK
    return (
        f'  <g transform="translate({x:.1f},{y:.1f})">\n'
        f'    <rect x="0" y="0" width="{w}" height="{h}" rx="3" fill="{BG}" stroke="{stroke}" stroke-width="1.4"/>\n'
        f'    <rect x="4" y="4" width="{w - 8}" height="{h - 8}" rx="1.5" fill="{ELEV}" stroke="{BORDER}" stroke-width="0.9"/>\n'
        f'    <circle cx="{w / 2:.1f}" cy="{h / 2:.1f}" r="{min(w, h) * 0.28:.1f}" fill="{BG}" stroke="{stroke}" stroke-width="1.1"/>\n'
        f'    <text x="{w / 2:.1f}" y="{h / 2 + 4.5:.1f}" text-anchor="middle" font-size="13" font-weight="600" fill="{badge}">{denom}</text>\n'
        f'    <text x="10" y="15" font-size="8.5" fill="{MUTED}">{denom}</text>\n'
        f'    <text x="{w - 10:.1f}" y="{h - 7:.1f}" text-anchor="end" font-size="8.5" fill="{MUTED}">{denom}</text>\n'
        f"  </g>"
    )


def gen_1_3() -> str:
    """Three $100 bills, seven $10 bills and four $1 bills ($374)."""
    parts: list[str] = []
    # Stack 1: 3 x $100
    for i in range(3):
        parts.append(draw_bill(22 + i * 8, 22 + i * 9, 132, 60, "$100", accent=(i == 2)))
    # Stack 2: 7 x $10
    for i in range(7):
        parts.append(draw_bill(214 + i * 5.5, 10 + i * 6.5, 132, 58, "$10", accent=(i == 6)))
    # Stack 3: 4 x $1
    for i in range(4):
        parts.append(draw_bill(426 + i * 7.5, 19 + i * 8, 132, 60, "$1", accent=(i == 3)))

    # Captions
    labels = [
        (96, "Three $100 bills", "3 × $100", "$300"),
        (296, "Seven $10 bills", "7 × $10", "$70"),
        (503, "Four $1 bills", "4 × $1", "$4"),
    ]
    for cx, l1, l2, l3 in labels:
        parts.append(f'  <text x="{cx}" y="148" text-anchor="middle" font-size="12" fill="{INK}">{l1}</text>')
        parts.append(f'  <text x="{cx}" y="168" text-anchor="middle" font-size="12" fill="{SEC}">{l2}</text>')
        parts.append(f'  <text x="{cx}" y="190" text-anchor="middle" font-size="14" font-weight="600" fill="{BLUE}">{l3}</text>')

    # Subtle vertical dividers
    parts.append(f'  <line x1="196" y1="18" x2="196" y2="196" stroke="{BORDER}" stroke-width="1" stroke-dasharray="3 3"/>')
    parts.append(f'  <line x1="406" y1="18" x2="406" y2="196" stroke="{BORDER}" stroke-width="1" stroke-dasharray="3 3"/>')
    return svg_doc(600, 212, "\n".join(parts), "Place value currency: three $100 bills, seven $10 bills and four $1 bills")


def gen_1_11() -> str:
    """3 horizontal rows of 8 pennies (3 x 8 = 24)."""
    parts: list[str] = []
    start_x, start_y, dx, dy = 78, 36, 48, 44
    for r in range(3):
        for c in range(8):
            cx = start_x + c * dx
            cy = start_y + r * dy
            parts.append(
                f'  <g transform="translate({cx},{cy})">\n'
                f'    <circle r="16" fill="{ELEV}" stroke="{BSTRONG}" stroke-width="1.4"/>\n'
                f'    <circle r="12.5" fill="none" stroke="{BORDER}" stroke-width="0.9" stroke-dasharray="2 1.5"/>\n'
                f'    <text x="0" y="4" text-anchor="middle" font-size="10.5" font-weight="600" fill="{INK}">1¢</text>\n'
                f"  </g>"
            )
    # Left bracket for 3 rows
    parts.append(f'  <path d="M 48 22 L 42 22 L 42 138 L 48 138" fill="none" stroke="{BLUE}" stroke-width="1.4"/>')
    parts.append(f'  <text x="22" y="84" text-anchor="middle" font-size="11" fill="{BLUE}">3</text>')
    # Bottom summary bar
    parts.append(f'  <line x1="62" y1="158" x2="430" y2="158" stroke="{BORDER}" stroke-width="1"/>')
    parts.append(
        f'  <text x="246" y="177" text-anchor="middle" font-size="12" fill="{SEC}">'
        f'3 rows of 8 pennies  ·  3 × 8 = <tspan fill="{BLUE}" font-weight="600">24</tspan></text>'
    )
    return svg_doc(470, 192, "\n".join(parts), "3 horizontal rows of 8 pennies showing 3 times 8 equals 24")


def draw_cookie(cx: float, cy: float, r: float = 14.0, highlight: bool = False) -> str:
    stroke = BLUE if highlight else BSTRONG
    chips = [(-4.8, -4.2, 2.0), (4.2, -3.5, 1.8), (-1.2, 1.2, 2.1), (4.8, 3.8, 1.9), (-4.5, 4.6, 1.7)]
    chip_xml = "".join(
        f'<circle cx="{dx * r / 14:.1f}" cy="{dy * r / 14:.1f}" r="{cr * r / 14:.1f}" fill="{SEC}"/>'
        for dx, dy, cr in chips
    )
    return (
        f'  <g transform="translate({cx:.1f},{cy:.1f})">\n'
        f'    <circle r="{r:.1f}" fill="{ELEV}" stroke="{stroke}" stroke-width="1.35"/>\n'
        f"    {chip_xml}\n"
        f"  </g>"
    )


def gen_1_13() -> str:
    """3 rows of 4 cookies = 12 cookies."""
    parts: list[str] = []
    for r in range(3):
        for c in range(4):
            parts.append(draw_cookie(82 + c * 62, 38 + r * 48, 17))
    parts.append(f'  <line x1="56" y1="168" x2="294" y2="168" stroke="{BORDER}" stroke-width="1"/>')
    parts.append(
        f'  <text x="175" y="187" text-anchor="middle" font-size="12" fill="{SEC}">'
        f'3 rows of 4 cookies  ·  12 ÷ 3 = <tspan fill="{BLUE}" font-weight="600">4</tspan></text>'
    )
    return svg_doc(350, 202, "\n".join(parts), "Three rows of four cookies showing twelve cookies")


# Shared 28 cookie coordinates used by both 1.14 (ungrouped) and 1.15 (grouped into 3x8 + 4 remainder)
COOKIES_28: list[tuple[float, float]] = [
    # Group 1 (8 cookies)
    (46, 48), (84, 34), (118, 52), (62, 82), (98, 86), (48, 118), (86, 122), (116, 146),
    # Group 2 (8 cookies)
    (176, 38), (214, 46), (248, 36), (186, 78), (226, 84), (178, 120), (216, 126), (246, 148),
    # Group 3 (8 cookies)
    (304, 42), (344, 36), (378, 54), (312, 84), (352, 86), (306, 124), (344, 126), (376, 148),
    # Remainder outside groups (4 cookies)
    (438, 42), (474, 62), (442, 102), (472, 138),
]


def gen_1_14() -> str:
    """28 cookies placed informally before grouping."""
    parts = [draw_cookie(x, y, 12.5) for x, y in COOKIES_28]
    parts.append(
        f'  <text x="260" y="185" text-anchor="middle" font-size="11.5" fill="{MUTED}">28 cookies</text>'
    )
    return svg_doc(520, 198, "\n".join(parts), "28 cookies placed before grouping")


def gen_1_15() -> str:
    """28 cookies grouped into 3 groups of 8 with 4 cookies left over."""
    parts: list[str] = []
    # Three rounded group containers
    groups = [
        (24, 16, 116, 150, "8"),
        (156, 16, 114, 150, "8"),
        (284, 16, 114, 150, "8"),
    ]
    for gx, gy, gw, gh, lbl in groups:
        parts.append(
            f'  <rect x="{gx}" y="{gy}" width="{gw}" height="{gh}" rx="22" '
            f'fill="{SURF}" stroke="{BLUE}" stroke-width="1.6" stroke-dasharray="5 3"/>'
        )
        parts.append(
            f'  <text x="{gx + gw / 2:.1f}" y="184" text-anchor="middle" font-size="11" fill="{BLUE}">group of {lbl}</text>'
        )
    # Remainder callout label
    parts.append(f'  <text x="456" y="184" text-anchor="middle" font-size="11" fill="{SEC}">4 left over</text>')
    # Draw cookies (highlight remainder 4 subtly)
    for idx, (x, y) in enumerate(COOKIES_28):
        parts.append(draw_cookie(x, y, 12.5, highlight=(idx >= 24)))
    parts.append(
        f'  <text x="260" y="206" text-anchor="middle" font-size="12" fill="{INK}">'
        f'28 ÷ 8 = <tspan fill="{BLUE}" font-weight="600">3 R4</tspan>  (3 × 8 + 4 = 28)</text>'
    )
    return svg_doc(
        520,
        218,
        "\n".join(parts),
        "28 cookies arranged into 3 groups of 8 with 4 cookies remaining outside",
    )


def gen_multiples_grid(divisor: int) -> str:
    """5x10 grid of numbers 1..50 highlighting multiples of `divisor`."""
    cell_w, cell_h = 48, 30
    pad_x, pad_y = 20, 28
    parts: list[str] = [
        f'  <text x="260" y="18" text-anchor="middle" font-size="11.5" fill="{SEC}">'
        f'Multiples of <tspan fill="{BLUE}" font-weight="600">{divisor}</tspan> from 1 to 50</text>'
    ]
    for n in range(1, 51):
        r = (n - 1) // 10
        c = (n - 1) % 10
        x = pad_x + c * cell_w
        y = pad_y + r * cell_h
        hit = (n % divisor == 0)
        fill = ELEV if hit else BG
        stroke = BLUE if hit else BORDER
        sw = "1.4" if hit else "0.8"
        text_fill = BLUE if hit else MUTED
        weight = ' font-weight="600"' if hit else ""
        parts.append(f'  <rect x="{x}" y="{y}" width="{cell_w}" height="{cell_h}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')
        parts.append(
            f'  <text x="{x + cell_w / 2:.1f}" y="{y + 19.5:.1f}" text-anchor="middle" '
            f'font-size="12"{weight} fill="{text_fill}">{n}</text>'
        )
    # Crisp outer frame
    parts.append(
        f'  <rect x="{pad_x}" y="{pad_y}" width="{10 * cell_w}" height="{5 * cell_h}" '
        f'fill="none" stroke="{BSTRONG}" stroke-width="1.2"/>'
    )
    return svg_doc(520, 194, "\n".join(parts), f"Multiples of {divisor} between 1 and 50")


def gen_2_10() -> str:
    """Factors of 2 through 20 with prime numbers highlighted."""
    primes = {2, 3, 5, 7, 11, 13, 17, 19}
    rows_left = list(range(2, 12))
    rows_right = list(range(12, 21))

    def factors_str(n: int) -> str:
        return ", ".join(str(k) for k in range(1, n + 1) if n % k == 0)

    parts: list[str] = []
    x0, y0 = 14, 14
    col_w = [56, 138, 108]
    gap = 12
    row_h = 25
    head_h = 30

    for side, nums in enumerate([rows_left, rows_right]):
        ox = x0 + side * (sum(col_w) + gap)
        total_w = sum(col_w)
        # Header
        parts.append(f'  <rect x="{ox}" y="{y0}" width="{total_w}" height="{head_h}" fill="{ELEV}" stroke="{BSTRONG}" stroke-width="1.1"/>')
        headers = ["Number", "Factors", "Classification"]
        cx = ox
        for cw, htxt in zip(col_w, headers):
            parts.append(
                f'  <text x="{cx + cw / 2:.1f}" y="{y0 + 19}" text-anchor="middle" '
                f'font-size="10.5" font-weight="600" fill="{INK}">{htxt}</text>'
            )
            if cx > ox:
                parts.append(f'  <line x1="{cx}" y1="{y0}" x2="{cx}" y2="{y0 + head_h + 10 * row_h}" stroke="{BORDER}" stroke-width="0.9"/>')
            cx += cw

        for idx in range(10):
            ry = y0 + head_h + idx * row_h
            if idx < len(nums):
                n = nums[idx]
                is_p = n in primes
                fill = ELEV if is_p else BG
                parts.append(f'  <rect x="{ox}" y="{ry}" width="{total_w}" height="{row_h}" fill="{fill}" stroke="{BORDER}" stroke-width="0.8"/>')
                num_col = BLUE if is_p else INK
                cls_col = BLUE if is_p else MUTED
                w_attr = ' font-weight="600"' if is_p else ""
                parts.append(f'  <text x="{ox + col_w[0] / 2:.1f}" y="{ry + 16.5}" text-anchor="middle" font-size="11.5"{w_attr} fill="{num_col}">{n}</text>')
                parts.append(f'  <text x="{ox + col_w[0] + col_w[1] / 2:.1f}" y="{ry + 16.5}" text-anchor="middle" font-size="10.5" fill="{SEC}">{factors_str(n)}</text>')
                parts.append(
                    f'  <text x="{ox + col_w[0] + col_w[1] + col_w[2] / 2:.1f}" y="{ry + 16.5}" text-anchor="middle" '
                    f'font-size="11"{w_attr} fill="{cls_col}">{"Prime" if is_p else "Composite"}</text>'
                )
            else:
                parts.append(f'  <rect x="{ox}" y="{ry}" width="{total_w}" height="{row_h}" fill="{BG}" stroke="{BORDER}" stroke-width="0.8"/>')

        # Re-draw vertical column lines & outer border cleanly on top
        cx = ox
        for cw in col_w[:-1]:
            cx += cw
            parts.append(f'  <line x1="{cx}" y1="{y0}" x2="{cx}" y2="{y0 + head_h + 10 * row_h}" stroke="{BORDER}" stroke-width="0.9"/>')
        parts.append(f'  <rect x="{ox}" y="{y0}" width="{total_w}" height="{head_h + 10 * row_h}" fill="none" stroke="{BSTRONG}" stroke-width="1.1"/>')

    return svg_doc(644, 308, "\n".join(parts), "Factors of counting numbers 2 through 20 with prime numbers highlighted")


def gen_4_4() -> str:
    """Equivalent fractions: 1/2 = 4/8 shown as divided circles."""
    parts: list[str] = []
    r = 68
    cy = 92
    for cx, slices, num, den, sub in [(125, 2, "1", "2", "(a)"), (335, 8, "4", "8", "(b)")]:
        # Base circle
        parts.append(f'  <circle cx="{cx}" cy="{cy}" r="{r}" fill="{BG}" stroke="{BSTRONG}" stroke-width="1.8"/>')
        # Shaded left semicircle (from top (cx, cy-r) counter-clockwise to bottom (cx, cy+r))
        parts.append(
            f'  <path d="M {cx} {cy - r} A {r} {r} 0 0 0 {cx} {cy + r} Z" '
            f'fill="{BLUE}" fill-opacity="0.22" stroke="{BLUE}" stroke-width="1.8"/>'
        )
        # Slice spokes
        for k in range(slices):
            ang = -math.pi / 2 + k * (2 * math.pi / slices)
            x2 = cx + r * math.cos(ang)
            y2 = cy + r * math.sin(ang)
            parts.append(f'  <line x1="{cx}" y1="{cy}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{INK}" stroke-width="1.3"/>')
        # Crisp outer ring
        parts.append(f'  <circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{INK}" stroke-width="1.6"/>')
        # Stacked fraction below
        parts.append(f'  <text x="{cx}" y="180" text-anchor="middle" font-size="13" font-weight="600" fill="{BLUE}">{num}</text>')
        parts.append(f'  <line x1="{cx - 10}" y1="185" x2="{cx + 10}" y2="185" stroke="{INK}" stroke-width="1.3"/>')
        parts.append(f'  <text x="{cx}" y="199" text-anchor="middle" font-size="13" font-weight="600" fill="{INK}">{den}</text>')
        parts.append(f'  <text x="{cx}" y="218" text-anchor="middle" font-size="11.5" fill="{MUTED}">{sub}</text>')

    # Equals sign between the two circles
    parts.append(f'  <text x="230" y="98" text-anchor="middle" font-size="22" fill="{SEC}">=</text>')
    return svg_doc(460, 228, "\n".join(parts), "Equivalent fractions: one half equals four eighths")


def draw_coin(cx: float, cy: float, r: float, value: str, subtitle: str, accent: bool = False) -> str:
    stroke = BLUE if accent else BSTRONG
    val_col = BLUE if accent else INK
    return (
        f'  <g transform="translate({cx:.1f},{cy:.1f})">\n'
        f'    <circle r="{r:.1f}" fill="{ELEV}" stroke="{stroke}" stroke-width="1.8"/>\n'
        f'    <circle r="{r - 5:.1f}" fill="{BG}" stroke="{BORDER}" stroke-width="1" stroke-dasharray="2.5 2"/>\n'
        f'    <text x="0" y="4" text-anchor="middle" font-size="{int(r * 0.44)}" font-weight="600" fill="{val_col}">{value}</text>\n'
        f'    <text x="0" y="{r * 0.56:.1f}" text-anchor="middle" font-size="8.5" fill="{MUTED}">{subtitle}</text>\n'
        f"  </g>"
    )


def gen_4_6() -> str:
    """U.S. Quarter = 25 cents = 1/4 of a dollar."""
    parts = [
        draw_coin(84, 72, 46, "25¢", "QUARTER", accent=True),
        f'  <text x="150" y="77" text-anchor="middle" font-size="18" fill="{SEC}">=</text>',
        f'  <text x="192" y="65" text-anchor="middle" font-size="15" font-weight="600" fill="{BLUE}">1</text>',
        f'  <line x1="178" y1="72" x2="206" y2="72" stroke="{INK}" stroke-width="1.5"/>',
        f'  <text x="192" y="90" text-anchor="middle" font-size="15" font-weight="600" fill="{INK}">4</text>',
        f'  <text x="242" y="76" text-anchor="middle" font-size="12" fill="{SEC}">dollar</text>',
    ]
    return svg_doc(290, 144, "\n".join(parts), "A quarter coin worth 25 cents or one-fourth of a dollar")


def gen_4_7() -> str:
    """Quarter (25¢) + Dime (10¢) = 35¢ = 35/100 dollar."""
    parts = [
        draw_coin(78, 66, 44, "25¢", "QUARTER", accent=True),
        f'  <text x="154" y="72" text-anchor="middle" font-size="20" fill="{SEC}">+</text>',
        draw_coin(218, 66, 33, "10¢", "DIME", accent=False),
        f'  <text x="280" y="72" text-anchor="middle" font-size="20" fill="{SEC}">=</text>',
        f'  <text x="342" y="62" text-anchor="middle" font-size="16" font-weight="600" fill="{BLUE}">35¢</text>',
        f'  <text x="342" y="82" text-anchor="middle" font-size="11.5" fill="{SEC}">35/100 dollar</text>',
        f'  <line x1="34" y1="126" x2="386" y2="126" stroke="{BORDER}" stroke-width="1"/>',
        f'  <text x="78" y="148" text-anchor="middle" font-size="12" fill="{INK}">25¢</text>',
        f'  <text x="154" y="148" text-anchor="middle" font-size="12" fill="{SEC}">+</text>',
        f'  <text x="218" y="148" text-anchor="middle" font-size="12" fill="{INK}">10¢</text>',
        f'  <text x="280" y="148" text-anchor="middle" font-size="12" fill="{SEC}">=</text>',
        f'  <text x="342" y="148" text-anchor="middle" font-size="12.5" font-weight="600" fill="{BLUE}">35¢</text>',
    ]
    return svg_doc(420, 166, "\n".join(parts), "A quarter and a dime equal 35 cents or 35/100 of a dollar")


def gen_5_2() -> str:
    """Decimal place value chart (Hundred thousands through Hundred-thousandths)."""
    cols = [
        ("Hundred thousands", "10^5", False),
        ("Ten thousands", "10^4", False),
        ("Thousands", "10^3", False),
        ("Hundreds", "10^2", False),
        ("Tens", "10^1", False),
        ("Ones", "10^0", False),
        (".", "", True),
        ("Tenths", "1/10", False),
        ("Hundredths", "1/100", False),
        ("Thousandths", "1/1000", False),
        ("Ten-thousandths", "1/10^4", False),
        ("Hundred-thousandths", "1/10^5", False),
    ]
    cw = 46
    x0, y0 = 14, 14
    total_w = len(cols) * cw
    title_h = 28
    label_h = 152
    slot_h = 34
    parts: list[str] = [
        f'  <rect x="{x0}" y="{y0}" width="{total_w}" height="{title_h}" fill="{ELEV}" stroke="{BSTRONG}" stroke-width="1.2"/>',
        f'  <text x="{x0 + total_w / 2:.1f}" y="{y0 + 18.5}" text-anchor="middle" font-size="12.5" font-weight="600" fill="{INK}">Place Value</text>',
    ]
    for i, (name, _pow, is_dot) in enumerate(cols):
        cx = x0 + i * cw
        mid_x = cx + cw / 2
        cell_fill = ELEV if is_dot else BG
        parts.append(
            f'  <rect x="{cx}" y="{y0 + title_h}" width="{cw}" height="{label_h}" '
            f'fill="{cell_fill}" stroke="{BORDER}" stroke-width="0.9"/>'
        )
        parts.append(
            f'  <rect x="{cx}" y="{y0 + title_h + label_h}" width="{cw}" height="{slot_h}" '
            f'fill="{cell_fill}" stroke="{BORDER}" stroke-width="0.9"/>'
        )
        if is_dot:
            tx = mid_x + 4
            ty = y0 + title_h + label_h - 10
            parts.append(
                f'  <text x="{tx:.1f}" y="{ty:.1f}" text-anchor="start" '
                f'font-size="10.5" font-weight="600" fill="{BLUE}" transform="rotate(-90 {tx:.1f} {ty:.1f})">Decimal point</text>'
            )
            parts.append(f'  <circle cx="{mid_x:.1f}" cy="{y0 + title_h + label_h + slot_h / 2:.1f}" r="3.5" fill="{BLUE}"/>')
        else:
            tx = mid_x + 4
            ty = y0 + title_h + label_h - 10
            fill = BLUE if i > 6 else INK
            parts.append(
                f'  <text x="{tx:.1f}" y="{ty:.1f}" text-anchor="start" font-size="10.5" '
                f'fill="{fill}" transform="rotate(-90 {tx:.1f} {ty:.1f})">{name}</text>'
            )
    parts.append(
        f'  <rect x="{x0}" y="{y0}" width="{total_w}" height="{title_h + label_h + slot_h}" '
        f'fill="none" stroke="{BSTRONG}" stroke-width="1.3"/>'
    )
    return svg_doc(total_w + 28, title_h + label_h + slot_h + 28, "\n".join(parts), "Place value chart to the left and right of the decimal point")


def gen_5_3() -> str:
    """Bank check specimen for $152.65."""
    parts = [
        f'  <rect x="16" y="14" width="528" height="206" rx="4" fill="{SURF}" stroke="{BSTRONG}" stroke-width="1.5"/>',
        f'  <rect x="22" y="20" width="516" height="194" rx="2" fill="{BG}" stroke="{BORDER}" stroke-width="0.9"/>',
        # Check number & date
        f'  <text x="40" y="42" font-size="10" fill="{MUTED}">FIRST NATIONAL BANK</text>',
        f'  <text x="520" y="42" text-anchor="end" font-size="13" font-weight="600" fill="{INK}">8254</text>',
        f'  <line x1="358" y1="68" x2="520" y2="68" stroke="{BSTRONG}" stroke-width="1"/>',
        f'  <text x="520" y="80" text-anchor="end" font-size="8.5" fill="{MUTED}">DATE</text>',
        # Pay to the order of + amount box
        f'  <text x="38" y="102" font-size="8.5" fill="{MUTED}">PAY TO THE</text>',
        f'  <text x="38" y="112" font-size="8.5" fill="{MUTED}">ORDER OF</text>',
        f'  <line x1="106" y1="112" x2="404" y2="112" stroke="{BSTRONG}" stroke-width="1"/>',
        f'  <text x="160" y="106" font-size="13" fill="{INK}">Jane Doe</text>',
        f'  <text x="416" y="111" font-size="14" font-weight="600" fill="{BLUE}">$</text>',
        f'  <rect x="428" y="92" width="92" height="26" fill="{ELEV}" stroke="{BLUE}" stroke-width="1.5"/>',
        f'  <text x="474" y="109" text-anchor="middle" font-size="13" font-weight="600" fill="{BLUE}">152.65</text>',
        # Written amount line
        f'  <line x1="38" y1="146" x2="462" y2="146" stroke="{BLUE}" stroke-width="1.2"/>',
        f'  <text x="52" y="139" font-size="12" fill="{INK}">One hundred fifty-two and 65/100</text>',
        f'  <text x="520" y="146" text-anchor="end" font-size="9" fill="{MUTED}">DOLLARS</text>',
        # Memo + Signature
        f'  <text x="38" y="182" font-size="8.5" fill="{MUTED}">MEMO</text>',
        f'  <line x1="72" y1="182" x2="254" y2="182" stroke="{BORDER}" stroke-width="1"/>',
        f'  <line x1="318" y1="182" x2="520" y2="182" stroke="{BSTRONG}" stroke-width="1"/>',
        f'  <text x="419" y="176" text-anchor="middle" font-size="12" font-style="italic" fill="{SEC}">Jane Doe</text>',
        # MICR routing strip
        f'  <text x="42" y="204" font-size="11" letter-spacing="1.5" fill="{MUTED}">:4245532  :325   928   555&quot;</text>',
    ]
    return svg_doc(560, 234, "\n".join(parts), "Bank check showing $152.65 written in numerals and in words")


def gen_5_4() -> str:
    """Two number lines showing 2.72 rounded to nearest whole (3) and nearest tenth (2.70)."""
    parts: list[str] = []
    x_start, x_end = 44, 596
    span = x_end - x_start

    # Dashed zoom trapezoid connecting [2.7, 2.8] on line (a) to [2.70, 2.80] on line (b)
    x_27 = x_start + 0.7 * span
    x_28 = x_start + 0.8 * span
    parts.append(
        f'  <polygon points="{x_27:.1f},54 {x_28:.1f},54 {x_end},148 {x_start},148" '
        f'fill="{BLUE}" fill-opacity="0.06" stroke="{BORDER}" stroke-width="1" stroke-dasharray="4 3"/>'
    )

    def draw_axis(y: float, labels: list[str], dot_t: float, dot_label: str, sub: str) -> None:
        parts.append(f'  <line x1="{x_start - 18}" y1="{y}" x2="{x_end + 18}" y2="{y}" stroke="{INK}" stroke-width="1.6"/>')
        # Arrows
        parts.append(f'  <polygon points="{x_start - 24},{y} {x_start - 14},{y - 4.5} {x_start - 14},{y + 4.5}" fill="{INK}"/>')
        parts.append(f'  <polygon points="{x_end + 24},{y} {x_end + 14},{y - 4.5} {x_end + 14},{y + 4.5}" fill="{INK}"/>')
        for i, lbl in enumerate(labels):
            tx = x_start + (i / (len(labels) - 1)) * span
            parts.append(f'  <line x1="{tx:.1f}" y1="{y - 7}" x2="{tx:.1f}" y2="{y + 7}" stroke="{SEC}" stroke-width="1.2"/>')
            parts.append(f'  <text x="{tx:.1f}" y="{y + 22}" text-anchor="middle" font-size="11" fill="{SEC}">{lbl}</text>')
        dx = x_start + dot_t * span
        parts.append(f'  <circle cx="{dx:.1f}" cy="{y}" r="5" fill="{BLUE}" stroke="{BG}" stroke-width="1.5"/>')
        parts.append(f'  <text x="{dx:.1f}" y="{y - 13}" text-anchor="middle" font-size="12" font-weight="600" fill="{BLUE}">{dot_label}</text>')
        parts.append(f'  <text x="320" y="{y + 44}" text-anchor="middle" font-size="11.5" fill="{MUTED}">{sub}</text>')

    draw_axis(54, ["2", "2.1", "2.2", "2.3", "2.4", "2.5", "2.6", "2.7", "2.8", "2.9", "3"], 0.72, "2.72", "(a) Nearest whole: 3")
    draw_axis(148, [f"2.{70 + i}" for i in range(11)], 0.20, "2.72", "(b) Nearest tenth: 2.70")
    return svg_doc(640, 206, "\n".join(parts), "Number lines showing 2.72 rounded to 3 and to 2.70")


def gen_6_2() -> str:
    """10x10 grid with 57 out of 100 squares shaded (57%)."""
    cell = 20
    x0, y0 = 22, 22
    parts: list[str] = []
    # Column-wise fill: first 5 full columns (50) + top 7 cells of column 6 = 57
    for c in range(10):
        for r in range(10):
            shaded = (c < 5) or (c == 5 and r < 7)
            x = x0 + c * cell
            y = y0 + r * cell
            fill = BLUE if shaded else BG
            op = ' fill-opacity="0.34"' if shaded else ""
            stroke = BLUE if shaded else BORDER
            parts.append(f'  <rect x="{x}" y="{y}" width="{cell}" height="{cell}" fill="{fill}"{op} stroke="{stroke}" stroke-width="0.9"/>')
    # Bold outline around the shaded 57-square region
    parts.append(
        f'  <path d="M {x0} {y0} H {x0 + 6 * cell} V {y0 + 7 * cell} H {x0 + 5 * cell} V {y0 + 10 * cell} H {x0} Z" '
        f'fill="none" stroke="{BLUE}" stroke-width="1.8"/>'
    )
    parts.append(f'  <rect x="{x0}" y="{y0}" width="{10 * cell}" height="{10 * cell}" fill="none" stroke="{BSTRONG}" stroke-width="1.2"/>')
    # Readout column on right
    parts.append(f'  <text x="292" y="96" text-anchor="middle" font-size="22" font-weight="600" fill="{BLUE}">57%</text>')
    parts.append(f'  <text x="292" y="122" text-anchor="middle" font-size="12" fill="{INK}">57 / 100</text>')
    parts.append(f'  <text x="292" y="144" text-anchor="middle" font-size="10.5" fill="{MUTED}">57 shaded</text>')
    parts.append(f'  <text x="292" y="160" text-anchor="middle" font-size="10.5" fill="{MUTED}">of 100 squares</text>')
    return svg_doc(364, 244, "\n".join(parts), "10 by 10 grid with 57 of 100 squares shaded for 57 percent")


def suit_path(suit: str, cx: float, cy: float, s: float, fill: str) -> str:
    """Geometric SVG paths for playing card suits (no emoji codepoints)."""
    if suit == "heart":
        return (
            f'<path d="M {cx:.1f} {cy + 0.9 * s:.1f} '
            f'C {cx - 1.3 * s:.1f} {cy + 0.1 * s:.1f}, {cx - 1.2 * s:.1f} {cy - 0.95 * s:.1f}, {cx - 0.45 * s:.1f} {cy - 0.95 * s:.1f} '
            f'C {cx - 0.12 * s:.1f} {cy - 0.95 * s:.1f}, {cx:.1f} {cy - 0.6 * s:.1f}, {cx:.1f} {cy - 0.45 * s:.1f} '
            f'C {cx:.1f} {cy - 0.6 * s:.1f}, {cx + 0.12 * s:.1f} {cy - 0.95 * s:.1f}, {cx + 0.45 * s:.1f} {cy - 0.95 * s:.1f} '
            f'C {cx + 1.2 * s:.1f} {cy - 0.95 * s:.1f}, {cx + 1.3 * s:.1f} {cy + 0.1 * s:.1f}, {cx:.1f} {cy + 0.9 * s:.1f} Z" fill="{fill}"/>'
        )
    if suit == "diamond":
        return (
            f'<polygon points="{cx:.1f},{cy - s:.1f} {cx + 0.78 * s:.1f},{cy:.1f} '
            f'{cx:.1f},{cy + s:.1f} {cx - 0.78 * s:.1f},{cy:.1f}" fill="{fill}"/>'
        )
    if suit == "spade":
        return (
            f'<g fill="{fill}">'
            f'<path d="M {cx:.1f} {cy - 0.95 * s:.1f} '
            f'C {cx + 1.15 * s:.1f} {cy - 0.05 * s:.1f}, {cx + 1.15 * s:.1f} {cy + 0.75 * s:.1f}, {cx + 0.35 * s:.1f} {cy + 0.62 * s:.1f} '
            f'C {cx + 0.18 * s:.1f} {cy + 0.58 * s:.1f}, {cx:.1f} {cy + 0.45 * s:.1f}, {cx:.1f} {cy + 0.35 * s:.1f} '
            f'C {cx:.1f} {cy + 0.45 * s:.1f}, {cx - 0.18 * s:.1f} {cy + 0.58 * s:.1f}, {cx - 0.35 * s:.1f} {cy + 0.62 * s:.1f} '
            f'C {cx - 1.15 * s:.1f} {cy + 0.75 * s:.1f}, {cx - 1.15 * s:.1f} {cy - 0.05 * s:.1f}, {cx:.1f} {cy - 0.95 * s:.1f} Z"/>'
            f'<polygon points="{cx:.1f},{cy + 0.2 * s:.1f} {cx - 0.32 * s:.1f},{cy + 0.95 * s:.1f} {cx + 0.32 * s:.1f},{cy + 0.95 * s:.1f}"/>'
            f"</g>"
        )
    # club
    return (
        f'<g fill="{fill}">'
        f'<circle cx="{cx:.1f}" cy="{cy - 0.42 * s:.1f}" r="{0.42 * s:.1f}"/>'
        f'<circle cx="{cx - 0.44 * s:.1f}" cy="{cy + 0.12 * s:.1f}" r="{0.42 * s:.1f}"/>'
        f'<circle cx="{cx + 0.44 * s:.1f}" cy="{cy + 0.12 * s:.1f}" r="{0.42 * s:.1f}"/>'
        f'<polygon points="{cx:.1f},{cy + 0.05 * s:.1f} {cx - 0.3 * s:.1f},{cy + 0.92 * s:.1f} {cx + 0.3 * s:.1f},{cy + 0.92 * s:.1f}"/>'
        f"</g>"
    )


def gen_6_4() -> str:
    """Four suits in a deck of cards (Hearts highlighted as 1 of 4 suits = 25%)."""
    cards = [
        ("spade", "Spades", 42, False),
        ("club", "Clubs", 136, False),
        ("diamond", "Diamonds", 230, False),
        ("heart", "Hearts", 324, True),
    ]
    parts: list[str] = []
    for suit, name, x, is_heart in cards:
        stroke = BLUE if is_heart else BSTRONG
        fill_card = ELEV if is_heart else BG
        pip_fill = BLUE if is_heart else SEC
        txt_fill = BLUE if is_heart else MUTED
        parts.append(f'  <g transform="translate({x},20)">')
        parts.append(f'    <rect x="0" y="0" width="76" height="114" rx="6" fill="{fill_card}" stroke="{stroke}" stroke-width="{"1.8" if is_heart else "1.2"}"/>')
        parts.append(f'    <text x="11" y="18" font-size="11" font-weight="600" fill="{pip_fill}">A</text>')
        parts.append(f'    {suit_path(suit, 38, 57, 17, pip_fill)}')
        parts.append(f'    <text x="65" y="105" text-anchor="end" font-size="11" font-weight="600" fill="{pip_fill}">A</text>')
        parts.append(f'    <text x="38" y="135" text-anchor="middle" font-size="10.5" fill="{txt_fill}">{name}</text>')
        parts.append("  </g>")
    parts.append(
        f'  <text x="221" y="184" text-anchor="middle" font-size="12" fill="{SEC}">'
        f'1 of 4 suits is hearts  ·  <tspan fill="{BLUE}" font-weight="600">25% = 1/4 = 0.25</tspan></text>'
    )
    return svg_doc(442, 200, "\n".join(parts), "Four suits of playing cards with hearts highlighted as 25 percent")


def gen_6_6() -> str:
    """20% tip on an $80 restaurant bill equals $16 (receipt + three $5 and one $1 bills)."""
    parts: list[str] = [
        # Receipt panel on left
        f'  <rect x="22" y="16" width="224" height="196" fill="{BG}" stroke="{BSTRONG}" stroke-width="1.3"/>',
        f'  <text x="134" y="40" text-anchor="middle" font-size="11.5" font-weight="600" fill="{INK}">DINING RECEIPT</text>',
        f'  <line x1="36" y1="50" x2="232" y2="50" stroke="{BORDER}" stroke-width="1" stroke-dasharray="3 2"/>',
        f'  <text x="38" y="76" font-size="11.5" fill="{SEC}">BILL AMOUNT</text>',
        f'  <text x="230" y="76" text-anchor="end" font-size="12" fill="{INK}">$80.00</text>',
        # Highlighted tip row
        f'  <rect x="34" y="90" width="200" height="28" fill="{ELEV}" stroke="{BLUE}" stroke-width="1.3"/>',
        f'  <text x="42" y="108" font-size="11.5" font-weight="600" fill="{BLUE}">TIP (20%)</text>',
        f'  <text x="226" y="108" text-anchor="end" font-size="12.5" font-weight="600" fill="{BLUE}">$16.00</text>',
        f'  <line x1="36" y1="132" x2="232" y2="132" stroke="{BORDER}" stroke-width="1"/>',
        f'  <text x="38" y="154" font-size="12" font-weight="600" fill="{INK}">TOTAL</text>',
        f'  <text x="230" y="154" text-anchor="end" font-size="12.5" font-weight="600" fill="{INK}">$96.00</text>',
        f'  <text x="134" y="192" text-anchor="middle" font-size="10.5" fill="{MUTED}">0.20 × $80 = $16</text>',
    ]
    # Cash bills on right: three $5 + one $1 = $16
    bills = [("$5", False), ("$5", False), ("$5", False), ("$1", True)]
    for i, (denom, acc) in enumerate(bills):
        parts.append(draw_bill(284 + i * 16, 26 + i * 24, 140, 62, denom, accent=acc))
    parts.append(
        f'  <text x="386" y="198" text-anchor="middle" font-size="11.5" fill="{BLUE}" font-weight="600">$5 + $5 + $5 + $1 = $16</text>'
    )
    return svg_doc(500, 226, "\n".join(parts), "Restaurant receipt showing a 20 percent tip of $16 on an $80 bill")


def gen_6_7() -> str:
    """Sales tax receipt: subtotal $78.25, 8% tax $6.26, total $84.51."""
    items = [
        ("1  SOUP", "13.75"),
        ("1  LOBSTER LINGUINE", "18.75"),
        ("1  LAMB", "32.00"),
        ("1  SAUVIGNON BLANC", "4.25"),
        ("1  BANANAS FOSTER", "9.50"),
    ]
    parts: list[str] = [
        f'  <rect x="24" y="14" width="312" height="252" fill="{BG}" stroke="{BSTRONG}" stroke-width="1.3"/>',
        f'  <text x="180" y="40" text-anchor="middle" font-size="14" font-weight="600" letter-spacing="1.5" fill="{INK}">BOULEVARD</text>',
        f'  <text x="180" y="56" text-anchor="middle" font-size="9.5" fill="{MUTED}">DINING ROOM · CHK 5265</text>',
        f'  <line x1="40" y1="68" x2="320" y2="68" stroke="{BORDER}" stroke-width="1" stroke-dasharray="3 2"/>',
    ]
    y = 90
    for name, price in items:
        parts.append(f'  <text x="42" y="{y}" font-size="11" fill="{SEC}">{name}</text>')
        parts.append(f'  <text x="318" y="{y}" text-anchor="end" font-size="11" fill="{INK}">{price}</text>')
        y += 20
    parts.append(f'  <line x1="40" y1="184" x2="320" y2="184" stroke="{BORDER}" stroke-width="1"/>')
    parts.append(f'  <text x="42" y="203" font-size="11.5" fill="{INK}">SUBTOTAL</text>')
    parts.append(f'  <text x="318" y="203" text-anchor="end" font-size="11.5" fill="{INK}">78.25</text>')
    # Highlighted 8% tax row
    parts.append(f'  <rect x="36" y="212" width="288" height="24" fill="{ELEV}" stroke="{BLUE}" stroke-width="1.3"/>')
    parts.append(f'  <text x="42" y="228" font-size="11.5" font-weight="600" fill="{BLUE}">TAX (8%)</text>')
    parts.append(f'  <text x="318" y="228" text-anchor="end" font-size="11.5" font-weight="600" fill="{BLUE}">6.26</text>')
    parts.append(f'  <text x="42" y="254" font-size="12.5" font-weight="600" fill="{INK}">TOTAL</text>')
    parts.append(f'  <text x="318" y="254" text-anchor="end" font-size="12.5" font-weight="600" fill="{INK}">84.51</text>')
    return svg_doc(360, 280, "\n".join(parts), "Receipt showing 8 percent sales tax of $6.26 added to a $78.25 subtotal")


def gen_6_8() -> str:
    """Retail discount hangtag (up to 75% off) and discount model."""
    parts = [
        # Retail hangtag on left
        f'  <path d="M 38 60 L 74 28 L 194 28 L 194 148 L 74 148 L 38 116 Z" fill="{ELEV}" stroke="{BLUE}" stroke-width="1.7"/>',
        f'  <circle cx="62" cy="88" r="6" fill="{BG}" stroke="{BLUE}" stroke-width="1.4"/>',
        f'  <path d="M 56 88 Q 28 88 22 62" fill="none" stroke="{BSTRONG}" stroke-width="1.3"/>',
        f'  <text x="132" y="64" text-anchor="middle" font-size="10" letter-spacing="1.6" fill="{MUTED}">SALE · UP TO</text>',
        f'  <text x="132" y="98" text-anchor="middle" font-size="25" font-weight="600" fill="{BLUE}">75%</text>',
        f'  <text x="132" y="120" text-anchor="middle" font-size="11.5" letter-spacing="1.5" fill="{INK}">OFF</text>',
        # Formula breakdown boxes on right
        f'  <rect x="228" y="28" width="210" height="34" fill="{BG}" stroke="{BORDER}" stroke-width="1.1"/>',
        f'  <text x="333" y="49" text-anchor="middle" font-size="11.5" fill="{INK}">Original Price</text>',
        f'  <text x="333" y="77" text-anchor="middle" font-size="13" fill="{BLUE}">−</text>',
        f'  <rect x="228" y="84" width="210" height="34" fill="{ELEV}" stroke="{BLUE}" stroke-width="1.3"/>',
        f'  <text x="333" y="105" text-anchor="middle" font-size="11.5" font-weight="600" fill="{BLUE}">Discount = rate × original</text>',
        f'  <text x="333" y="133" text-anchor="middle" font-size="13" fill="{SEC}">=</text>',
        f'  <rect x="228" y="140" width="210" height="34" fill="{BG}" stroke="{BSTRONG}" stroke-width="1.3"/>',
        f'  <text x="333" y="161" text-anchor="middle" font-size="11.5" font-weight="600" fill="{INK}">Sale Price</text>',
    ]
    return svg_doc(464, 196, "\n".join(parts), "Retail discount tag showing up to 75 percent off and the sale price formula")


GENERATORS = {
    "1.3.svg": gen_1_3,
    "1.11.svg": gen_1_11,
    "1.13.svg": gen_1_13,
    "1.14.svg": gen_1_14,
    "1.15.svg": gen_1_15,
    "2.6.svg": lambda: gen_multiples_grid(2),
    "2.7.svg": lambda: gen_multiples_grid(5),
    "2.8.svg": lambda: gen_multiples_grid(10),
    "2.9.svg": lambda: gen_multiples_grid(3),
    "2.10.svg": gen_2_10,
    "4.4.svg": gen_4_4,
    "4.6.svg": gen_4_6,
    "4.7.svg": gen_4_7,
    "5.2.svg": gen_5_2,
    "5.3.svg": gen_5_3,
    "5.4.svg": gen_5_4,
    "6.2.svg": gen_6_2,
    "6.4.svg": gen_6_4,
    "6.6.svg": gen_6_6,
    "6.7.svg": gen_6_7,
    "6.8.svg": gen_6_8,
}


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for filename, fn in sorted(GENERATORS.items()):
        path = OUT_DIR / filename
        path.write_text(fn(), encoding="utf-8")
    print(f"Wrote {len(GENERATORS)} prealgebra SVGs to {OUT_DIR}")


if __name__ == "__main__":
    main()
