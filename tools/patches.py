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


def link(html, nid, href, label):
    return tag(html, nid, f'data-href="{href}" role="link" tabindex="0" aria-label="{label}"')


def patch(slug, html):
    if slug == '01-hero':
        html = link(html, '36:1328', '#kviz', 'Залишити заявку')
        html = tag(html, '36:1329', 'data-href="#kviz"')
    elif slug == '03-yak-proyde':
        html = link(html, '106:470', '#kviz', 'Розрахувати вартість')
    elif slug == '04-kviz':
        # answer groups are display:contents in the export, so lay click areas over them
        names = ['Новорічний корпоратив', 'Тімбілдинг', 'Річниця компанії', 'Інше']
        lefts = [243.79, 636.88, 1029.96, 1423.05]
        opts = ''.join(
            f'<button class="qopt" type="button" aria-pressed="false" data-quiz-option="{n}" '
            f'style="left:{x}px;top:410.16px" aria-label="{t}"><span class="qopt__ring"></span></button>'
            for n, (x, t) in enumerate(zip(lefts, names)))
        html = html[:html.rindex('</div>')] + opts + '</div>'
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
