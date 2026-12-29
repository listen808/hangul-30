#!/usr/bin/env python3
"""从项目内置 Noto Serif KR 子集生成自包含的韩文标识 SVG（文字转路径，不依赖系统字体）。

生成：
- logo-lockup.svg / logo-lockup-ink.svg / logo-lockup-reverse.svg
- logo-stacked.svg / logo-stacked-ink.svg / logo-stacked-reverse.svg
- mark-hangul30.svg / mark-hangul30-reverse.svg
- seal-30.svg
"""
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
# 深底反白时提高朱红短线的明度，保证在墨色纸面上可辨
ACCENT_REVERSE = "#d95c45"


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


def palette(mode):
    """返回横版标识配色：(字标, 印章底, 印章内环, 数字, 短线)。"""
    if mode == "ink":
        return INK, INK, ('stroke="#f4efe5" stroke-opacity=".55"',), PAPER_HI, INK
    if mode == "reverse":
        return PAPER_HI, PAPER_HI, ('stroke="#211f1a" stroke-opacity=".42"',), INK, ACCENT_REVERSE
    return INK, ACCENT, ('stroke="#fffdf7" stroke-opacity=".55"',), PAPER_HI, ACCENT


MODE_LABEL = {"color": "", "ink": " — 单色版", "reverse": " — 深底反白版"}


def lockup_svg(mode="color"):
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

    word_fill, seal_fill, seal_ring, num_fill, stroke_fill = palette(mode)

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {view_w:g} 112" role="img" aria-label="한글 30 로고{' 흑백' if mode == 'ink' else ' 반전' if mode == 'reverse' else ''}">
  <title>한글 30{MODE_LABEL[mode]}</title>
  <path d="{word_d}" transform="translate({word_x:g} {word_baseline:g})" fill="{word_fill}"/>
  <g transform="translate({seal_x:g} {seal_y:g}) rotate(-2 30 30)">
    <rect width="60" height="60" rx="6.5" fill="{seal_fill}"/>
    <rect x="4.2" y="4.2" width="51.6" height="51.6" rx="4.2" fill="none" {seal_ring[0]} stroke-width="1.3"/>
  </g>
  <path d="{num_d}" transform="translate({num_tx:.2f} {num_baseline:.2f}) rotate(-2 {seal_x + 30:g} {seal_y + 30:g})" fill="{num_fill}"/>
  <rect x="{stroke_x:g}" y="51.5" width="{stroke_w:g}" height="5" rx="2.5" fill="{stroke_fill}"/>
