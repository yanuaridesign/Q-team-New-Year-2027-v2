"""Heavy Figma SVGs (glittery stars and sparkles traced into 150-400 KB of path data) become small WebPs.

Each SVG over 20 KB is drawn by headless Edge on a transparent page at 4x its own size
(enough for a 1920 canvas zoomed to 2560 px on a 2x screen, and for the 390 px phone frames at 3x),
then saved next to it as .webp; build.py serves the .webp wherever the page asks for that .svg.
"""
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
K = 4
LIMIT = 20000

tmp = Path(tempfile.mkdtemp())
for f in sorted(ROOT.glob('assets/**/*.svg')):
    if f.stat().st_size <= LIMIT:
        continue
    out = f.with_suffix('.webp')
    if out.exists() and out.stat().st_mtime > f.stat().st_mtime and '--force' not in sys.argv:
        continue
    head = f.read_text(encoding='utf-8')[:600]
    w = float(re.search(r'width="([\d.]+)"', head).group(1))
    h = float(re.search(r'height="([\d.]+)"', head).group(1))
    W, H = max(1, round(w * K)), max(1, round(h * K))
    page = tmp / 'p.html'
    page.write_text(f'<!DOCTYPE html><html><body style="margin:0;background:transparent">'
                    f'<img src="{f.as_uri()}" style="display:block;width:{W}px;height:{H}px"></body></html>', encoding='utf-8')
    png = tmp / 'out.png'
    if png.exists():
        png.unlink()
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                    f'--window-size={W},{max(H, 1)}', '--default-background-color=00000000',
                    f'--screenshot={png}', page.as_uri()], capture_output=True, timeout=90)
    im = Image.open(png).convert('RGBA').crop((0, 0, W, H))
    im.save(out, 'WEBP', quality=88, method=6)
    print(f'{f.relative_to(ROOT)}  {f.stat().st_size // 1024} KB -> {out.stat().st_size // 1024} KB  {W}x{H}')
