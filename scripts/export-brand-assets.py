#!/usr/bin/env python3
"""导出开源发布与完整品牌所需的位图资产到 brand/exports/。

依赖 Pillow、fontTools 与 scripts/make-icons.py 的几何定义；在 Windows 上使用系统
Microsoft YaHei 绘制中文。可重复运行，输出确定尺寸的 PNG / ICO。

用法：python scripts/export-brand-assets.py
"""
from __future__ import annotations

import importlib.util
import shutil
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BRAND = ROOT / "brand"
EXPORTS = BRAND / "exports"

spec = importlib.util.spec_from_file_location("make_icons", ROOT / "scripts" / "make-icons.py")
mi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mi)

PAPER = mi.PAPER
PAPER_HI = mi.PAPER_HI
INK = mi.INK
MUTED = mi.MUTED
ACCENT = mi.ACCENT
ACCENT_REVERSE = (217, 92, 69, 255)  # #d95c45
TRANSPARENT = (0, 0, 0, 0)
S = 2  # 2x 超采样


def lockup_raster(width: int, mode: str = "color") -> Image.Image:
    """按 brand/logo-lockup.svg 的几何绘制透明底横版标识。"""
    target_w = width
    target_h = round(112.0 * width / 291.42)
    W, H = target_w * S, target_h * S
    im = Image.new("RGBA", (W, H), TRANSPARENT)
    d = ImageDraw.Draw(im)
    k = W / 291.42
    fs = max(12, int(round(68.0 * k)))
    tracking = -2.5 * k
    placements, ink_l, ink_r = mi.measure_word("한글", fs, tracking)
    word_w = ink_r - ink_l
    seal_s = 60.0 * k
    gap1 = 21.0 * k
    gap2 = 22.0 * k
    stroke_w = 50.0 * k
    stroke_h = max(2.0, 5.0 * k)
    total = word_w + gap1 + seal_s + gap2 + stroke_w
    left = (W - total) / 2.0
    cx = W / 2.0
    cy = H / 2.0

    if mode == "ink":
        word_fill, seal_fill, ring_rgba, num_fill, stroke_fill = INK, INK, (*PAPER[:3], 140), PAPER_HI, INK
    elif mode == "reverse":
        word_fill, seal_fill, ring_rgba, num_fill, stroke_fill = PAPER_HI, PAPER_HI, (*INK[:3], 110), INK, ACCENT_REVERSE
    else:
        word_fill, seal_fill, ring_rgba, num_fill, stroke_fill = INK, ACCENT, (*PAPER_HI[:3], 140), PAPER_HI, ACCENT

    ft = mi.kr_font(600, fs)
    baseline = cy + 26.0 * k
    start = left - ink_l
    for ch, x in placements:
        d.text((start + x, baseline), ch, font=ft, fill=word_fill, anchor="ls")

    # 30 日印（微旋 -2°，与 SVG 一致）
    seal_cx = left + word_w + gap1 + seal_s / 2.0
    seal_cy = cy - 2.0 * k
    s = max(16, int(round(seal_s)))
    tile = Image.new("RGBA", (s, s), TRANSPARENT)
    td = ImageDraw.Draw(tile)
    mi.rounded(td, (0, 0, s - 1, s - 1), s * 0.108, fill=seal_fill)
    inset = s * 0.075
    mi.rounded(td, (inset, inset, s - inset, s - inset), s * 0.07, outline=ring_rgba, width=max(1, round(s * 0.024)))
    num_ft = mi.kr_font(700, max(8, round(s * 0.51)))
    td.text((s / 2, s * 0.515), "30", font=num_ft, fill=num_fill, anchor="mm")
    tile = tile.rotate(2, resample=Image.BICUBIC, expand=True)
    im.alpha_composite(tile, (int(round(seal_cx - tile.width / 2)), int(round(seal_cy - tile.height / 2))))

    sx = left + word_w + gap1 + seal_s + gap2
    sy = seal_cy - stroke_h / 2.0
    mi.rounded(d, (sx, sy, sx + stroke_w, sy + stroke_h), stroke_h / 2.0, fill=stroke_fill)
    return im.resize((target_w, target_h), Image.LANCZOS)


def save_icon_png(size: int, name: str, rounded: bool = True, round_circle: bool = False):
    if rounded:
        im = mi.legacy_icon(size, round_icon=round_circle)
    else:
        # 满版纸底方形（iOS / GitHub 头像会自动加圆角或圆形遮罩）
        ss = 4
        s = size * ss
        im = Image.new("RGBA", (s, s), PAPER)
        d = ImageDraw.Draw(im)
        inset = s * 0.03125
        mi.rounded(d, (inset, inset, s - inset, s - inset), s * 0.12, outline=(*INK[:3], 14), width=max(1, round(s * 0.004)))
        mi.draw_mark(im, s / 2.0, s / 2.0, s * 0.74, hole=PAPER)
        im = im.resize((size, size), Image.LANCZOS)
    im.save(EXPORTS / name)


