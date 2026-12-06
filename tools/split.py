"""Split a design-context export of the temporary stacked frame into per-section files.

Usage: python tools/split.py <context.json> <slug=nodeId> ...
Writes tools/ctx/<slug>.json in the same shape as a single-node design context.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.load(open(sys.argv[1], encoding='utf-8'))
code = data[0]['text']
consts = re.findall(r'^const \w+ = "[^"]+";$', code, re.M)
body = code[code.index('return (', code.index('export default function')) + 8:code.rindex(');')]

def block(node_id):
    i = body.index(f'data-node-id="{node_id}"')
    start = body.rindex('<', 0, i)
    tag = re.match(r'<(\w+)', body[start:]).group(1)
    depth, pos = 0, start
    tok = re.compile(r'<(/?)' + tag + r'\b[^>]*?(/?)>')
    for m in tok.finditer(body, start):
        if m.group(1):
            depth -= 1
        elif not m.group(2):
            depth += 1
        if depth == 0:
            return body[start:m.end()]
    raise ValueError(node_id)

for arg in sys.argv[2:]:
    slug, nid = arg.split('=')
    el = block(nid)
    # root of each section: drop absolute placement inside the temporary frame
    head_end = el.index('>')
    head = el[:head_end]
    head = re.sub(r'className="([^"]*)"', lambda m: 'className="' + ' '.join(
        c for c in m.group(1).split() if not re.match(r'(absolute|left-|top-|-translate-x-|right-|bottom-)', c)) + ' relative size-full"', head, 1)
    el = head + el[head_end:]
    used = [c for c in consts if re.search(r'\{' + re.match(r'const (\w+)', c).group(1) + r'\}', el)]
    text = '\n'.join(used) + '\n\nexport default function Section() {\n  return (\n' + el + '\n  );\n}\n'
    out = ROOT / 'tools' / 'ctx' / f'{slug}.json'
    out.write_text(json.dumps([{'type': 'text', 'text': text}], ensure_ascii=False), encoding='utf-8')
    print(slug, len(el), 'chars,', len(used), 'assets')
