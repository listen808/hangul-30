#!/usr/bin/env python3
"""生成 한글 30 品牌 Android 图标与启动图（暖纸 #F4EFE5 + ㅎ + 朱红短线 + 30 日印 + 30 格）。

设计来源见 docs/brand-board.html 与 docs/brand-guidelines.md：
- 图形标记：brand/mark-hangul30.svg
- 应用图标：brand/app-icon.svg
- 启动图：ㅎ → 字标（한글 + 30 日印 + 朱批短线）→ 承诺句 → 30 格稿纸
"""
from __future__ import annotations

import io
from functools import lru_cache
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "android" / "app" / "src" / "main" / "res"
PREVIEW = ROOT / "ui-shots" / "brand-preview"
FONT_KR = ROOT / "app" / "web" / "fonts" / "NotoSerifKR-h30.woff2"
FONT_CN_CANDIDATES = [
    "C:/Windows/Fonts/msyh.ttc",
    "C:/Windows/Fonts/msyhbd.ttc",
    "C:/Windows/Fonts/simhei.ttf",
]

PAPER = (244, 239, 229, 255)       # #F4EFE5
PAPER_HI = (255, 253, 247, 255)    # #FFFDF7
INK = (33, 31, 26, 255)            # #211F1A
MUTED = (92, 85, 73, 255)          # #5C5549
ACCENT = (178, 58, 42, 255)        # #B23A2A
PROMISE = "一天一页，30 天开口。"


@lru_cache(maxsize=None)
def _kr_ttf(weight: int) -> bytes:
    f = TTFont(FONT_KR)
    f = instantiateVariableFont(f, {"wght": weight})
    f.flavor = None
    buf = io.BytesIO()
    f.save(buf)
    return buf.getvalue()


