"""Assemble index.html from sections/*.html in landing order.

Each Figma frame is laid out on a 1920 px canvas and zoomed to the window width,
so the page matches the design 1:1 at any desktop size.
"""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from patches import patch

ROOT = Path(__file__).resolve().parent.parent

# slug, height of the Figma frame (px), anchor id; mobile twin: slug(s), heights, anchor
SECTIONS = [
    ('01-hero', 1030, 'top', [('m01-hero', 1879)]),
    ('02-vam-do-nas', 2030, 'pro-nas', []),            # on mobile it is part of m01-hero
    ('03-yak-proyde', 1088, 'programa', [('m03a', 866), ('m03b', 910), ('m03c', 866), ('m03d', 903), ('m03e', 866)]),
    ('04-kviz', 924, 'kviz', [('m04-kviz', 653)]),
    ('05-syuzhety', 0, 'syuzhety', None),               # live block, own height, shared by both layouts
    ('09-video', 1064, 'video', [('m09-video', 468)]),  # hand-built slider (Figma 199:3 / 207:2)
    ('06-bezpeka', 1041, 'bezpeka', [('m06-bezpeka', 1570)]),
    ('07-veduchi', 1158, 'veduchi', [('m07-veduchi', 967)]),
    ('08-a-mozhe', 1894, 'vidguky', [('m08-a-mozhe', 2182)]),
    ('10-keysy', 0, 'keysy', [('m10-keysy', 0)]),        # tools/gen_keysy.py; 0 = height follows the content
]
H = lambda h: f' style="height:{h}px"' if h else ''

def body(slug):
    return patch(slug, (ROOT / 'sections' / f'{slug}.html').read_text(encoding='utf-8'))

NL = '\n'
parts = []
for slug, h, anchor, mob in SECTIONS:
    if mob is None:  # responsive block with its own layout, not a zoomed canvas
        parts.append(f'<div class="sec sec--live" id="{anchor}" data-slug="{slug}">{NL}{body(slug)}{NL}</div>')
        continue
    parts.append(f'<section class="sec sec--d" id="{anchor}" data-slug="{slug}"><div class="frame"{H(h)}>{NL}{body(slug)}{NL}</div></section>')
    if mob:
        on = 1 if len(mob) > 1 else 0   # the accordion opens on «Форт Боярд», as on desktop
        frames = ''.join(f'<div class="frame frame--m{" is-on" if i == on else ""}" data-slug="{ms}"{H(mh)}>{NL}{body(ms)}{NL}</div>'
                         for i, (ms, mh) in enumerate(mob))
        parts.append(f'<section class="sec sec--m" id="{anchor}-m" data-slug="{mob[0][0]}">{frames}</section>')

# glitter stars traced into huge SVGs ship as the WebPs tools/rasterize_svgs.py draws from them
import re
def light(html):
    # pictures load as light webp; data-svg keeps the vector, which site.js swaps in later so zooming stays sharp
    def img(m):
        return f'src="{m.group(1)}.webp" data-svg="{m.group(1)}.S_V_G"' if (ROOT / (m.group(1) + '.webp')).exists() else m.group(0)
    html = re.sub(r'src="(assets/[\w/-]+)\.svg"', img, html)
    html = re.sub(r'(assets/[\w/-]+)\.svg', lambda m: m.group(1) + '.webp' if (ROOT / (m.group(1) + '.webp')).exists() else m.group(0), html)
    return html.replace('.S_V_G"', '.svg"')
parts = [light(p) for p in parts]

tpl = (ROOT / 'tools' / 'index.tpl.html').read_text(encoding='utf-8')
(ROOT / 'index.html').write_text(tpl.replace('<!--SECTIONS-->', NL.join(parts)), encoding='utf-8')
print('index.html:', len(parts), 'sections')
