"""«Наші онлайн кейси» (Figma 188:3 / 188:49 / 188:97, phone 206:2 / 206:38 / 206:75).

Writes sections/10-keysy.html (desktop 1920) and sections/m10-keysy.html (phone 390).
Texts and their highlights are copied from the Figma frames; edit them here and run
python tools/gen_keysy.py, then tools/build.py.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INK, BODY = '#0b0908', '#3b3748'

def b(t, w=None, c=None):
    st = ([f'font-weight:{w}'] if w else []) + ([f'color:{c}'] if c else [])
    return f'<b style="{";".join(st)}">{t}</b>'

CASES = [
    dict(key='EPAM', img='assets/10/epam.webp', alt='Команда EPAM у новорічних светрах на корпоративі',
         eyebrow='IT · 52 650 співробітників · 40 країн',
         title=('#ec187e', '56 пʼятничних ігор' + b(' для EPAM замість одного великого корпоративу', c=INK)),
         pain='Айтішники знають собі ціну і ' + b('легко йдуть до конкурентів', 700, INK) + '. Треба було ' + b('втримати сильних', 700, INK)
              + ' і швидко звʼязати новачків з різних країн в одну команду.',
         stats=[('56', 'івентів провели з 2017 року'), ('10–30', 'людей у кожній грі'), ('7', 'сценаріїв написали саме під EPAM')],
         did=(700, INK, '<a href="https://q-team.events/fridays" target="_blank" rel="noopener">«Fridays»</a>'
              + b(': квізи та рольові квести в Zoom або наживо, ', 400, BODY) + 'кілька разів на місяць' + b('. ', 400, BODY)
              + 'Без приводу, просто пʼятниця.' + b(' Сюжет вчить того, що важливо компанії, а люди з різних міст нарешті говорять не тільки про таски.', 400, BODY)),
         res=(600, 'Ейчари і тімліди ' + b('самі радять «Fridays»', 800) + ' одне одному у внутрішніх чатах. Ігри ' + b('стали частиною культури', 800)
              + ': так EPAM адаптує новачків і тримає цінних людей.'),
         btn='Хочу такі пʼятниці', link=('Як працюють «Fridays» →', 'https://q-team.events/fridays')),
    dict(key='Chanel', img='assets/10/chanel.webp', alt='Кадр з відео новорічного онлайн-корпоративу Chanel', yt='kNjQy5gtHBM',
         eyebrow='Преміум бренд · новорічний онлайн-корпоратив',
         title=(INK, 'Онлайн-свято для Chanel, після якого ' + b('одразу замовили наступну подію', c='#ec187e')),
         pain='Онлайн, але ' + b('на рівні бренду', 700, INK) + '. Треба було нагадати кожному, що він важливий, і красиво показати новий етап компанії.',
         stats=[('01', 'Подарунковий бокс і запрошення з QR-кодом'), ('02', 'Лендинг із відліком до старту, зроблений під подію'), ('03', 'Ефір зі студії: світло, звук, діджей')],
         did=(400, BODY, 'Почалась трансляція з декорованої студії. Гравці зіграли в ' + b('квіз «Правда чи брехня»', 700, INK) + ', запалили '
              + b('бенгальські вогні', 700, INK) + ', фотографувались і спілкувались.'),
         res=(600, 'Люди відчули, що ' + b('працюють в особливій компанії', 800) + '. Одразу після свята Chanel ' + b('замовили в нас подію', 800)
              + ' для маркетингового плану 2021 року.'),
         btn='Хочу таке свято', link=None),
    dict(key='Playson', img='assets/10/playson.webp', alt='Банер Happy Playson Day з онлайн-корпоративу Playson',
         eyebrow='Міжнародна віддалена команда · 2 мови',
         title=(INK, 'Одна детективна гра для Playson ' + b('двома мовами', c='#ec187e') + ', і жодного глядача'),
         pain='Команда розкидана по країнах і говорить різними мовами. Потрібна подія, де ' + b('кожен грає сам', 700, INK) + ', а не дивиться трансляцію.',
         stats=[('2', 'мови в одному сценарії'), ('10', 'гравців у кожній Zoom кімнаті'), ('1', 'справа для всіх кімнат')],
         did=(400, BODY, 'Рольовий детектив ' + b('«Спіритичний сеанс»', 700, INK) + '. Заздалегідь кожному надіслали ' + b('святковий бокс з предметами для гри', 700, INK)
              + ' і QR-запрошення з відліком. Кімнати розслідували ту саму справу, а наприкінці ведучий показав, як усе було насправді.'),
         res=(800, 'Не довелося обирати мову свята' + b(': один сценарій можна провести двома або навіть трьома мовами. Гравці з різних кімнат ', 600)
              + 'ще довго сперечались' + b(', чия версія була ближча.', 600)),
         btn='Хочу таку гру', link=None),
]

CSS = """<style>
.ks{position:relative;font-family:'Montserrat',sans-serif;color:#0b0908;padding:30px 60px 100px}
.ks b{font-weight:inherit}
.ks__head{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;margin-bottom:48px}
.ks__h{margin:0;font-size:75px;line-height:1.02;font-weight:800;text-transform:uppercase}
.ks__tabs{display:flex;gap:16px}
.ks__tab{font:800 23px/1.3 'Montserrat',sans-serif;text-transform:uppercase;color:#0b0908;background:#fff;border:1px solid #0b0908;border-radius:3px;
  padding:12px 24px;box-shadow:0 5px 0 #0b0908;cursor:pointer;transition:transform .3s cubic-bezier(.22,1,.36,1),background-color .3s}
.ks__tab:hover{transform:translateY(-2px)}
.ks__tab.is-on{background:#5542e7;color:#fff;box-shadow:3px 3px 0 #0b0908}
.ks__panel[hidden]{display:none}
.ks__panel{animation:ksIn .5s cubic-bezier(.22,1,.36,1)}
@keyframes ksIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.ks__card{display:flex;background:#fffefb;border:2.67px solid #0b0908;border-radius:3px;box-shadow:11px 11px 0 #0b0908;overflow:hidden}
.ks__media{position:relative;flex:0 0 692px;border-right:2.67px solid #0b0908;background:#d9d4cc}
.ks__media img,.ks__media iframe{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0}
.ks__play{position:absolute;left:50%;bottom:72px;width:120px;height:120px;margin-left:-60px;border-radius:50%;background:#ec187e;border:2.67px solid #0b0908;
  box-shadow:6px 6px 0 #0b0908;cursor:pointer;padding:0;transition:transform .3s cubic-bezier(.22,1,.36,1)}
.ks__play:hover{transform:scale(1.06)}
.ks__play[hidden]{display:none}
.ks__play::after{content:'';position:absolute;left:54%;top:50%;transform:translate(-50%,-50%);border-style:solid;border-width:22px 0 22px 36px;border-color:transparent transparent transparent #fff}
.ks__body{flex:1;display:flex;flex-direction:column;gap:28px;padding:44px 48px 48px}
.ks__top{display:flex;flex-direction:column;gap:16px;align-items:flex-start}
.ks__eb{background:#efede8;border-radius:3px;padding:6px 12px;font-size:15px;line-height:18px;font-weight:600}
.ks__title{margin:0;font-size:40px;line-height:1.1;font-weight:800;text-transform:uppercase}
.ks__pain{margin:0;font-size:22px;line-height:1.35;font-weight:500;color:#3b3748}
.ks__stats{display:flex;gap:16px}
.ks__stat{flex:1;background:#fff;border:1.5px solid #0b0908;border-radius:3px;padding:16px 20px 18px}
.ks__stat:first-child{flex:0 0 317px}
.ks__n{display:block;font-size:48px;line-height:1.1;font-weight:800;color:#5542e7}
.ks__l{display:block;margin-top:4px;font-size:18px;line-height:1.3;font-weight:600}
.ks__cols{display:flex;gap:24px;align-items:flex-start}
.ks__cols>*{flex:1}
.ks__lab{display:block;margin-bottom:8px;font-size:18px;line-height:1.2;font-weight:800;text-transform:uppercase;color:#5542e7}
.ks__txt{margin:0;font-size:18px;line-height:1.4}
.ks__txt a{color:inherit;text-decoration:underline}
.ks__res{background:#fdff83;border:1.5px solid #0b0908;border-radius:3px;box-shadow:6px 6px 0 #0b0908;padding:18px 22px 20px}
.ks__res .ks__lab{color:#ec187e}
.ks__res .ks__txt{line-height:1.35}
.ks__cta{display:flex;align-items:center;gap:28px}
.ks__btn{display:flex;justify-content:center;width:317px;background:#ec187e;border:1.5px solid #0b0908;border-radius:3px;box-shadow:4px 4px 0 #0b0908;
  padding:18px 20px;font-size:20px;line-height:1.2;font-weight:800;text-transform:uppercase;color:#fff;cursor:pointer;transition:transform .3s cubic-bezier(.22,1,.36,1)}
.ks__btn:hover{transform:translate(-2px,-2px)}
.ks__btn:active{transform:translate(1px,1px)}
.ks__link{font-size:18px;font-weight:700;color:#0b0908;text-decoration:underline}
/* phone (Figma 206:2) */
.ks--m{padding:48px 20px 56px}
.ks--m .ks__head{display:block;margin-bottom:24px}
.ks--m .ks__h{font-size:36px;line-height:1.05;margin-bottom:24px}
.ks--m .ks__tabs{gap:8px}
.ks--m .ks__tab{flex:1;font-size:15px;padding:10px 8px;box-shadow:0 4px 0 #0b0908}
.ks--m .ks__tab.is-on{box-shadow:3px 3px 0 #0b0908}
.ks--m .ks__card{display:block;border-width:2px;box-shadow:6px 6px 0 #0b0908}
.ks--m .ks__media{height:300px;border-right:0;border-bottom:2px solid #0b0908}
.ks--m .ks__play{width:80px;height:80px;margin-left:-40px;bottom:24px;border-width:2px;box-shadow:4px 4px 0 #0b0908}
.ks--m .ks__play::after{border-width:15px 0 15px 24px}
.ks--m .ks__body{gap:20px;padding:24px 20px}
.ks--m .ks__eb{font-size:12px;line-height:16px;padding:5px 10px}
.ks--m .ks__title{font-size:24px}
.ks--m .ks__pain{font-size:16px;line-height:1.4}
.ks--m .ks__stats{flex-direction:column;gap:8px}
.ks--m .ks__stat,.ks--m .ks__stat:first-child{flex:none;display:flex;align-items:center;gap:14px;padding:12px 14px}
.ks--m .ks__n{flex:0 0 var(--nw,52px);font-size:32px;line-height:1}
.ks--m .ks__l{margin:0;font-size:14px}
.ks--m .ks__cols{flex-direction:column;gap:20px;align-items:stretch}
.ks--m .ks__lab{font-size:15px;margin-bottom:6px}
.ks--m .ks__txt{font-size:15px;line-height:1.45}
.ks--m .ks__res{padding:14px 16px 16px;box-shadow:4px 4px 0 #0b0908}
.ks--m .ks__res .ks__txt{font-size:16px;line-height:1.4}
.ks--m .ks__cta{flex-direction:column;gap:14px}
.ks--m .ks__btn{width:100%;padding:16px 20px;font-size:18px}
.ks--m .ks__link{font-size:16px}
/* tablet (Figma 222:2 / 222:39 / 222:77): the phone card, wider, stats and columns side by side */
.ks--t{padding:56px 40px 88px}
.ks--t .ks__head{margin-bottom:32px}
.ks--t .ks__h{font-size:48px;line-height:1.05;margin-bottom:32px}
.ks--t .ks__tab{font-size:18px;padding:14px 8px}
.ks--t .ks__media{height:430px}
.ks--t .ks__body{gap:24px;padding:32px 36px 36px}
.ks--t .ks__eb{font-size:15px;line-height:19.5px}
.ks--t .ks__title{font-size:32px;line-height:1.1}
.ks--t .ks__pain{font-size:19px;line-height:1.4}
.ks--t .ks__stats{flex-direction:row;gap:12px}
.ks--t .ks__stat,.ks--t .ks__stat:first-child{flex:1 1 0;display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:16px 18px}
.ks--t .ks__n{flex:none;font-size:40px}
.ks--t .ks__l{font-size:15px}
.ks--t .ks__cols{flex-direction:row;gap:20px;align-items:flex-start}
.ks--t .ks__cols > div:first-child{flex:0 0 275px}
.ks--t .ks__res{flex:1;padding:18px 20px}
.ks--t .ks__txt{font-size:16px}
.ks--t .ks__cta{flex-direction:row;align-items:center;gap:28px}
.ks--t .ks__btn{width:auto;padding:18px 32px;font-size:20px}
.ks--t .ks__link{font-size:17.9px}
@media (prefers-reduced-motion:reduce){.ks__panel{animation:none}}
</style>"""

JS = """<script>
(function(run){ document.readyState==='loading' ? document.addEventListener('DOMContentLoaded',run) : run(); })(function(){
  [].forEach.call(document.querySelectorAll('[data-ks]'),function(root){
    if(root.dataset.ksReady)return; root.dataset.ksReady=1;
    var tabs=[].slice.call(root.querySelectorAll('.ks__tab')),panels=[].slice.call(root.querySelectorAll('.ks__panel'));
    function stop(){[].forEach.call(root.querySelectorAll('.ks__media iframe'),function(f){f.remove();});
      [].forEach.call(root.querySelectorAll('.ks__play'),function(p){p.hidden=false;});}
    tabs.forEach(function(t,i){t.addEventListener('click',function(){stop();
      tabs.forEach(function(x,j){x.classList.toggle('is-on',i===j);x.setAttribute('aria-selected',i===j);});
      panels.forEach(function(p,j){p.hidden=i!==j;});});});
    root.addEventListener('click',function(e){var p=e.target.closest('.ks__play'); if(!p)return; var m=p.parentNode;
      m.insertAdjacentHTML('beforeend','<iframe src="https://www.youtube-nocookie.com/embed/'+p.dataset.yt+'?autoplay=1&playsinline=1&rel=0" title="Відео кейсу" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>');
      p.hidden=true;});
  });
});
</script>"""


def block(mobile, tablet=False):
    uid = 't' if tablet else 'm' if mobile else 'd'
    tabs = ''.join(f'<button class="ks__tab{" is-on" if i == 0 else ""}" type="button" role="tab" aria-selected="{str(i == 0).lower()}" '
                   f'aria-controls="ks-{uid}-{c["key"]}">{c["key"]}</button>' for i, c in enumerate(CASES))
    panels = []
    for i, c in enumerate(CASES):
        nw = 96 if any(len(n) > 3 for n, _ in c['stats']) else 52
        play = f'<button class="ks__play" type="button" data-yt="{c["yt"]}" aria-label="Дивитися відео кейсу {c["key"]}"></button>' if c.get('yt') else ''
        stats = ''.join(f'<div class="ks__stat"><span class="ks__n">{n}</span><span class="ks__l">{l}</span></div>' for n, l in c['stats'])
        dw, dc, dt = c['did']
        rw, rt = c['res']
        tc, tt = c['title']
        link = f'<a class="ks__link" href="{c["link"][1]}" target="_blank" rel="noopener">{c["link"][0]}</a>' if c['link'] else ''
        panels.append(
            f'<div class="ks__panel" role="tabpanel" id="ks-{uid}-{c["key"]}"{"" if i == 0 else " hidden"}><div class="ks__card">'
            f'<div class="ks__media"><img src="{c["img"]}" alt="{c["alt"]}" loading="lazy" decoding="async">{play}</div>'
            f'<div class="ks__body"><div class="ks__top"><span class="ks__eb">{c["eyebrow"]}</span>'
            f'<h3 class="ks__title" style="color:{tc}">{tt}</h3><p class="ks__pain">{c["pain"]}</p></div>'
            f'<div class="ks__stats" style="--nw:{nw}px">{stats}</div>'
            f'<div class="ks__cols"><div><span class="ks__lab">Що зробили</span><p class="ks__txt" style="font-weight:{dw};color:{dc}">{dt}</p></div>'
            f'<div class="ks__res"><span class="ks__lab">Результат</span><p class="ks__txt" style="font-weight:{rw}">{rt}</p></div></div>'
            f'<div class="ks__cta"><span class="ks__btn" data-href="#kviz" data-popup role="link" tabindex="0">{c["btn"]}</span>{link}</div>'
            f'</div></div></div>')
    return (f'<div class="ks{" ks--m" if mobile else ""}{" ks--t" if tablet else ""}" data-ks><div class="ks__head"><h2 class="ks__h">Наші онлайн кейси</h2>'
            f'<div class="ks__tabs" role="tablist" aria-label="Кейси">{tabs}</div></div>{"".join(panels)}</div>')


(ROOT / 'sections' / '10-keysy.html').write_text(
    '<!-- generated by tools/gen_keysy.py · Figma 188:3 / 188:49 / 188:97 -->\n' + CSS + '\n' + block(False) + '\n' + JS + '\n', encoding='utf-8')
(ROOT / 'sections' / 'm10-keysy.html').write_text(
    '<!-- generated by tools/gen_keysy.py · Figma 206:2 / 206:38 / 206:75; styles and script live in 10-keysy.html -->\n' + block(True) + '\n', encoding='utf-8')
(ROOT / 'sections' / 't10-keysy.html').write_text(
    '<!-- generated by tools/gen_keysy.py · Figma 222:2 / 222:39 / 222:77; styles and script live in 10-keysy.html -->'+chr(10) + block(True, True) + chr(10), encoding='utf-8')
print('10-keysy + m10-keysy + t10-keysy written')
