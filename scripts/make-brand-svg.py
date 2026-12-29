#!/usr/bin/env python3
"""从项目内置 Noto Serif KR 子集生成自包含的韩文标识 SVG（文字转路径，不依赖系统字体）。"""
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "app" / "web" / "fonts" / "NotoSerifKR-h30.woff2"
BRAND = ROOT / "brand"
PAPER = "#f4efe5"
PAPER_HI = "#fffdf7"
INK = "#211f1a"
ACCENT = "#b23a2a"


def load_font(weight):
    f = TTFont(FONT)
    f = instantiateVariableFont(f, {"wght": weight})
    return f, f.getGlyphSet(), f.getBestCmap()


FONTS = {600: load_font(600), 700: load_font(700)}


def text_run(text, size, weight=600, tracking=0.0):
    """返回 (path 命令集合, 墨迹总宽, 首字左侧墨迹偏移)。坐标系：基线 y=0，向上为负。"""
    f, gs, cmap = FONTS[weight]
    scale = size / 1000.0
    x = 0.0
    parts = []
    first_left = None
    last_right = None
    for i, ch in enumerate(text):
        glyph = gs[cmap[ord(ch)]]
        bounds_pen = BoundsPen(gs)
        glyph.draw(bounds_pen)
        if bounds_pen.bounds:
            x_min, _, x_max, _ = bounds_pen.bounds
            left = x + x_min * scale
            right = x + x_max * scale
        else:
            left, right = x, x + glyph.width * scale
        pen = SVGPathPen(gs)
        tpen = TransformPen(pen, (scale, 0, 0, -scale, x, 0))
        glyph.draw(tpen)
        commands = pen.getCommands()
        if commands:
            parts.append(commands)
            # 记录实际墨迹左右边界，用于居中和紧凑排版
            first_left = left if first_left is None else first_left
            last_right = right
        x += glyph.width * scale
        if i < len(text) - 1:
            x += tracking
    total_advance = x
    return " ".join(parts), total_advance, first_left or 0.0, last_right or total_advance


def lockup(mono=False):
    size = 68
    tracking = -2.5
    word_d, word_w, word_l, word_r = text_run("한글", size, 600, tracking)
    word_x = 4.0
    word_baseline = 82.0
    # 用实际墨迹右沿定位印章，避免字偶距造成视觉空隙漂移
    word_right_edge = word_x + word_r
    seal_x = round(word_right_edge + 21.0 - 1.2, 2)
    seal_y = 24.0
    seal_size = 60.0
    stroke_x = round(seal_x + seal_size + 22.0, 2)
    stroke_w = 50.0
    view_w = round(stroke_x + stroke_w + 8.0, 2)

    num_size = 31.0
    num_d, num_w, num_l, num_r = text_run("30", num_size, 700, -1.0)
    # 让数字墨迹在印章内水平、垂直居中
    ink_w = num_r - num_l
    num_tx = seal_x + seal_size / 2.0 - (num_l + ink_w / 2.0)
    num_baseline = seal_y + seal_size / 2.0 + 0.36 * num_size

    def col(c, mono_c):
        return mono_c if mono else c

    if mono:
        seal_fill = INK
        seal_ring = 'stroke="#f4efe5" stroke-opacity=".55"'
        num_fill = PAPER_HI
        stroke_fill = INK
    else:
        seal_fill = ACCENT
        seal_ring = 'stroke="#fffdf7" stroke-opacity=".55"'
        num_fill = PAPER_HI
        stroke_fill = ACCENT

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {view_w:g} 112" role="img" aria-label="한글 30 로고{' 흑백' if mono else ''}">
  <title>한글 30{' — 单色版' if mono else ''}</title>
  <path d="{word_d}" transform="translate({word_x:g} {word_baseline:g})" fill="{INK}"/>
  <g transform="translate({seal_x:g} {seal_y:g}) rotate(-2 30 30)">
    <rect width="60" height="60" rx="6.5" fill="{seal_fill}"/>
    <rect x="4.2" y="4.2" width="51.6" height="51.6" rx="4.2" fill="none" {seal_ring} stroke-width="1.3"/>
  </g>
  <path d="{num_d}" transform="translate({num_tx:.2f} {num_baseline:.2f}) rotate(-2 {seal_x + 30:g} {seal_y + 30:g})" fill="{num_fill}"/>
  <rect x="{stroke_x:g}" y="51.5" width="{stroke_w:g}" height="5" rx="2.5" fill="{stroke_fill}"/>
</svg>
'''


def seal():
    num_size = 32.0
    num_d, num_w, num_l, num_r = text_run("30", num_size, 700, -1.0)
    ink_w = num_r - num_l
    tx = 32.0 - (num_l + ink_w / 2.0)
    baseline = 32.0 + 0.36 * num_size
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="한글 30 낙관">
  <title>한글 30 日印</title>
  <rect width="64" height="64" rx="7" fill="{ACCENT}"/>
  <rect x="4.5" y="4.5" width="55" height="55" rx="4.5" fill="none" stroke="{PAPER_HI}" stroke-opacity=".55" stroke-width="1.4"/>
  <path d="{num_d}" transform="translate({tx:.2f} {baseline:.2f})" fill="{PAPER_HI}"/>
</svg>
'''


if __name__ == "__main__":
    (BRAND / "logo-lockup.svg").write_text(lockup(False), "utf-8")
    (BRAND / "logo-lockup-ink.svg").write_text(lockup(True), "utf-8")
    (BRAND / "seal-30.svg").write_text(seal(), "utf-8")
    print("brand svg regenerated")