"""Convert a saved Figma get_design_context result (React + Tailwind) into a static HTML fragment.

Usage: python tools/figma2html.py <design_context.json> <slug>
Writes sections/<slug>.html and downloads every asset into assets/<slug>/.
"""
import io, json, re, sys, html, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
src, slug = sys.argv[1], sys.argv[2]
data = json.load(open(src, encoding='utf-8'))
code = data[0]['text'] if isinstance(data, list) else data

# 1. assets ---------------------------------------------------------------
# newer exports declare one assetPathPrefix and build every URL from it
_pref = re.search(r'const assetPathPrefix = "([^"]+)";\n?', code)
if _pref:
    code = code.replace(_pref.group(0), '')
    code = re.sub(r'const (\w+) = `\$\{assetPathPrefix\}/([^`]+)`;', lambda m: f'const {m.group(1)} = "{_pref.group(1)}/{m.group(2)}";', code)
assets = dict(re.findall(r'const (\w+) = "(https://www\.figma\.com/api/mcp/asset/[^"]+)";', code))
adir = ROOT / 'assets' / slug
adir.mkdir(parents=True, exist_ok=True)
paths = {}
try:
    from PIL import Image
except ImportError:
    Image = None
import time
def fetch(url):
    import subprocess
    for i in range(20):
        body = subprocess.run(['curl', '-sS', '-L', '-f', url], capture_output=True, timeout=180).stdout
        if body:
            return body
        time.sleep(3)
    raise RuntimeError('asset not ready: ' + url)

def display_px(var):
    """Largest displayed side of the box that holds this image, from the JSX."""
    best = 0
    for m in re.finditer(r'src=\{' + var + r'\}', code):
        before = code[max(0, m.start() - 1500):m.start()]
        boxes = re.findall(r'className="([^"]*)"', before)
        for cls in reversed(boxes[-3:]):
            nums = [float(x) for x in re.findall(r'(?:^|\s)[wh]-\[([\d.]+)px\]', cls)]
            if nums:
                best = max(best, max(nums))
                break
    return best or 800

for var, url in assets.items():
    ext = url.rsplit('.', 1)[-1]
    existing = [p for p in adir.glob(var + '.*') if p.stat().st_size > 0]
    if existing:
        paths[var] = f'assets/{slug}/{existing[0].name}'
        continue
    raw = fetch(url)
    if ext == 'png' and Image is not None and len(raw) > 60_000:
        im = Image.open(io.BytesIO(raw))
        cap = int(min(2000, max(240, display_px(var) * 2.5)))
        if max(im.size) > cap:
            im.thumbnail((cap, cap), Image.LANCZOS)
        out = adir / f'{var}.webp'
        im.save(out, 'WEBP', quality=84, method=5)
        paths[var] = f'assets/{slug}/{out.name}'
    else:
        out = adir / f'{var}.{ext}'
        out.write_bytes(raw)
        paths[var] = f'assets/{slug}/{out.name}'

# 2. JSX body ---------------------------------------------------------------
start = code.index('return (', code.index('export default function')) + len('return (')
end = code.rindex(');')
jsx = code[start:end].strip()

def style_obj(m):
    body = m.group(1)
    out = []
    for k, v in re.findall(r'(\w+)\s*:\s*(`[^`]*`|"[^"]*"|\'[^\']*\'|[^,}]+)', body):
        v = v.strip()
        if v[0] in '`"\'':
            v = v[1:-1]
        v = re.sub(r'\$\{(\w+)\}', lambda mm: paths.get(mm.group(1), mm.group(1)), v)
        k = re.sub(r'([A-Z])', lambda mm: '-' + mm.group(1).lower(), k)
        if k.startswith('webkit-'):
            k = '-' + k
        out.append(f'{k}:{v}')
    return 'style="' + html.escape(';'.join(out), quote=True) + '"'

jsx = re.sub(r'style=\{\{(.*?)\}\}', style_obj, jsx, flags=re.S)
jsx = re.sub(r'src=\{(\w+)\}', lambda m: f'src="{paths[m.group(1)]}" loading="lazy" decoding="async"', jsx)
NL = ''
jsx = re.sub(r'\{`(.*?)`\}', lambda m: html.escape(m.group(1), quote=False).replace('\n', NL), jsx, flags=re.S)
jsx = re.sub(r'\{"(.*?)"\}', lambda m: html.escape(m.group(1), quote=False).replace('\\n', NL), jsx, flags=re.S)
jsx = re.sub(r'\{/\*.*?\*/\}', '', jsx, flags=re.S)
# JSX drops whitespace that contains a line break; HTML would keep it
jsx = re.sub(r'\s*\n\s*', '', jsx).replace(NL, '\n')
# Tailwind CDN may not know arbitrary text-shadow values: inline them
def inline_shadow(m):
    tag = m.group(0)
    sh = re.search(r'text-shadow-\[([^\]]+)\]', tag)
    if not sh:
        return tag
    val = sh.group(1).replace('_', ' ')
    if ' style="' in tag:
        return tag.replace(' style="', f' style="text-shadow:{val};', 1)
    return tag[:-1] + f' style="text-shadow:{val}">' if not tag.endswith('/>') else tag
jsx = re.sub(r'<[a-z]+\s[^<>]*text-shadow-\[[^<>]*>', inline_shadow, jsx)
# rasterised text (fonts we do not ship): tools/raster.json  {nodeId: [file, width]}
rfile = ROOT / 'tools' / 'raster.json'
raster = json.loads(rfile.read_text(encoding='utf-8')) if rfile.exists() else {}
def replace_inner(src, nid, inner):
    i = src.find(f'data-node-id="{nid}"')
    if i < 0:
        return src
    start = src.rindex('<', 0, i)
    tag = re.match(r'<(\w+)', src[start:]).group(1)
    open_end = src.index('>', i) + 1
    depth = 1
    tok = re.compile(r'<(/?)' + tag + r'\b[^>]*?(/?)>')
    for m in tok.finditer(src, open_end):
        if m.group(1):
            depth -= 1
        elif not m.group(2):
            depth += 1
        if depth == 0:
            return src[:open_end] + inner + src[m.start():]
    return src
for nid, (fname, w) in raster.items():
    jsx = replace_inner(jsx, nid, f'<img src="assets/raster/{fname}" alt="" style="width:{w}px;max-width:none;display:block">')
jsx = jsx.replace('className="', 'class="')
# self-closing non-void tags
jsx = re.sub(r'<(div|p|span|a|button|section)(\s[^<>]*?)?\s*/>', lambda m: f'<{m.group(1)}{m.group(2) or ""}></{m.group(1)}>', jsx)
# fonts: Figma "Family:Style" → real family; weight comes from font-* classes already present
jsx = re.sub(r"font-\['(Montserrat|Caveat)[^']*'\]", lambda m: f"font-['{m.group(1)}']", jsx)
# root element: fixed 1920 canvas
jsx = jsx.replace('relative size-full', 'relative w-[%dpx] h-full' % (390 if slug.startswith('m') else 768 if slug.startswith('t') else 1920), 1)

out = ROOT / 'sections' / f'{slug}.html'
out.parent.mkdir(exist_ok=True)
out.write_text(jsx, encoding='utf-8')
halimun = re.findall(r'data-node-id="([\d:]+)"[^>]*>\s*[^<]*', '')
print(f'{slug}: {len(assets)} assets, {len(jsx)} chars → {out.relative_to(ROOT)}')
print('Halimun nodes:', re.findall(r"font-\['Halimun[^']*'\][^>]*data-node-id=\"([\d:]+)\"", jsx))
