// Q-team · Новорічний корпоратив 2027
(function () {
  const root = document.documentElement;

  // Scale the 1920 px design canvas to the window width.
  function fit() { root.style.setProperty('--z', (root.clientWidth / 1920).toFixed(5)); }
  fit();
  addEventListener('resize', fit);

  // Figma nodes that act as links (buttons drawn as shapes).
  function go(el) {
    const href = el.closest('[data-href]').dataset.href;
    const target = document.querySelector(href);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', href);
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-href]')) go(e.target); });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-href],[data-shorts="prev"],[data-shorts="next"],.short')) {
      e.preventDefault(); e.target.click();
    }
  });

  // Quiz: one answer per question, remembered for the request form.
  const opts = document.querySelectorAll('.qopt');
  opts.forEach(b => b.addEventListener('click', () => {
    opts.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    window.qteamQuiz = { occasion: b.getAttribute('aria-label') };
  }));

  // Shorts slider: 7 videos, 3 visible, click a card to play it in place.
  const box = document.querySelector('.shorts');
  if (box) {
    const track = box.querySelector('.shorts__track');
    const cards = [...track.children];
    const visible = 3, last = Math.max(0, cards.length - visible);
    const prev = document.querySelector('[data-shorts="prev"]');
    const next = document.querySelector('[data-shorts="next"]');
    const dots = document.querySelector('[data-shorts="dots"]');
    let pos = 0;
    dots.innerHTML = Array.from({ length: last + 1 }, (_, i) =>
      `<button type="button" aria-label="Відео ${i + 1}–${i + visible}"></button>`).join('');
    function show(i) {
      pos = Math.min(last, Math.max(0, i));
      const step = cards[1].offsetLeft - cards[0].offsetLeft;
      track.style.transform = `translateX(${-pos * step}px)`;
      [...dots.children].forEach((d, k) => d.setAttribute('aria-current', String(k === pos)));
      prev.setAttribute('aria-disabled', String(pos === 0));
      next.setAttribute('aria-disabled', String(pos === last));
    }
    prev.addEventListener('click', () => show(pos - 1));
    next.addEventListener('click', () => show(pos + 1));
    dots.addEventListener('click', e => { const d = e.target.closest('button'); if (d) show([...dots.children].indexOf(d)); });
    track.addEventListener('click', e => {
      const card = e.target.closest('.short');
      if (!card || card.querySelector('iframe')) return;
      // stop any other playing video
      cards.forEach(c => { if (c !== card && c.querySelector('iframe')) c.innerHTML = c.dataset.poster; });
      card.dataset.poster = card.innerHTML;
      card.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${card.dataset.yt}?autoplay=1&playsinline=1&rel=0"
        title="Відео від команди" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    });
    // swipe on touch screens
    let x0 = null;
    box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(pos + (dx < 0 ? 1 : -1));
    });
    show(0);
  }
})();

