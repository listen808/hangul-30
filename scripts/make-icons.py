#!/usr/bin/env python3
"""生成 한글 30 的 Android 图标与启动图：奶油纸底 + ㅎ + 朱红短线。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "android" / "app" / "src" / "main" / "res"
CREAM = (243, 237, 226, 255)
INK = (35, 33, 27, 255)
ACCENT = (166, 61, 47, 255)
FONT_PATH = "C:/Windows/Fonts/malgunbd.ttf"
SCALE = 4


def font(size):
    return ImageFont.truetype(FONT_PATH, int(size))


def glyph(draw, w, h, ratio, color=INK, accent=True):
    f = font(min(w, h) * ratio)
    draw.text((w / 2, h * 0.46), "ㅎ", font=f, fill=color, anchor="mm")
    if accent:
        lw, lh = w * 0.22, h * 0.018
        draw.rounded_rectangle(
            (w / 2 - lw / 2, h * 0.79, w / 2 + lw / 2, h * 0.79 + lh),
            radius=lh / 2, fill=ACCENT
        )


def legacy(size, round_icon=False):
    s = size * SCALE
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if round_icon:
        d.ellipse((0, 0, s - 1, s - 1), fill=CREAM)
    else:
        d.rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.22), fill=CREAM)
    glyph(d, s, s, 0.56)
    return im.resize((size, size), Image.LANCZOS)


def foreground(size):
    s = size * SCALE
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    glyph(ImageDraw.Draw(im), s, s, 0.46)
    return im.resize((size, size), Image.LANCZOS)


def splash(w, h):
    sw, sh = w * 2, h * 2
    im = Image.new("RGBA", (sw, sh), CREAM)
    d = ImageDraw.Draw(im)
    glyph(d, sw, sh, 0.34)
    f = font(min(sw, sh) * 0.065)
    d.text((sw / 2, sh * 0.72), "한글 30", font=f, fill=INK, anchor="mm")
    return im.resize((w, h), Image.LANCZOS)


for density, size in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
    folder = RES / f"mipmap-{density}"
    legacy(size).save(folder / "ic_launcher.png")
    legacy(size, True).save(folder / "ic_launcher_round.png")
    foreground(round(size * 2.25)).save(folder / "ic_launcher_foreground.png")

for p in list(RES.glob("drawable*/splash.png")):
    with Image.open(p) as im:
        splash(im.width, im.height).save(p)

print("icons and splashes regenerated")
