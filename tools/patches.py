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


GLYPH_W = {'H.png': 173.0, 'K.png': 348.5, 'B.png': 92.5, 'P.png': 95.5, 'O.png': 55.5, 'A.png': 204.5}


def place_glyphs(html):
    def fix(m):
        dx, dy = GLYPH_OFFSET[m.group(1)]
        w = re.search(r'width:([\d.]+)px', m.group(0))
        k = float(w.group(1)) / GLYPH_W[m.group(1)] if w else 1   # mobile letters are smaller copies
        dx, dy = round(dx * k, 2), round(dy * k, 2)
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


def drop_snowflakes(html):
    """Static grey snowflakes from Figma: the page has them falling instead (site.js · snow)."""
    return re.sub(r'<div class="[^"]*" data-node-id="[^"]*"><img [^>]*src="assets/[^"]*/imgGroup\d+\.svg"[^>]*/></div>', '', html)



def replace_node(html, nid, new):
    """Swap the whole element with data-node-id=nid (and everything inside it) for new."""
    i = html.index(f'data-node-id="{nid}"'); start = html.rfind('<div', 0, i)
    depth, j = 0, start
    while True:
        o, c = html.find('<div', j), html.find('</div>', j)
        if o != -1 and o < c: depth += 1; j = o + 4
        else:
            depth -= 1; j = c + 6
            if depth == 0: break
    return html[:start] + new + html[j:]

def link(html, nid, href, label, popup=False):
    extra = ' data-popup' if popup else ''   # opens the Tilda pop-up; without one (bare Vercel site) goes to href
    return tag(html, nid, f'data-href="{href}"{extra} role="link" tabindex="0" aria-label="{label}"')


QP_FIGMA_CSS = """
/* ---- Figma 84:376 · desktop ---- */
.qp{position:relative;padding:30px 0 70px}
.qp__garland{position:absolute;left:-2.677vw;top:calc(-13.693vw - 30px);width:109.01vw;max-width:none;pointer-events:none;z-index:3}
.qp__garland--m{display:none}
.qp__in{position:relative;z-index:2;max-width:1920px}
.qp__title{position:relative;font-size:75px}
/* P-lemon.png is the glyph as Figma renders it (84:709, already tilted): placed at its render bounds, no extra rotation */
.qp__P{position:relative;display:inline-block;width:.9433em;height:1em;vertical-align:top}
.qp__P img{position:absolute;left:-.0465em;top:.0833em;width:1.0056em;max-width:none}
.qp__grid{gap:56px 32px;margin-top:0}
.qp__card{gap:16px}
.qp__badge{padding:6px 12px}
.qp__body{gap:16px;padding:4px 16px 16px}
.qp__name{line-height:normal}
.qp__meta{gap:8px}
.qp__desc{line-height:1}
.qp__foot{justify-content:space-between;margin-top:49px}
.qp__more{font:700 20px/1 Montserrat,Arial,sans-serif;background:transparent;border:1px solid var(--ink);border-radius:3px;padding:0 33px;height:73px}
.qp__more:hover{background:var(--ink);color:#fff}
.qp__cta{font:700 30px/1 Montserrat,Arial,sans-serif;text-transform:uppercase;padding:0 33.5px;height:73px;display:inline-flex;align-items:center;margin-left:auto}
@media (max-width:1280px){.qp__title{font-size:clamp(36px,4.6vw,75px)}}
/* ---- Figma 130:56 · phone: the 390 px frame, zoomed to the screen like the other mobile blocks ---- */
@media (max-width:599px){
  .qp{padding:79px 0 75px}
  .qp__garland{display:none}
  .qp__garland--m{display:block;left:0;top:-79px;width:100%;z-index:1}
  .qp__in{width:390px;max-width:none;padding:0 18px;margin:0 auto;zoom:var(--zm,1)}
  .qp__head{display:block;margin:0}
  .qp__title{font-size:30.377px;letter-spacing:-.6075px;line-height:normal}
  .qp__P{width:.776em;height:1.2em}
  .qp__P img{left:-.0448em;top:.213em;width:.9415em}
  .qp__filters{display:flex;flex-wrap:nowrap;justify-content:flex-end;gap:6.823px;margin:24.3px 1px 0 0}
  .qp__dd{flex:none}
  .qp__trigger{width:auto;height:29.28px;gap:6.823px;padding:0 11.372px 0 13.647px;font-size:9.098px;line-height:normal}
  .qp__trigger svg{width:8px;height:5.1px}
  .qp__menu{min-width:200px}
  .qp__opt{font-size:13px;padding:10px}
  .qp__grid{grid-template-columns:1fr;grid-auto-rows:auto;gap:28.1px;margin-top:27.4px;padding:0 2px}
  .qp__card{gap:13.146px;border-radius:6.573px}
  .qp__photo{height:164.32px;aspect-ratio:auto}
  .qp__badge{left:9.86px;top:9.86px;font-size:10.681px;padding:4.93px 9.859px}
  .qp__body{gap:13.146px;padding:3.286px 13.146px 13.146px}
  .qp__name{font-size:19.718px}
  .qp__meta{gap:6.573px}
  .qp__meta span{font-size:10.681px;padding:5.751px 9.859px;line-height:normal}
  .qp__desc{font-size:13.146px}
  .qp__actions{gap:13px;padding-top:0}
  .qp__link{font-size:13.146px}
  .qp__pick{font-size:13.146px;line-height:normal;padding:9.859px 16.432px;border-radius:2.465px}
  .qp__foot{flex-direction:column;align-items:center;gap:28px;margin-top:28px}
  .qp__more{width:auto;height:45px;font-size:15px;padding:0 32px}
  .qp__cta{width:350px;margin:0;justify-content:center;height:auto;font-size:24.648px;line-height:normal;padding:14.789px 0;border-radius:2.465px;box-shadow:4.93px 4.93px 0 var(--ink)}
  .qp__cta:hover{box-shadow:2px 2px 0 var(--ink)}
}

/* ---- tablet 600–1179 px: a 768 px frame zoomed to the screen like the other tablet blocks, cards in 3 columns ---- */
@media (min-width:600px) and (max-width:1179px){
  .qp{padding:calc(235px * var(--zt,1)) 0 calc(90px * var(--zt,1))}   /* room for the quiz garland hanging over the top */
  .qp__garland{display:none}
  .qp__in{width:768px;max-width:none;padding:0 30px;margin:0 auto;zoom:var(--zt,1)}
  .qp__head{display:block;margin:0}
  .qp__title{font-size:56px;letter-spacing:-1px;line-height:normal}
  .qp__filters{display:flex;flex-wrap:nowrap;justify-content:flex-start;gap:12px;margin:28px 0 0}
  .qp__dd{flex:1 1 0}
  .qp__trigger{width:100%;justify-content:space-between;height:48px;padding:0 16px 0 20px;font-size:16px}
  .qp__grid{grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:auto;gap:28px 18px;margin-top:32px}
  .qp__card{gap:10px;border-radius:6px}
  .qp__badge{left:8px;top:8px;font-size:11px;padding:4px 9px}
  .qp__body{gap:10px;padding:2px 12px 14px}
  .qp__name{font-size:18px;line-height:1.15}
  .qp__meta{gap:5px}
  .qp__meta span{font-size:10.5px;padding:5px 8px;line-height:normal}
  .qp__desc{font-size:12.5px;line-height:1.3}
  .qp__actions{gap:8px;padding-top:2px}
  .qp__link{font-size:12.5px}
  .qp__pick{font-size:12.5px;line-height:normal;padding:8px 13px;border-radius:2.5px}
  .qp__foot{flex-direction:row;align-items:center;justify-content:space-between;gap:20px;margin-top:40px}
  .qp__more{height:58px;font-size:17px;padding:0 28px}
  .qp__cta{margin:0;height:58px;font-size:24px;padding:0 26px;box-shadow:5px 5px 0 var(--ink)}
}
"""