// Hosts: the six hosts rotate through the big photo, the left thumbnail and the four on the right.
(function () {
  const $ = id => document.querySelector(`[data-node-id="${id}"]`);
  if (!$('106:684')) return;
  const HOSTS = [
    { name: 'Олексій Рогозін', tags: ['З Q-team з 2016 року', 'Онлайн та офлайн'],
      desc: 'Вміє пояснити складне так, що все одразу стає зрозумілим. Професійно проводить бізнес-ігри, зокрема Cashflow, і вже десять років знайомить команди з рольовими іграми Q-team.',
      label: 'Улюблена гра', quote: '«Різдвяний детектив»: тут майже немає невинних, і спостерігати, як люди вигадують собі алібі, окрема розвага.' },
    { name: 'Євгеній Назаренко', tags: ['З Q-team з 2017 року', 'Київ', 'Онлайн та офлайн'],
      desc: 'Професійний актор. Йому достатньо кількох реплік, щоб перенести команду в атмосферу Дикого Заходу чи гангстерської Америки 30-х років. А далі люди, які ще п\'ять хвилин тому були колегами, починають жити життям своїх персонажів.',
      label: 'Улюблені ігри', quote: '«Ставки зроблено»: гангстери, інтриги, стиль Гетсбі. Для актора це просто подарунок!' },
    { name: 'Дар\'я Стрільчук', tags: ['Одеса', 'Онлайн та офлайн'],
      desc: 'Вміє передавати одеське сонце навіть через Zoom. Трохи одеського гумору, багато тепла, впевненості й щирого інтересу до людей.',
      label: 'Улюблена гра', quote: '«Спіритичний сеанс»: момент, коли дорослі серйозні люди хором викликають дух лорда Корнуелла!' },
    { name: 'Марія Чорна', tags: ['З Q-team з 2018 року', 'Онлайн', 'Українська та англійська'],
      desc: 'Учасниця та капітанка команди «Холостячки» в «Лізі сміху», працювала на радіо. Живе у Великій Британії й проводить онлайн-корпоративи українською та англійською.',
      label: 'Улюблена гра', quote: '«Зимовий детектив»: коли Грінч говорить про дедлайни, а Снігова королева вимагає KPI.' },
    { name: 'Тимофій Копилов', tags: ['З Q-team з 2017 року', 'Переважно онлайн'],
      desc: 'З ним швидко перестаєш відчувати себе на офіційному заході. Трохи гумору, дружня розмова, жодного офіціозу. Один із лідерів за кількістю онлайн-корпоративів.',
      label: 'Улюблена програма', quote: '«Капсула часу»: посміятися, подякувати колегам і залишити собі послання в майбутнє. Без пафосу та довгих промов.' },
    { name: 'Микита Гостієв', tags: ['З Q-team з 2022 року', 'Київ', 'Онлайн та офлайн'],
      desc: 'Прийшов до Q-team уже досвідченим ведучим і знайшов улюблений формат: допомагати людям знайомитися, домовлятися й відкривати колег із несподіваного боку.',
      label: 'Улюблена гра', quote: '«Козацький драйв»: подорожуємо Україною, змагаємося, сміємося і розуміємо, як багато у нас спільного.' },
  ];
  // photo slots in Figma order: main, right ×4, left
  const slots = [
    { box: $('106:684') },
    { box: $('106:687'), tag: $('106:689') }, { box: $('106:691'), tag: $('106:693') },
    { box: $('106:695'), tag: $('106:697') }, { box: $('106:699'), tag: $('106:701') },
    { box: $('106:665'), tag: $('106:667') },
  ];
  slots.forEach((s, i) => { s.img = s.box.querySelector('img'); HOSTS[i].photo = s.img.getAttribute('src'); });
  const nameEl = $('106:703'), tagsEl = $('106:704'), descEl = $('106:710');
  const labelEl = $('106:715'), quoteEl = $('106:716'), sw = $('106:711');
  const tagTpl = tagsEl.firstElementChild.cloneNode(true);
  const swTop = parseFloat(getComputedStyle(sw).top);
  let cur = 0;
  function render(k) {
    cur = (k + HOSTS.length) % HOSTS.length;
    slots.forEach((s, i) => {
      const h = HOSTS[(cur + i) % HOSTS.length];
      s.img.src = h.photo; s.img.alt = h.name; s.img.loading = 'eager';
      if (s.tag) s.tag.textContent = h.name.split(' ')[0] + ' ';
      if (i) { s.box.dataset.host = (cur + i) % HOSTS.length; s.box.setAttribute('role', 'button');
        s.box.tabIndex = 0; s.box.setAttribute('aria-label', 'Показати: ' + h.name); }
    });
    const h = HOSTS[cur];
    nameEl.textContent = h.name;
    tagsEl.replaceChildren(...h.tags.map(t => { const n = tagTpl.cloneNode(true); n.firstElementChild.textContent = t; return n; }));
    descEl.textContent = h.desc;
    labelEl.textContent = h.label;
    const cut = h.quote.indexOf('»') + 1;
    quoteEl.children[0].textContent = h.quote.slice(0, cut);
    quoteEl.children[1].textContent = h.quote.slice(cut);
    // longer bios push the arrows down instead of running under them
    const descBottom = descEl.parentElement.offsetTop + descEl.offsetHeight;
    sw.style.top = Math.max(swTop, descBottom + 24) + 'px';
  }
  const back = $('106:712'), fwd = $('106:713');
  [[back, -1, 'Попередній ведучий'], [fwd, 1, 'Наступний ведучий']].forEach(([b, d, l]) => {
    b.setAttribute('role', 'button'); b.tabIndex = 0; b.setAttribute('aria-label', l);
    b.classList.add('host-arrow'); b.addEventListener('click', () => render(cur + d));
  });
  slots.slice(1).forEach(s => s.box.addEventListener('click', () => render(+s.box.dataset.host)));
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && (e.target.matches('.host-arrow,[data-host]'))) { e.preventDefault(); e.target.click(); }
  });
  render(0);
})();
