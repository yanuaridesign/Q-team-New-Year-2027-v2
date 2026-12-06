"""Interactive hooks added on top of the converted Figma markup.

The Figma export is static; here we tag the nodes that must react
(buttons, slider controls, quiz answers) so site.js can drive them.
"""
import re

SHORTS = ['X-V-_-BKSyE', 'UanRiI0vdX4', 'iRZCVEZX3Ro', 'tG47x329RkE',
          'xCwbgq3bYDA', 'J8JE70NViXc', '7FUvqIqwxYM']


def tag(html, nid, attrs):
    """Add attributes to the opening tag of the node with this data-node-id."""
    needle = f'data-node-id="{nid}"'
    if needle not in html:
        raise KeyError(nid)
    return html.replace(needle, f'{needle} {attrs}', 1)


def span(html, nid):
    """(start, end) of the whole element with this data-node-id."""
    i = html.index(f'data-node-id="{nid}"')
    start = html.rindex('<', 0, i)
    name = re.match(r'<(\w+)', html[start:]).group(1)
    depth = 0
    for m in re.compile(r'<(/?)' + name + r'\b[^>]*?(/?)>').finditer(html, start):
        if m.group(1):
            depth -= 1
        elif not m.group(2):
            depth += 1
        if depth == 0:
            return start, m.end()
    raise ValueError(nid)


def remove(html, nid):
    a, b = span(html, nid)
    return html[:a] + html[b:]


def contour_shadows(html):
    """Figma drop shadows on cut-out PNGs follow the outline: box-shadow would draw a square."""
    from pathlib import Path
    from PIL import Image
    root = Path(__file__).resolve().parent.parent

    def has_alpha(src):
        f = root / src
        if not f.exists() or f.suffix == '.svg':
            return False
        im = Image.open(f)
        return im.mode in ('RGBA', 'LA') and im.getchannel('A').getextrema()[0] < 128

    def fix(m):
        tag = m.group(0)
        sh = re.search(r'\sshadow-\[([^\]]+)\]', tag)
        img = re.search(r'src="([^"]+)"', html[m.end():m.end() + 700])
        if not sh or not img or not has_alpha(img.group(1)):
            return tag
        x, y, blur, _spread, *col = sh.group(1).split('_')
        val = f'drop-shadow({x} {y} {blur} {"_".join(col)})'
        tag = tag.replace(sh.group(0), '', 1)
        if ' style="' in tag:
            return tag.replace(' style="', f' style="filter:{val};', 1)
        return tag[:-1] + f' style="filter:{val}">'
    return re.sub(r'<div class="[^"]*\sshadow-\[[^"]*"[^>]*>', fix, html)


# Halimun capitals are PNGs cropped to the glyph; Figma places the text box, so the glyph
# sits this far from the box corner (absoluteRenderBounds − absoluteBoundingBox).
GLYPH_OFFSET = {'H.png': (4.36, -35.02), 'K.png': (-8.59, -67.71), 'B.png': (-3.36, -23.87),
                'P.png': (14.0, -4.69), 'O.png': (2.87, -3.15), 'A.png': (1.96, -40.02)}


def place_glyphs(html):
    def fix(m):
        dx, dy = GLYPH_OFFSET[m.group(1)]
        # absolute, so it works the same inside a plain text box and inside the centred box of a rotated letter
        return m.group(0).replace('display:block', f'display:block;position:absolute;left:{dx}px;top:{dy}px')
    return re.sub(r'<img src="assets/raster/(\w\.png)"[^>]*>', fix, html)


# auto-layout wrappers that Figma clips: their buttons, dots and shadows grow on hover and got cut
UNCLIP = ['106:10', '106:711', '106:1086', '106:1088', '106:1070']


def unclip(html):
    for nid in UNCLIP:
        m = re.search(r'<div class="([^"]*)" data-node-id="' + re.escape(nid) + '"', html)
        if m and 'overflow-clip' in m.group(1):
            html = html.replace(m.group(0), m.group(0).replace(' overflow-clip', '').replace('overflow-clip ', ''), 1)
    return html


def link(html, nid, href, label):
    return tag(html, nid, f'data-href="{href}" role="link" tabindex="0" aria-label="{label}"')