def social_card() -> Image.Image:
    W, H = 1280 * S, 640 * S
    im = Image.new("RGBA", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    mi.rounded(d, (36 * S, 36 * S, W - 36 * S, H - 36 * S), 18 * S, outline=(*INK[:3], 24), width=max(2, 2 * S))

    # 左栏：品牌主张
    eyebrow_font = mi.cn_font(17 * S)
    d.text((88 * S, 90 * S), "OPEN SOURCE  ·  30 天离线韩文练习册", font=eyebrow_font, fill=MUTED, anchor="lm")
    mi.rounded(d, (88 * S, 112 * S, 154 * S, 116 * S), 2 * S, fill=ACCENT)
    lock = lockup_raster(620 * S, "color")
    im.alpha_composite(lock, (round(120 * S), round(150 * S)))

    promise_font = mi.cn_font(34 * S)
    d.text((430 * S, 438 * S), "一天一页，30 天开口。", font=promise_font, fill=INK, anchor="mm")
    en_font = mi.cn_font(22 * S)
    d.text((430 * S, 482 * S), "One page a day. Speak in 30.", font=en_font, fill=MUTED, anchor="mm")
    meta_font = mi.cn_font(17 * S)
    d.text((88 * S, 584 * S), "github.com/listen808/hangul-30", font=meta_font, fill=MUTED, anchor="lm")
    d.text((1192 * S, 584 * S), "MIT License  ·  40 音 · 30 天", font=meta_font, fill=MUTED, anchor="rm")

    # 右栏：ㅎ 标记 + 30 格稿纸
    mi.draw_mark(im, 1020 * S, 238 * S, 300 * S, hole=PAPER)
    mi.draw_grid(im, 1020 * S, 402 * S, 14 * S, 5.5 * S, alpha=0.9)
    return im.resize((1280, 640), Image.LANCZOS)


def readme_hero() -> Image.Image:
    W, H = 1600 * S, 600 * S
    im = Image.new("RGBA", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    mi.rounded(d, (30 * S, 30 * S, W - 30 * S, H - 30 * S), 18 * S, outline=(*INK[:3], 24), width=max(2, 2 * S))

    eyebrow_y = 76 * S
    kr_part = "한글 30"
    rest_part = "  ·  HANGUL 30  ·  OPEN SOURCE"
    kr_ft = mi.kr_font(600, 18 * S)
    cn_ft = mi.cn_font(17 * S)
    x = 92 * S
    d.text((x, eyebrow_y), kr_part, font=kr_ft, fill=MUTED, anchor="lm")
    x += kr_ft.getlength(kr_part)
    d.text((x, eyebrow_y), rest_part, font=cn_ft, fill=MUTED, anchor="lm")
    mi.rounded(d, (92 * S, 100 * S, 158 * S, 104 * S), 2 * S, fill=ACCENT)

    lock = lockup_raster(760 * S, "color")
    im.alpha_composite(lock, (round(118 * S), round(140 * S)))

    d.text((560 * S, 428 * S), "一天一页，30 天开口。", font=mi.cn_font(36 * S), fill=INK, anchor="mm")
    d.text((560 * S, 474 * S), "One page a day. Speak in 30.", font=mi.cn_font(23 * S), fill=MUTED, anchor="mm")
    d.text((92 * S, 524 * S), "github.com/listen808/hangul-30", font=mi.cn_font(18 * S), fill=MUTED, anchor="lm")
    d.text((92 * S, 556 * S), "40 音 · 30 天 · 387 张卡 · 完全离线", font=mi.cn_font(17 * S), fill=MUTED, anchor="lm")

    mi.draw_mark(im, 1260 * S, 232 * S, 280 * S, hole=PAPER)
    mi.draw_grid(im, 1260 * S, 402 * S, 13 * S, 5.0 * S, alpha=0.9)
    return im.resize((1600, 600), Image.LANCZOS)


def main():
    EXPORTS.mkdir(parents=True, exist_ok=True)

    # 应用图标与网页图标
    for size in (1024, 512, 256, 192, 128, 96, 64, 48, 32, 16):
        save_icon_png(size, f"app-icon-{size}.png")
    save_icon_png(512, "app-icon-round-512.png", round_circle=True)
    save_icon_png(256, "app-icon-round-256.png", round_circle=True)
    save_icon_png(180, "apple-touch-icon.png", rounded=False)
    save_icon_png(1024, "github-avatar.png", rounded=False)
    for size in (16, 32, 48):
        save_icon_png(size, f"favicon-{size}.png")

    ico_src = mi.legacy_icon(256, False)
    ico_src.save(
        EXPORTS / "app-icon.ico",
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    shutil.copyfile(EXPORTS / "app-icon.ico", EXPORTS / "favicon.ico")

    # 透明标记与横版标识
    for size, name in ((1024, "brand-mark-1024.png"), (512, "brand-mark-512.png"), (256, "brand-mark-256.png")):
        im = Image.new("RGBA", (size * 2, size * 2), TRANSPARENT)
        mi.draw_mark(im, size, size, size * 1.25, hole=TRANSPARENT)
        im.resize((size, size), Image.LANCZOS).save(EXPORTS / name)

    lockup_raster(1600, "color").save(EXPORTS / "logo-lockup.png")
    lockup_raster(1600, "ink").save(EXPORTS / "logo-lockup-ink.png")
    lockup_raster(1600, "reverse").save(EXPORTS / "logo-lockup-reverse.png")

    social_card().save(EXPORTS / "github-social-preview.png")
    readme_hero().save(EXPORTS / "readme-hero.png")

    print(f"brand exports written: {EXPORTS}")


if __name__ == "__main__":
    main()