@lru_cache(maxsize=None)
def kr_font(weight: int, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(io.BytesIO(_kr_ttf(weight)), size)


@lru_cache(maxsize=None)
def cn_font(size: int) -> ImageFont.FreeTypeFont:
    for path in FONT_CN_CANDIDATES:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    raise FileNotFoundError("找不到中文字体，请安装 Microsoft YaHei / SimHei")


def rounded(draw: ImageDraw.ImageDraw, box, radius, **kw):
    x0, y0, x1, y1 = box
    draw.rounded_rectangle((x0, y0, x1, y1), radius=max(0, radius), **kw)


def draw_mark(img: Image.Image, cx: float, cy: float, box: float, hole=PAPER):
    """把 128×128 设计画板中心放在 (cx, cy)，box 为画板边长。

    画板内 ㅎ 左右各留 38 格（38..90 对称）；上留白 25、下留白 20，
    朱红短线作为下划线略靠下，画板中心即视觉重心。禁止按墨迹包围盒
    重新求中心，否则横向会左偏 3 格、纵向会丢掉 2.5 格下划线补偿。
    """
    k = box / 128.0
    x0 = cx - 64.0 * k
    y0 = cy - 64.0 * k
    d = ImageDraw.Draw(img)

    def rr(x, y, w, h, r, fill):
        rounded(d, (x0 + x * k, y0 + y * k, x0 + (x + w) * k, y0 + (y + h) * k), r * k, fill=fill)

    rr(60, 25, 8, 13, 1.5, INK)
    rr(38, 38, 52, 9, 2, INK)
    # ㅇ：外椭圆 50×36，内椭圆透明/纸色 21×17
    d.ellipse((x0 + 39 * k, y0 + 56 * k, x0 + 89 * k, y0 + 92 * k), fill=INK)
    d.ellipse((x0 + 53.5 * k, y0 + 65.5 * k, x0 + 74.5 * k, y0 + 82.5 * k), fill=hole)
    rr(42.5, 103, 43, 5, 2.5, ACCENT)


def seal_tile(px: float, mono: bool = False) -> Image.Image:
    """返回微旋 -2° 的 30 日印 RGBA 图块（Pillow 正角度为逆时针，与 SVG rotate(-2) 一致）。"""
    s = max(16, int(round(px)))
    tile = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    fill = INK if mono else ACCENT
    ring = PAPER if mono else PAPER_HI
    num = PAPER_HI if not mono else PAPER_HI
    rounded(d, (0, 0, s - 1, s - 1), s * 0.108, fill=fill)
    inset = s * 0.075
    rounded(d, (inset, inset, s - inset, s - inset), s * 0.07, outline=(*ring[:3], 140), width=max(1, round(s * 0.024)))
    ft = kr_font(700, max(8, round(s * 0.51)))
    d.text((s / 2, s * 0.515), "30", font=ft, fill=num, anchor="mm")
    return tile.rotate(2, resample=Image.BICUBIC, expand=True)


def measure_word(word: str, fs: int, tracking: float):
    ft = kr_font(600, fs)
    x = 0.0
    left = None
    right = None
    placements = []
    for i, ch in enumerate(word):
        bbox = ft.getbbox(ch)
        placements.append((ch, x))
        if left is None:
            left = x + bbox[0]
        right = x + bbox[2]
        x += ft.getlength(ch)
        if i < len(word) - 1:
            x += tracking
    return placements, (left or 0.0), (right or x)


def draw_lockup(img: Image.Image, cx: float, cy: float, fs: int, mono: bool = False):
    """按 brand/logo-lockup.svg 的 68px 比例绘制横版标识，返回 (left, right)。"""
    fs = max(12, int(round(fs)))
    tracking = -2.5 * fs / 68.0
    placements, ink_l, ink_r = measure_word("한글", fs, tracking)
    word_w = ink_r - ink_l
    seal_s = 60.0 * fs / 68.0
    gap1 = 21.0 * fs / 68.0
    gap2 = 22.0 * fs / 68.0
    stroke_w = 50.0 * fs / 68.0
    stroke_h = max(2.0, 5.0 * fs / 68.0)
    total = word_w + gap1 + seal_s + gap2 + stroke_w
    left = cx - total / 2.0
    right = cx + total / 2.0

    # 字标：衬线韩文，逐字收紧字距
    ft = kr_font(600, fs)
    baseline = cy + 0.382 * fs
    d = ImageDraw.Draw(img)
    start = left - ink_l
    for ch, x in placements:
        d.text((start + x, baseline), ch, font=ft, fill=INK, anchor="ls")

    # 30 日印（微旋 -2°）
    seal_cx = left + word_w + gap1 + seal_s / 2.0
    seal_cy = cy - 2.0 * fs / 68.0
    tile = seal_tile(seal_s, mono=mono)
    img.alpha_composite(tile, (int(round(seal_cx - tile.width / 2)), int(round(seal_cy - tile.height / 2))))

    # 朱批短线
    sx = left + word_w + gap1 + seal_s + gap2
    sy = seal_cy - stroke_h / 2.0
    rounded(d, (sx, sy, sx + stroke_w, sy + stroke_h), stroke_h / 2.0, fill=INK if mono else ACCENT)
    return left, right


def draw_promise(img: Image.Image, cx: float, cy: float, size: int, fill=MUTED):
    d = ImageDraw.Draw(img)
    ft = cn_font(max(8, int(round(size))))
    d.text((cx, cy), PROMISE, font=ft, fill=fill, anchor="mm")


def draw_grid(img: Image.Image, cx: float, top: float, cell: float, gap: float, alpha: float = 1.0):
    """30 格稿纸母题：5×6，前 29 格墨线，最后一格朱红。只作品牌记忆，不做进度。"""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    grid_w = 5 * cell + 4 * gap
    left = cx - grid_w / 2.0
    line_alpha = int(74 * alpha)
    red_alpha = int(205 * alpha)
    lw = max(1, round(cell * 0.055))
    for r in range(6):
        for c in range(5):
            x0 = left + c * (cell + gap)
            y0 = top + r * (cell + gap)
            box = (x0, y0, x0 + cell, y0 + cell)
            if r == 5 and c == 4:
                rounded(d, box, cell * 0.08, fill=(*ACCENT[:3], red_alpha))
            else:
                rounded(d, box, cell * 0.07, outline=(*INK[:3], line_alpha), width=lw)
    img.alpha_composite(layer)


def legacy_icon(size: int, round_icon: bool = False) -> Image.Image:
    ss = 4
    s = size * ss
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if round_icon:
        d.ellipse((0, 0, s - 1, s - 1), fill=PAPER)
        inset = s * 0.03125
        d.ellipse((inset, inset, s - inset, s - inset), outline=(*INK[:3], 20), width=max(1, round(s * 0.006)))
    else:
        rounded(d, (0, 0, s - 1, s - 1), s * 0.22, fill=PAPER)
        inset = s * 0.03125
        rounded(d, (inset, inset, s - inset, s - inset), s * 0.191, outline=(*INK[:3], 20), width=max(1, round(s * 0.006)))
    draw_mark(im, s / 2.0, s / 2.0, s * 0.70, hole=PAPER)
    return im.resize((size, size), Image.LANCZOS)


def foreground_icon(size: int) -> Image.Image:
    ss = 4
    s = size * ss
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw_mark(im, s / 2.0, s / 2.0, s * 0.86, hole=(0, 0, 0, 0))
    return im.resize((size, size), Image.LANCZOS)


def splash_portrait(w: int, h: int) -> Image.Image:
    ss = 2
    W, H = w * ss, h * ss
    im = Image.new("RGBA", (W, H), PAPER)
    mark_box = min(W * 0.23, H * 0.13)
    mark_h = mark_box * 0.648
    fs = min(W * 0.115, H * 0.060)
    promise_fs = max(15 * ss, W * 0.036)
    promise_h = promise_fs * 1.35
    cell = W * 0.028
    gap = cell * 0.36
    grid_h = 6 * cell + 5 * gap
    g1, g2, g3 = H * 0.034, H * 0.015, H * 0.042
    total = mark_h + g1 + fs + g2 + promise_h + g3 + grid_h
    y = (H - total) / 2.0 - H * 0.012
    draw_mark(im, W / 2.0, y + mark_h / 2.0, mark_box, hole=PAPER)
    y += mark_h + g1
    draw_lockup(im, W / 2.0, y + fs * 0.5, fs)
    y += fs + g2
    draw_promise(im, W / 2.0, y + promise_h / 2.0, promise_fs)
    y += promise_h + g3
    draw_grid(im, W / 2.0, y, cell, gap, alpha=0.90)
    return im.resize((w, h), Image.LANCZOS)


def splash_landscape(w: int, h: int) -> Image.Image:
    ss = 2
    W, H = w * ss, h * ss
    im = Image.new("RGBA", (W, H), PAPER)
    mark_box = min(H * 0.36, W * 0.18)
    draw_mark(im, W * 0.255, H * 0.5, mark_box, hole=PAPER)
    fs = min(H * 0.145, W * 0.085)
    promise_fs = max(15 * ss, H * 0.046)
    promise_h = promise_fs * 1.35
    cell = min(H * 0.03, W * 0.016)
    gap = cell * 0.36
    grid_h = 6 * cell + 5 * gap
    g1, g2, g3 = fs * 0.28, fs * 0.20, fs * 0.42
    total = fs + g1 + promise_h + g2 + grid_h
    y = (H - total) / 2.0
    cx = W * 0.665
    draw_lockup(im, cx, y + fs * 0.5, fs)
    y += fs + g1
    draw_promise(im, cx, y + promise_h / 2.0, promise_fs)
    y += promise_h + g2
    draw_grid(im, cx, y, cell, gap, alpha=0.90)
    return im.resize((w, h), Image.LANCZOS)


def splash(w: int, h: int) -> Image.Image:
    return splash_portrait(w, h) if h >= w else splash_landscape(w, h)


def main():
    for density, size in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
        folder = RES / f"mipmap-{density}"
        legacy_icon(size, False).save(folder / "ic_launcher.png")
        legacy_icon(size, True).save(folder / "ic_launcher_round.png")
        foreground_icon(round(size * 2.25)).save(folder / "ic_launcher_foreground.png")

    for p in sorted(RES.glob("drawable*/splash.png")):
        with Image.open(p) as im:
            w, h = im.size
        splash(w, h).save(p)

    bg = RES / "values" / "ic_launcher_background.xml"
    bg.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        '    <color name="ic_launcher_background">#F4EFE5</color>\n'
        '</resources>\n',
        encoding="utf-8",
    )

    # 本地验收预览（ui-shots 已忽略，不进仓库）
    PREVIEW.mkdir(parents=True, exist_ok=True)
    legacy_icon(512, False).save(PREVIEW / "app-icon-512.png")
    legacy_icon(512, True).save(PREVIEW / "app-icon-round-512.png")
    foreground_icon(432).save(PREVIEW / "foreground-432.png")
    splash(720, 1280).save(PREVIEW / "splash-portrait-720x1280.png")
    splash(1280, 720).save(PREVIEW / "splash-landscape-1280x720.png")
    splash(480, 320).save(PREVIEW / "splash-landscape-480x320.png")
    print("icons and splashes regenerated")


if __name__ == "__main__":
    main()