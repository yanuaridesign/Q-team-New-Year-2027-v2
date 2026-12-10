"""Tilda embed: qteam.css + qteam.js, the whole landing for one T123 block.

The T123 block holds only <main id="stage"> with an SEO stub (tilda-snippet.html);
qteam.js puts the built page into it and runs site.js, every path pointing at QTEAM_BASE.

Run after tools/build.py, with the local server up (serve.ps1, port 5173):
Tailwind runs in the browser on index.html, so its output is taken from a headless Edge render.
"""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://q-team-new-year-2027-v2.vercel.app/'
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'

# 1 · Tailwind as the page compiles it
dom = subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--window-size=1920,1080',
                      '--virtual-time-budget=10000', '--dump-dom', 'http://localhost:5173/'],
                     capture_output=True, text=True, encoding='utf-8').stdout
tw = next((s for s in re.findall(r'<style[^>]*>(.*?)</style>', dom, re.S) if 'tailwindcss v4' in s), None)
assert tw, 'no Tailwind output: is serve.ps1 running?'

css = (ROOT / 'site.css').read_text(encoding='utf-8')
# Tilda's own CSS is unlayered (tilda-grid: div,span,p,a,img…{margin:0;padding:0;border:0}, *{box-sizing:content-box},
# :where(.t-records) a{color:#ff8562}, ul/ol paddings…) and unlayered rules beat every Tailwind rule, which lives in
# @layer. Inside the landing these properties go back to the layers; specificity (0,0,1), placed after Tilda's
# files, so it outranks the Tilda resets and still loses to every class rule of site.css.
TILDA_GUARD = """
/* ---- Tilda guard ---- */
:where(.qteam) :is(div,span,h1,h2,h3,h4,h5,h6,p,blockquote,pre,a,code,img,b,u,i,center,table,tr,th,td,video,ul,ol,li,button,strong,form,label,input,textarea,section,svg){margin:revert-layer;padding:revert-layer;border:revert-layer}
:where(.qteam) :is(a){color:revert-layer;text-decoration:revert-layer;outline:revert-layer}
:where(.qteam) :is(b,strong){font-weight:revert-layer}
:where(.qteam) ::before,:where(.qteam) ::after{box-sizing:border-box}
"""
(ROOT / 'qteam.css').write_text(tw + '\n/* ---- site.css ---- */\n' + css + TILDA_GUARD, encoding='utf-8')

# 2 · the page body; relative asset paths get the base at run time
html = (ROOT / 'index.html').read_text(encoding='utf-8')
body = html[html.index('<main class="page">') + len('<main class="page">'):html.index('</main>')]
body = re.sub(r'(=["\']|&quot;|: \')assets/', r'\1%B%assets/', body)
assert 'assets/' not in body.replace('%B%assets/', ''), 'an asset path was left relative'

js = (ROOT / 'site.js').read_text(encoding='utf-8')
js = js.replace("'assets/", "QB+'assets/").replace('`assets/', '`${QB}assets/')
# paths inside template literals (markup the quiz builds: <img src="assets/…">)
js = js.replace('src="assets/', 'src="${QB}assets/')
left = [m.start() for m in re.finditer('assets/', js) if not (js.endswith("QB+'", 0, m.start()) or js.endswith('${QB}', 0, m.start()))]
assert not left, 'relative asset paths left in site.js: ' + ', '.join(js[k - 20:k + 20] for k in left)

PRE_HTML = '<div id="qpre" role="status" aria-label="Завантаження" style="position:fixed;inset:0;z-index:2147483600;background:#fff;display:flex;align-items:center;justify-content:center;transition:background-color .45s ease,opacity .45s ease"><svg viewBox="0 0 50 50" width="54" height="54" aria-hidden="true" style="animation:qpre-spin .9s linear infinite;transition:opacity .3s"><circle cx="25" cy="25" r="20" fill="none" stroke="#ec187e" stroke-opacity=".18" stroke-width="4"/><circle cx="25" cy="25" r="20" fill="none" stroke="#ec187e" stroke-width="4" stroke-linecap="round" stroke-dasharray="78 126"/></svg><style>@keyframes qpre-spin{to{transform:rotate(360deg)}}</style></div>'
FONTS = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Caveat:wght@700&display=swap'
out = f"""/* Q-team · Новорічний корпоратив 2027. Tilda (T123):
   <div id="qteam" data-popup="#popup:callback"></div>
   <script src="{BASE}qteam.js"></script>
   The script loads its own styles and fonts; data-popup names the Tilda pop-up whose form receives the quiz leads.
   The older block with <main id="stage"> and the two <link> tags works as well. */
(function(){{
var me=document.currentScript;
var B=window.QTEAM_BASE=window.QTEAM_BASE||(me&&me.src?me.src.replace(/[^/]*$/,''):'{BASE}');
var stage=document.getElementById('qteam')||document.getElementById('stage');
if(!stage)return console.warn('Q-team landing: no <div id="qteam"> on the page.');
if(stage.dataset.qteamDone)return console.warn('Q-team landing: the script is on the page twice, keep one Tilda block with it.');
stage.dataset.qteamDone='1';
// the same preloader as the bare site: a pink ring on white until the first screen is in
if(!document.getElementById('qpre')){{document.body.insertAdjacentHTML('afterbegin',{json.dumps(PRE_HTML, ensure_ascii=False)});window.QPRE_T=Date.now();}}
window.QTEAM_POPUP=stage.getAttribute('data-popup')||'#popup:callback';
stage.classList.add('page','qteam');
// hold a screen's height until the landing is in, so Tilda's footer does not show up top and then jump down (CLS)
stage.style.minHeight='100vh';
var link=function(href){{var l=[].filter.call(document.querySelectorAll('link[rel=stylesheet]'),function(x){{return x.href===href;}})[0];
  if(!l){{l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l);}}return l;}};
link('{FONTS}');
var css=link(B+'qteam.css');
var started=false,start=function(){{
  if(started)return;started=true;
  stage.innerHTML={json.dumps(body, ensure_ascii=False)}.split('%B%').join(B).split('#popup:callback').join(window.QTEAM_POPUP);
  // Tilda wraps the block in a record that may scroll on its own (overflow:auto on phones): keep it in the page flow
  var unbox=function(){{for(var p=stage.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){{var c=getComputedStyle(p);
    if(/auto|scroll|hidden/.test(c.overflowY)||/auto|scroll|hidden/.test(c.overflowX)){{p.style.overflowX='clip';p.style.overflowY='visible';}}}}}};
  unbox();addEventListener('load',unbox);addEventListener('resize',unbox);setTimeout(unbox,1500);
  // scripts inside the blocks (Популярні сюжети) do not run from innerHTML
  [].forEach.call(stage.querySelectorAll('script'),function(o){{var n=document.createElement('script');if(o.type)n.type=o.type;n.textContent=o.textContent;o.parentNode.replaceChild(n,o);}});
  runSite(B);
}};
// the page is built once its styles are in, so nothing shows unstyled
if(getComputedStyle(document.documentElement).getPropertyValue('--lemon').trim())start();
else{{css.addEventListener('load',start);css.addEventListener('error',start);setTimeout(start,6000);}}
function runSite(QB){{
{js}
}}
}})();
"""
(ROOT / 'qteam.js').write_text(out, encoding='utf-8')
print('qteam.css', len(tw) + len(css), 'bytes · qteam.js', len(out.encode()), 'bytes')