QP_CHIPS_JS = """var QP_CHIPS = {
    'Різдвяний детектив': ['від 7 осіб', '1,5–2 год', 'Онлайн і наживо'],
    'Ставки зроблено': ['20–150 осіб', '2,5–3 год', 'Наживо', 'UA / EN'],
    'Спіритичний сеанс': ['від 7 осіб', '1,5–2 год', 'Онлайн і наживо', 'UA / EN'],
    'Капсула часу': ['від 7 осіб', '2,5–5 год', 'Онлайн і наживо', 'UA / EN'],
    'Елітарний квіз': ['від 4 осіб', '1,5–2 год', 'Онлайн і наживо'],
    'Форт Боярд': ['від 5 осіб', '1,5–6 год', 'Наживо'],
    'Секретна вечірка': ['30–200 осіб', '1,5–2,5 год', 'Наживо', 'UA / EN'],
    'Стаємо на крило': ['від 10 осіб', 'Онлайн і наживо', 'UA / EN'],
    'Онлайн-корпоратив у Zoom': ['від 4 осіб', '1,5–2,5 год', 'Онлайн і гібрид', 'UA / EN'],
    'Відплата': ['від 4 осіб', '1,5–2 год', 'Онлайн і наживо', 'UA / EN'],
    'Зимовий детектив': ['від 7 осіб', '1,5–2 год', 'Онлайн і наживо', 'UA / EN'],
    'Невідома планета': ['від 7 осіб', '1,5–2 год', 'Онлайн і наживо', 'UA / EN'],
    'Зимовий Орел і решка': ['від 10 осіб', '2–2,5 год', 'Наживо', 'UA / EN'],
    'Заповіт Флінта': ['8–33 особи', '1,5–2 год', 'Наживо', 'UA / EN'],
    'Десь на дикому заході': ['9–23 особи', '2–3 год', 'Наживо', 'UA / EN'],
    'Мильна опера': ['8–18 осіб', '2–3 год', 'Наживо', 'UA / EN']
  };
  var QP_PHOTO = { 'Ставки зроблено': 'assets/05/stavky.webp', 'Форт Боярд': 'assets/05/fort.webp' };
  """


