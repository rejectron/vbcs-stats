#!/usr/bin/env python3
"""Generate the VBCS Stats icons from the club logo.

Usage: make_icons.py LOGO.png [OUTPUT_DIR]

LOGO.png is the round club badge on a transparent background. Writes:
  club-logo.png            384 px, transparent  (used inside the app)
  icon-192.png, icon-512.png                    (home screen / manifest)
  icon-maskable-512.png    logo inside the safe zone
  apple-touch-icon.png     180 px, opaque       (iPad home screen)
"""
import os
import sys
from PIL import Image

BG = (17, 18, 22, 255)  # near-black, like the side rail


def trimmed(path):
    img = Image.open(path).convert('RGBA')
    box = img.getbbox()
    if box:
        img = img.crop(box)
    # pad back to a square so the badge stays round
    side = max(img.size)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.alpha_composite(img, ((side - img.width) // 2, (side - img.height) // 2))
    return sq


def on_bg(logo, size, frac):
    img = Image.new('RGBA', (size, size), BG)
    n = round(size * frac)
    img.alpha_composite(logo.resize((n, n), Image.LANCZOS), ((size - n) // 2, (size - n) // 2))
    return img.convert('RGB')


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    logo = trimmed(sys.argv[1])
    out = sys.argv[2] if len(sys.argv) > 2 else 'icons'
    os.makedirs(out, exist_ok=True)

    logo.resize((384, 384), Image.LANCZOS).save(os.path.join(out, 'club-logo.png'), optimize=True)
    on_bg(logo, 512, 0.90).save(os.path.join(out, 'icon-512.png'), optimize=True)
    on_bg(logo, 192, 0.90).save(os.path.join(out, 'icon-192.png'), optimize=True)
    on_bg(logo, 512, 0.72).save(os.path.join(out, 'icon-maskable-512.png'), optimize=True)
    on_bg(logo, 180, 0.90).save(os.path.join(out, 'apple-touch-icon.png'), optimize=True)
    for f in sorted(os.listdir(out)):
        print(f, os.path.getsize(os.path.join(out, f)))


if __name__ == '__main__':
    main()