</svg>
'''


def stacked_svg(mode="color"):
    """上下组合标识：ㅎ 标记在上、横版字标在下；用于头像/封面/竖版物料。"""
    word_fill, seal_fill, seal_ring, num_fill, stroke_fill = palette(mode)
    mark_ink = PAPER_HI if mode == "reverse" else INK
    mark_accent = ACCENT_REVERSE if mode == "reverse" else ACCENT

    # 内嵌横版字标（直接复用 lockup_svg 的路径与坐标）
    size = 68
    tracking = -2.5
    word_d, word_w, word_l, word_r = text_run("한글", size, 600, tracking)
    word_x = 4.0
    word_baseline = 82.0
    word_right_edge = word_x + word_r
    seal_x = round(word_right_edge + 21.0 - 1.2, 2)
    seal_y = 24.0
    stroke_x = round(seal_x + 60.0 + 22.0, 2)
    lock_w = round(stroke_x + 50.0 + 8.0, 2)

    num_d, num_w, num_l, num_r = text_run("30", 31.0, 700, -1.0)
    ink_w = num_r - num_l
    num_tx = seal_x + 30.0 - (num_l + ink_w / 2.0)
    num_baseline = seal_y + 30.0 + 0.36 * 31.0

    # 240 宽画布：标记 128 居中，横版字标 0.64 倍居中
    mark_x, mark_y = 56.0, 6.0
    lock_scale = 0.64
    lock_tx = (240.0 - lock_w * lock_scale) / 2.0
    lock_ty = 150.0
    view_h = round(lock_ty + 112.0 * lock_scale + 8.0, 2)

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 {view_h:g}" role="img" aria-label="한글 30 스택 로고{' 흑백' if mode == 'ink' else ' 반전' if mode == 'reverse' else ''}">
  <title>한글 30{MODE_LABEL[mode]}（上下组合）</title>
  <g transform="translate({mark_x:g} {mark_y:g})">
    <g fill="{mark_ink}">
      <rect x="60" y="25" width="8" height="13" rx="1.5"/>
      <rect x="38" y="38" width="52" height="9" rx="2"/>
      <path fill-rule="evenodd" d="M64 56C77.8 56 89 64.1 89 74C89 83.9 77.8 92 64 92C50.2 92 39 83.9 39 74C39 64.1 50.2 56 64 56ZM64 65.5C58.1 65.5 53.5 69.3 53.5 74C53.5 78.7 58.1 82.5 64 82.5C69.9 82.5 74.5 78.7 74.5 74C74.5 69.3 69.9 65.5 64 65.5Z"/>
    </g>
    <rect x="42.5" y="103" width="43" height="5" rx="2.5" fill="{mark_accent}"/>
  </g>
  <g transform="translate({lock_tx:.2f} {lock_ty:g}) scale({lock_scale:g})">
    <path d="{word_d}" transform="translate({word_x:g} {word_baseline:g})" fill="{word_fill}"/>
    <g transform="translate({seal_x:g} {seal_y:g}) rotate(-2 30 30)">
      <rect width="60" height="60" rx="6.5" fill="{seal_fill}"/>
      <rect x="4.2" y="4.2" width="51.6" height="51.6" rx="4.2" fill="none" {seal_ring[0]} stroke-width="1.3"/>
    </g>
    <path d="{num_d}" transform="translate({num_tx:.2f} {num_baseline:.2f}) rotate(-2 {seal_x + 30:g} {seal_y + 30:g})" fill="{num_fill}"/>
    <rect x="{stroke_x:g}" y="51.5" width="50" height="5" rx="2.5" fill="{stroke_fill}"/>
  </g>
</svg>
'''


def mark_svg(mode="color"):
    ink = PAPER_HI if mode == "reverse" else INK
    accent = ACCENT_REVERSE if mode == "reverse" else ACCENT
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="한글 30 브랜드 마크{' 반전' if mode == 'reverse' else ''}">
  <title>한글 30 ㅎ 标记{' — 深底反白版' if mode == 'reverse' else ''}</title>
  <g fill="{ink}">
    <rect x="60" y="25" width="8" height="13" rx="1.5"/>
    <rect x="38" y="38" width="52" height="9" rx="2"/>
    <path fill-rule="evenodd" d="M64 56C77.8 56 89 64.1 89 74C89 83.9 77.8 92 64 92C50.2 92 39 83.9 39 74C39 64.1 50.2 56 64 56ZM64 65.5C58.1 65.5 53.5 69.3 53.5 74C53.5 78.7 58.1 82.5 64 82.5C69.9 82.5 74.5 78.7 74.5 74C74.5 69.3 69.9 65.5 64 65.5Z"/>
  </g>
  <rect x="42.5" y="103" width="43" height="5" rx="2.5" fill="{accent}"/>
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
    for mode in ("color", "ink", "reverse"):
        suffix = "" if mode == "color" else f"-{mode}"
        (BRAND / f"logo-lockup{suffix}.svg").write_text(lockup_svg(mode), "utf-8")
        (BRAND / f"logo-stacked{suffix}.svg").write_text(stacked_svg(mode), "utf-8")
    (BRAND / "mark-hangul30.svg").write_text(mark_svg("color"), "utf-8")
    (BRAND / "mark-hangul30-reverse.svg").write_text(mark_svg("reverse"), "utf-8")
    (BRAND / "seal-30.svg").write_text(seal(), "utf-8")
    print("brand svg regenerated")