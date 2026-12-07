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
(ROOT / 'qteam.css').write_text(tw + '\n/* ---- site.css ---- */\n' + css, encoding='utf-8')

# 2 · the page body; relative asset paths get the base at run time
html = (ROOT / 'index.html').read_text(encoding='utf-8')
body = html[html.index('<main class="page">') + len('<main class="page">'):html.index('</main>')]
body = re.sub(r'(=["\']|&quot;|: \')assets/', r'\1%B%assets/', body)
assert 'assets/' not in body.replace('%B%assets/', ''), 'an asset path was left relative'

js = (ROOT / 'site.js').read_text(encoding='utf-8')
js = js.replace("'assets/", "QB+'assets/").replace('`assets/', '`${QB}assets/')

out = f"""window.QTEAM_BASE=window.QTEAM_BASE||'{BASE}';
(function(){{
var B=window.QTEAM_BASE,stage=document.getElementById('stage');
if(!stage)return console.warn('Q-team landing: no <main id="stage"> on the page.');
if(document.querySelectorAll('#stage').length>1)console.warn('Q-team landing: the page contains the landing more than once, keep only one Tilda block with it.');
stage.classList.add('page');
stage.innerHTML={json.dumps(body, ensure_ascii=False)}.split('%B%').join(B);
// Tilda wraps the block in a record that may scroll on its own (overflow:auto on phones): keep it in the page flow
var unbox=function(){{for(var p=stage.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){{var c=getComputedStyle(p);
  if(/auto|scroll|hidden/.test(c.overflowY)||/auto|scroll|hidden/.test(c.overflowX)){{p.style.overflowX='clip';p.style.overflowY='visible';}}}}}};
unbox();addEventListener('load',unbox);addEventListener('resize',unbox);setTimeout(unbox,1500);
// scripts inside the blocks (Популярні сюжети) do not run from innerHTML
[].forEach.call(stage.querySelectorAll('script'),function(o){{var n=document.createElement('script');n.textContent=o.textContent;o.parentNode.replaceChild(n,o);}});
}})();
(function(QB){{
{js}
}})(window.QTEAM_BASE);
"""
(ROOT / 'qteam.js').write_text(out, encoding='utf-8')
print('qteam.css', len(tw) + len(css), 'bytes · qteam.js', len(out.encode()), 'bytes')