def patch(slug, html):
    html = contour_shadows(html)
    html = place_glyphs(html)
    html = unclip(html)
    html = drop_snowflakes(html)
    # page background shows through, so the falling snow can sit behind every object
    html = html.replace('bg-[#fbfaf7] ', '', 1) if html.startswith('<div class="bg-[#fbfaf7] ') else html
    if slug == '01-hero':
        html = link(html, '36:1328', '#kviz', 'Залишити заявку', popup=True)
        html = tag(html, '36:1329', 'data-href="#kviz" data-popup')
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
        # Figma 84:376 (desktop) and 130:56 (mobile): garland, Halimun «Р», «Показати більше» and «Підібрати сценарій»
        html = html.replace('<h2 class="qp__title" id="qp-title">Популярні сюжети</h2>',
                            '<img class="qp__garland" src="assets/05/garland.webp" alt="" aria-hidden="true" decoding="async">'
                            '<img class="qp__garland qp__garland--m" src="assets/05/garland-m.webp" alt="" aria-hidden="true" decoding="async">'
                            '<h2 class="qp__title" id="qp-title" aria-label="Популярні сюжети">Популя<span class="qp__P" aria-hidden="true">'
                            '<img src="assets/raster/P-lemon.png" alt=""></span>ні сюжети</h2>')
        html = html.replace('<a class="qp__cta" href="#kviz">Підібрати під мою команду</a>', '<a class="qp__cta" href="#kviz">Підібрати сценарій</a>')
        old = "more.textContent = 'Показати ще '+Math.min(left,PAGE());"
        assert old in html
        html = html.replace(old, "more.textContent = 'Показати більше';")
        old = 'function PAGE(){ return 8; }'
        assert old in html
        html = html.replace(old, "function PAGE(){ return window.matchMedia('(max-width:599px)').matches ? 3 : window.matchMedia('(max-width:1179px)').matches ? 6 : 8; }")
        html = html.replace("window.matchMedia('(max-width:600px)')", "window.matchMedia('(max-width:599px)')").replace("if(MQ.addEventListener) MQ.addEventListener", "var MQ2=window.matchMedia('(max-width:1179px)'); if(MQ2.addEventListener) MQ2.addEventListener('change',function(){render();}); if(MQ.addEventListener) MQ.addEventListener")
        html = html.replace('</style>', QP_FIGMA_CSS + '</style>', 1)
        # «Обрати» and «Підібрати сценарій» open the Tilda pop-up (the plot goes into its form); only «Розрахувати вартість» leads to the quiz
        html = html.replace('"#kviz"', '"#popup:callback"')
        # chips and photos exactly as on the Figma cards
        old = 'function meta(p){ return ['
        assert old in html
        html = html.replace(old, 'function meta(p){ if (QP_CHIPS[p.name]) return QP_CHIPS[p.name]; return [', 1)
        html = html.replace('var SMART =', QP_CHIPS_JS + 'var SMART =', 1)
        html = html.replace("var root = document.getElementById('popular-plots');",
                            "PLOTS.forEach(function(p){ if (QP_PHOTO[p.name]) p.img = QP_PHOTO[p.name]; });\n  var root = document.getElementById('popular-plots');", 1)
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
        html = link(html, '133:115', '#kviz', 'Розрахувати вартість')
        # Montserrat from Google has no → glyph; Figma draws it small and thin, the fallback font draws it big
        html = re.sub(r'>\s*→\s*</p>', '><span class="tl-arrow">→</span></p>', html)
    elif slug.startswith('t03'):
        html = re.sub(r'>\s*→\s*</p>', '><span class="tl-arrow tl-arrow--t">→</span></p>', html)
    elif slug == 't04-kviz':
        # garland 174:1201: four cropped photos whose wires and bulbs were cut at their own edges;
        # one transparent render of the whole group (Figma, 2x) in the same box instead
        html = replace_node(html, '174:1201', '<img class="absolute max-w-none pointer-events-none" data-node-id="174:1201" '
                            'src="assets/t04-kviz/garland-full.webp" alt="" aria-hidden="true" decoding="async" '
                            'style="left:-280.23px;top:676.35px;width:1560.1px;height:867.21px">')
    elif slug == '04-kviz':
        # the static answers of question 1 are drawn again by motion.js for all 3 questions + form
        for nid in ('106:540', '106:542', '106:544', '106:546', '106:548', '106:554', '106:560', '106:566'):
            html = remove(html, nid)
        html = html[:html.rindex('</div>')] + '<div class="quiz" id="quiz"></div></div>'
    elif slug == '08-a-mozhe':
        html = link(html, '106:1075', '#kviz', 'Забронювати дату', popup=True)
        html = tag(html, '106:1076', 'data-href="#kviz" data-popup')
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
