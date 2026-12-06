"""Assemble index.html from sections/*.html in landing order.

Each Figma frame is laid out on a 1920 px canvas and zoomed to the window width,
so the page matches the design 1:1 at any desktop size.
"""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from patches import patch

ROOT = Path(__file__).resolve().parent.parent

# slug, height of the Figma frame (px), anchor id
SECTIONS = [
    ('01-hero', 1030, 'top'),
    ('02-vam-do-nas', 2030, 'pro-nas'),
    ('03-yak-proyde', 1123, 'programa'),
    ('04-kviz', 924, 'kviz'),
    ('05-syuzhety', 0, 'syuzhety'),       # live block, own height
    ('06-bezpeka', 1041, 'bezpeka'),
    ('07-veduchi', 1158, 'veduchi'),
    ('08-a-mozhe', 1894, 'vidguky'),
]

parts = []
for slug, h, anchor in SECTIONS:
    f = ROOT / 'sections' / f'{slug}.html'
    if not f.exists():
        continue
    body = patch(slug, f.read_text(encoding='utf-8'))
    if not h:  # responsive block with its own layout, not a zoomed canvas
        parts.append(f'<div class="sec sec--live" id="{anchor}" data-slug="{slug}">\n{body}\n</div>')
        continue
    style = f' style="height:{h}px"'
    parts.append(f'<section class="sec" id="{anchor}" data-slug="{slug}"><div class="frame"{style}>\n{body}\n</div></section>')

tpl = (ROOT / 'tools' / 'index.tpl.html').read_text(encoding='utf-8')
(ROOT / 'index.html').write_text(tpl.replace('<!--SECTIONS-->', '\n'.join(parts)), encoding='utf-8')
print('index.html:', len(parts), 'sections')