def patch(slug, html):
    html = contour_shadows(html)
    html = place_glyphs(html)
    html = unclip(html)
    # page background shows through, so the falling snow can sit behind every object
    html = html.replace('bg-[#fbfaf7] ', '', 1) if html.startswith('<div class="bg-[#fbfaf7] ') else html
    if slug == '01-hero':
        html = html.replace(' loading="lazy"', '')
        html = link(html, '36:1328', '#kviz', 'Залишити заявку')
        html = tag(html, '36:1329', 'data-href="#kviz"')
    elif slug == '05-syuzhety':
        # photo keeps the Figma card proportion (426 × 200) at every width instead of a fixed 200 px height
        old = '.qp__photo{position:relative;height:200px;'
        assert old in html
        html = html.replace(old, '.qp__photo{position:relative;aspect-ratio:426/200;height:auto;')
        # filters and «show more»: the grid grows or shrinks smoothly, new cards rise in one after another
        old = "    grid.innerHTML = list.slice(0,shown).map(card).join('');"
        assert old in html
        html = html.replace(old, """    var key = JSON.stringify([state.occasion,state.type,state.size,state.time]);
    var same = grid.dataset.key === key, keep = same ? grid.children.length : 0, h0 = grid.offsetHeight;
    grid.innerHTML = list.slice(0,shown).map(card).join('');
    grid.dataset.key = key;
    [].forEach.call(grid.children, function(c,i){ if(i>=keep){ c.classList.add('qp-in'); c.style.animationDelay=((i-keep)*55)+'ms'; } });
    var h1 = grid.offsetHeight;
    if (h0 && h0 !== h1 && grid.animate) { grid.style.overflow='hidden'; grid.animate([{height:h0+'px'},{height:h1+'px'}],{duration:500,easing:'cubic-bezier(.22,1,.36,1)'}).onfinish=function(){ grid.style.overflow=''; }; }""")
    elif slug == '02-vam-do-nas':
        html = html.replace('bg-[#fbfaf7] h-[2400px]', 'h-[2400px]', 1)
        # Figma 36:1753 «Вам до нас · v2»: shorter frame, smaller photo with neighbours peeking in,
        # controls under the photo, stamp starts in the middle of the benefits grid
        html = html.replace('<div class="h-[2323px] overflow-clip', '<div class="h-[2030px] overflow-clip', 1)
        moves = {
            '106:7': '-translate-x-1/2 absolute h-[742.527px] left-1/2 top-[1151.74px] w-[1220.592px]',
            '106:8': '-translate-x-1/2 absolute content-stretch flex gap-[24.369px] items-center left-1/2 top-[1940.75px]',
            '106:22': 'absolute h-[496px] left-[calc(30%+98.71px)] top-[1223.84px] w-[400px]',
            '106:223': None,
        }
        for nid, cls in moves.items():
            m = re.search(r'<div class="([^"]*)" data-node-id="' + nid + '"', html)
            if cls is None:   # logo strip: only its top changed
                cls = m.group(1).replace('top-[1058px]', 'top-[1008.12px]')
            html = html.replace(m.group(0), f'<div class="{cls}" data-node-id="{nid}"', 1)
        for nid in ('106:267', '106:271', '106:272', '106:273', '106:355'):   # medal stamp and garland are gone from the frame
            if f'data-node-id="{nid}"' in html:
                html = remove(html, nid)
    elif slug == '03-yak-proyde':
        html = link(html, '106:470', '#kviz', 'Розрахувати вартість')
    elif slug == '04-kviz':
        # the static answers of question 1 are drawn again by motion.js for all 3 questions + form
        for nid in ('106:540', '106:542', '106:544', '106:546', '106:548', '106:554', '106:560', '106:566'):
            html = remove(html, nid)
        html = html[:html.rindex('</div>')] + '<div class="quiz" id="quiz"></div></div>'
    elif slug == '08-a-mozhe':
        html = link(html, '106:1075', '#kviz', 'Забронювати дату')
        html = tag(html, '106:1076', 'data-href="#kviz"')
        # three grey placeholders → one horizontal track with all shorts
        for nid in ('106:1083', '106:1084'):
            html = re.sub(r'<div [^>]*data-node-id="' + nid + r'"[^>]*></div>', '', html)
        cards = ''.join(
            f'<div class="short" role="button" tabindex="0" data-yt="{v}" aria-label="Дивитися відео {i + 1} з 7">'
            f'<img src="https://i.ytimg.com/vi/{v}/oar2.jpg" alt="" decoding="async"' + (' loading="lazy"' if i > 2 else '') + f''
            f' onerror="this.onerror=null;this.src=\'https://i.ytimg.com/vi/{v}/hqdefault.jpg\'">'
            f'<span class="short__play" aria-hidden="true"></span></div>'
            for i, v in enumerate(SHORTS))
        html = re.sub(r'<div [^>]*data-node-id="106:1085"[^>]*></div>',
                      '<div class="shorts absolute left-[60px] top-[1256.23px] w-[1060px] h-[504px]" '
                      'data-node-id="106:1085" aria-label="Відео від команд"><div class="shorts__track">'
                      + cards + '</div></div>', html)
        html = tag(html, '106:1087', 'data-shorts="prev" role="button" tabindex="0" aria-label="Попереднє відео"')
        html = tag(html, '106:1099', 'data-shorts="next" role="button" tabindex="0" aria-label="Наступне відео"')
        html = tag(html, '106:1088', 'data-shorts="dots"')
    return html
