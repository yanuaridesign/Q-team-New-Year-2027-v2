"""Write sections/11-faq.html: the FAQ of q-team.events (tools/faq.json), in this page's light style.

Questions and answers are the main site's, word for word; edit tools/faq.json and run this again.
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
items = json.loads((ROOT / 'tools' / 'faq.json').read_text(encoding='utf-8'))

cards = []
for i, it in enumerate(items, 1):
    cards.append(f'''<div class="nfaq__item">
 <h3><button type="button" class="nfaq__q" id="nfaq-q{i}" aria-expanded="false" aria-controls="nfaq-a{i}">
  <span class="nfaq__qt">{it["q"]}</span><span class="nfaq__ic" aria-hidden="true"></span></button></h3>
 <div class="nfaq__a" id="nfaq-a{i}" role="region" aria-labelledby="nfaq-q{i}" hidden><p>{it["a"]}</p></div>
</div>''')

plain = lambda s: re.sub(r'<[^>]+>', '', s)
ld = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
    {'@type': 'Question', 'name': plain(it['q']), 'acceptedAnswer': {'@type': 'Answer', 'text': plain(it['a'])}} for it in items]}

html = f'''<section class="nfaq" aria-labelledby="nfaq-title">
<div class="nfaq__in">
 <div class="nfaq__top">
  <div class="nfaq__badge">Перед бронюванням</div>
  <h2 class="nfaq__title" id="nfaq-title">Корпоратив у Києві:<br><em>питання та відповіді</em></h2>
  <p class="nfaq__lead">Вартість, тривоги, відключення, перенесення та вибір програми — що варто з’ясувати до передоплати.</p>
 </div>
 <div class="nfaq__grid">
{chr(10).join(cards)}
 </div>
 <div class="nfaq__cta">
  <p class="nfaq__cta-t">Підберемо формат під вашу команду й бюджет</p>
  <p class="nfaq__lead">Залиште контакт — обговоримо дату, кількість людей та завдання. На короткий бриф потрібно близько 15 хвилин.</p>
  <a href="#popup:callback" class="nfaq__btn" role="button" aria-haspopup="dialog">Підібрати формат</a>
 </div>
</div>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</section>'''
(ROOT / 'sections' / '11-faq.html').write_text(html, encoding='utf-8')
print('sections/11-faq.html:', len(items), 'questions')
