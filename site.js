// Q-team · Новорічний корпоратив 2027
// Every Figma frame is a 1920 px canvas zoomed to the window width (--z).
// All coordinates below are in those canvas pixels.
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.22,1,.36,1)', POP = 'cubic-bezier(.34,1.56,.64,1)';
  const $ = id => document.querySelector(`[data-node-id="${id}"]`);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let Z = 1;

  function fit() { Z = root.clientWidth / 1920; root.style.setProperty('--z', Z.toFixed(5)); }
  fit();
  addEventListener('resize', fit);

  // one rAF loop for everything bound to scroll
  const onFrame = [];
  let dirty = true;
  addEventListener('scroll', () => { dirty = true; }, { passive: true });
  addEventListener('resize', () => { dirty = true; });
  (function loop() { onFrame.forEach(f => f(dirty)); dirty = false; requestAnimationFrame(loop); })();

  // a display:contents group cannot move: animate its element children instead
  function boxes(el) {
    if (!el) return [];
    return getComputedStyle(el).display === 'contents' ? [...el.children].flatMap(boxes) : [el];
  }
  function button(el, label, fn) {
    el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', label);
    el.addEventListener('click', fn);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  }

  /* ---------- links drawn as shapes ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-href]'); if (!a) return;
    const t = document.querySelector(a.dataset.href);
    if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-href]')) { e.preventDefault(); e.target.click(); }
  });

  /* ---------- 01 · polaroid tree falls in, then the title, star and medal ---------- */
  (function hero() {
    const tree = $('36:1138'); if (!tree) return;
    const photos = [...tree.children];
    const groups = {
      star: boxes($('36:1326')), title: [...boxes($('36:1135')), ...boxes($('36:1334'))], sub: boxes($('36:1321')),
      cta: [$('36:1328'), $('36:1329')], medal: boxes($('36:1339')),
      arrows: ['36:1332', '36:1333', '36:1337', '36:1338'].flatMap(id => boxes($(id))),
      labels: ['36:1322', '36:1323', '36:1324', '36:1325'].flatMap(id => boxes($(id))),
    };
    const all = Object.values(groups).flat().filter(Boolean);
    // a zoomed photo grows towards the middle of the screen, so the frame's edge never cuts it
    const frameEl = tree.closest('.frame');
    photos.forEach(p => p.addEventListener('mouseenter', () => {
      const f = frameEl.getBoundingClientRect(), r = p.getBoundingClientRect();
      const ox = clamp((r.left - f.left) / Math.max(1, f.width - r.width), 0, 1);
      const oy = clamp((r.top - f.top) / Math.max(1, Math.min(f.bottom, innerHeight) - f.top - r.height), 0, 1);
      p.style.transformOrigin = `${(ox * 100).toFixed(1)}% ${(oy * 100).toFixed(1)}%`;
    }));
    if (reduce) { tree.classList.add('tree-ready'); return; }
    photos.forEach(p => p.classList.add('intro-wait'));
    all.forEach(el => el.classList.add('intro-wait'));
    const show = (els, kf, opt) => els.forEach((el, i) => {
      el.classList.remove('intro-wait');
      el.animate(kf, Object.assign({ duration: 900, easing: EASE, fill: 'backwards', delay: i * 60 }, opt));
    });
    let started = false;
    async function start() {
      if (started) return; started = true;
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const ys = photos.map(p => p.offsetTop + p.offsetHeight / 2), maxY = Math.max(...ys), minY = Math.min(...ys);
      photos.forEach((p, i) => {
        const cx = p.offsetLeft + p.offsetWidth / 2, cy = ys[i];
        const dx = (rnd() * 2 - 1) * 640 + (960 - cx) * .3, dy = -(cy + 300 + rnd() * 700), da = (rnd() * 2 - 1) * 120;
        const delay = 120 + (maxY - cy) / (maxY - minY) * 1500 + rnd() * 260;
        p.classList.remove('intro-wait');
        p.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${da}deg) scale(1.35)` }, { transform: 'none' }],
          { duration: 950 + rnd() * 350, delay, easing: 'cubic-bezier(.165,.84,.44,1)', fill: 'backwards' });
      });
      await wait(2500);
      show(groups.star, [{ opacity: 0, transform: 'translateY(-240px) rotate(-70deg) scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: 1050, easing: POP });
      await wait(450);
      show(groups.title, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { delay: 0 });
      await wait(220);
      show(groups.sub, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }]);
      await wait(220);
      show(groups.cta, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { delay: 0 });
      await wait(250);
      show(groups.arrows, [{ clipPath: 'inset(-20% 100% -20% -20%)' }, { clipPath: 'inset(-20% -20% -20% -20%)' }], { duration: 900 });
      show(groups.labels, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 250 });
      tree.classList.add('tree-ready');
      await wait(700);
      show(groups.medal, [{ opacity: 0, transform: 'scale(.4) rotate(-30deg)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: POP, delay: 0 });
    }
    const imgs = [...document.querySelectorAll('#top img')];
    const ready = im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = im.onerror = r; });
    Promise.all(imgs.map(ready)).then(() => document.fonts && document.fonts.ready).then(start);
    setTimeout(start, 3500);
  })();

  /* ---------- light snow behind everything, once the visitor scrolls past the first screen ---------- */
  (function snow() {
    if (reduce) return;
    const c = document.createElement('canvas'); c.className = 'snow'; c.setAttribute('aria-hidden', 'true');
    document.body.prepend(c);
    const g = c.getContext('2d');
    let W, H, flakes = [], dpr = 1;
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(W * H / 16000);
      while (flakes.length < n) flakes.push(flake(true));
      flakes.length = n;
    }
    function flake(any) {
      const star = Math.random() < .28;
      return { x: Math.random() * W, y: any ? Math.random() * H : -10, r: star ? 2.6 + Math.random() * 2.2 : .8 + Math.random() * 1.5,
        v: .25 + Math.random() * .55, a: Math.random() * 6.28, w: .006 + Math.random() * .012, o: .45 + Math.random() * .45, star };
    }
    size(); addEventListener('resize', size);
    let vis = 0;
    onFrame.push(() => {
      const target = clamp((scrollY - innerHeight * .35) / (innerHeight * .5), 0, 1);
      vis += (target - vis) * .06;
      c.style.opacity = vis.toFixed(3);
      if (vis < .01 || document.hidden) return;
      g.clearRect(0, 0, W, H);
      g.shadowColor = 'rgba(120,140,170,.55)'; g.shadowBlur = 3;
      for (const f of flakes) {
        f.a += f.w; f.y += f.v; f.x += Math.sin(f.a) * .35;
        if (f.y > H + 10) Object.assign(f, flake(false), { x: Math.random() * W });
        g.globalAlpha = f.o;
        if (f.star) {
          g.strokeStyle = '#fff'; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath();
          for (let k = 0; k < 3; k++) { const t = f.a * .3 + k * Math.PI / 3, dx = Math.cos(t) * f.r, dy = Math.sin(t) * f.r; g.moveTo(f.x - dx, f.y - dy); g.lineTo(f.x + dx, f.y + dy); }
          g.stroke();
        } else { g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill(); }
      }
    });
  })();

  /* ---------- 02 · the stamp drifts down into the hole of the group photo; then the gallery ---------- */
  const PHOTOS = ['assets/02-vam-do-nas/img2110.webp'].concat(
    [1, 2, 3, 5, 6, 7, 8, 9, 11, 12, 14, 15, 16, 17, 18, 19, 21, 23, 28, 30, 31, 32, 34, 35, 36, 37, 38, 40, 41, 43,
      4, 10, 13, 20, 22, 24, 25, 26, 27, 29, 33, 39, 42, 44].map(n => `assets/gallery/g${String(n).padStart(2, '0')}.webp`));
  (function stampAndGallery() {
    const sec = document.getElementById('pro-nas'); if (!sec) return;
    const frame = sec.querySelector('.frame');
    const hole = $('106:22'), photo = $('106:7'), old = $('106:88');
    // Figma 36:1753: the stamp starts in the benefits grid and lands in the hole of the middle photo
    const X0 = 829, Y0 = 384.6, X1 = 674.71, Y1 = 1223.84, W = 400, H = 496;
    const PX = 349.7, PY = 1151.74, PW = 1220.59, PH = 742.53, IH = PW * 869.65 / 1220.59;   // middle photo, image covers it
    const st = document.createElement('div');
    st.className = 'mstamp';
    st.style.cssText = `left:${X0}px;top:${Y0}px;width:${W}px;height:${H}px`;
    st.innerHTML = `<div class="mstamp__ph" style="background-size:${PW}px ${IH}px;background-position:${-(X1 - PX)}px ${-(Y1 - PY + (IH - PH) / 2)}px"></div>`;
    frame.firstElementChild.appendChild(st);
    old.style.display = 'none';
    let page = 0, y = 0, landedAt = false;

    onFrame.push(force => {
      if (!force && Math.abs(target() - y) < .3) return;
      y += (target() - y) * (reduce ? 1 : .18);
      if (Math.abs(target() - y) < .5) y = target();
      const off = page > 0, p = y / (Y1 - Y0), landed = p === 1 && !off;
      const rot = 3 * (1 - p) - Math.sin(p * Math.PI) * 4 * (1 - p);
      const sc = p > .9 ? 1 + (1 - p) * .4 : 1;
      st.style.transform = `translate(${(X1 - X0) * p}px,${y}px) rotate(${rot}deg) scale(${sc})`;
      st.style.setProperty('--sh', (1 - p) * 26 + 8 * Math.sin(p * Math.PI));
      st.classList.toggle('is-landed', landed);
      hole.style.opacity = landed || off ? 0 : 1;
      st.style.visibility = off ? 'hidden' : '';
      if (landed && !landedAt) { landedAt = true; }
    });
    function target() {
      const s = -frame.getBoundingClientRect().top / Z, vh = innerHeight / Z;
      const t = clamp(s - (Y0 + H / 2 - vh / 2), 0, Y1 - Y0);
      return t > Y1 - Y0 - 30 ? Y1 - Y0 : t; // the last few pixels click into the hole
    }

    // gallery as in Figma: a big photo in the middle, the previous and the next one peeking in from the sides.
    // Every photo slides to its new place and size, so the next one visibly grows into the middle.
    const SLOT = { '-3': [-2800, 1211.46, 1024.26, 623.09], '-2': [-1750, 1211.46, 1024.26, 623.09], '-1': [-699.8, 1211.46, 1024.26, 623.09],
      '0': [PX, PY, PW, PH], '1': [1595.5, 1211.46, 1024.26, 623.09], '2': [2645, 1211.46, 1024.26, 623.09], '3': [3700, 1211.46, 1024.26, 623.09] };
    photo.style.display = 'none';
    const root = frame.firstElementChild, N = PHOTOS.length, mod = i => ((i % N) + N) % N;
    const prev = $('106:9'), next = $('106:21'), dots = $('106:10');
    prev.classList.add('chev', 'chev--l', 'chev--dark'); next.classList.add('chev', 'chev--r', 'chev--dark');
    const live = new Map();
    const put = (el, k) => { const [x, y2, w, h] = SLOT[k]; Object.assign(el.style, { left: x + 'px', top: y2 + 'px', width: w + 'px', height: h + 'px', zIndex: k === 0 ? 3 : 2 }); el.classList.toggle('is-mid', k === 0); };
    function layout(d) {
      const want = new Map();
      for (let k = -2; k <= 2; k++) want.set(mod(page + k), k);
      want.forEach((k, idx) => {
        let el = live.get(idx);
        if (!el) {
          el = document.createElement('div'); el.className = 'gslide';
          el.innerHTML = `<img src="${PHOTOS[idx]}" alt="Корпоратив Q-team" decoding="async">`;
          el.style.transition = 'none'; put(el, String(d ? Math.max(-3, Math.min(3, k + d)) : k));
          root.insertBefore(el, hole); live.set(idx, el); void el.offsetWidth; el.style.transition = '';
        }
        put(el, String(k));
      });
      live.forEach((el, idx) => { if (!want.has(idx)) { put(el, String(d > 0 ? -3 : 3)); live.delete(idx); setTimeout(() => el.remove(), 950); } });
      const k = Math.round(page / (N - 1) * 9);
      [...dots.children].forEach((dd, i) => dd.classList.toggle('is-on', i === k));
      dirty = true;
    }
    const go = d => { page = mod(page + d); layout(d); };
    button(prev, 'Попереднє фото', () => go(-1));
    button(next, 'Наступне фото', () => go(1));
    [...dots.children].forEach((dd, i) => button(dd, `Фото ${i + 1}`, () => { const p = Math.round(i / 9 * (N - 1)); const d = Math.sign(p - page); page = p; layout(d); }));
    root.addEventListener('click', e => { const sl = e.target.closest('.gslide'); if (!sl || sl.classList.contains('is-mid')) return; go(sl.getBoundingClientRect().left > innerWidth / 2 ? 1 : -1); });
    let x0 = null;
    root.addEventListener('touchstart', e => { if (e.target.closest('.gslide')) x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); });
    layout(0);
  })();

  /* ---------- 03 · programme: the row near the middle of the screen opens, like an accordion ---------- */
  (function accordion() {
    const ids = ['106:397', '106:405', '106:422', '106:430', '106:438'];
    const rows = ids.map($); if (!rows[0]) return;
    const FULL = [
      'Розігрів залу і квіз на знайомство: два факти про колегу або компанію правдиві, один вигаданий',
      'Ліцензійна гра із випробуваннями на вибір та загадками легендарного телешоу',
      'Рольова квесторія, де кожен отримує роль, костюм і частину таємної інформації, що допоможе команді розв’язати детектив. 40+ сюжетів на вибір',
      'Часто найемоційніший момент вечора, коли обіймаються й не стримують сліз. «Дрібнички, що надихають»: анонімні відповіді колег на великому екрані. «Три подяки»: кожен дякує трьом колегам за конкретний вчинок',
      'Послання собі й команді, які відкриєте разом через пів року',
    ];
    // one stamp per row, as in Figma «повний текст для всіх пунктів»: own photo, colour and tilt.
    // The stamp sits on the open row's line, between the title and the description; a long title gets a smaller stamp.
    const STAMPS = [
      { ph: 'assets/acc/a1.webp', col: '#4635c9', rot: -6 },
      { ph: null, col: '#ec187e', rot: 4.5 },
      { ph: 'assets/acc/a3.webp', col: '#ec187e', rot: -7.4 },
      { ph: 'assets/acc/a4.webp', col: '#4635c9', rot: 3.2 },
      { ph: 'assets/acc/a5.webp', col: '#ec187e', rot: -4 },
    ];
    const list = $('106:395'), orig = $('106:446'), fortImg = $('106:448').querySelector('img');
    orig.style.display = 'none';
    list.classList.add('acc-list');
    const parts = rows.map((r, i) => {
      const [pill, title, desc, arrow] = r.children;
      r.classList.add('acc'); pill.classList.add('acc__pill'); title.classList.add('acc__title');
      desc.classList.add('acc__desc'); arrow.classList.add('acc__arrow');
      const text = desc.querySelector('p'), facts = desc.querySelector('[data-name="Факти"]');
      if (facts) facts.classList.add('acc__facts');
      text.textContent = FULL[i];   // full text on every row keeps the rows from changing height
      return { r };
    });
    const stamps = STAMPS.map((d, i) => {
      const el = document.createElement('div'); el.className = 'astamp'; el.setAttribute('aria-hidden', 'true');
      el.style.setProperty('--rot', d.rot + 'deg'); el.style.setProperty('--col', d.col);
      el.style.zIndex = 3 + i;
      el.innerHTML = '<span class="astamp__edge"></span><span class="astamp__ph"><img alt="" decoding="async"></span>';
      const img = el.querySelector('img');
      if (d.ph) img.src = d.ph; else { img.src = fortImg.getAttribute('src'); img.className = fortImg.getAttribute('class'); }
      list.appendChild(el); return el;
    });
    const DESC = 1284, GAP = 28, BULGE = 18, SW = 271.1, SH = 342.2;
    function place() {
      const lb = list.getBoundingClientRect(), z = lb.width / 1800;
      parts.forEach((p, i) => {
        const r = rows[i], t = r.querySelector('.acc__title'), rg = document.createRange();
        rg.selectNodeContents(t);
        const tr = rg.getBoundingClientRect(), ts0 = new DOMMatrix(getComputedStyle(t).transform).a || 1;
        const x0 = (tr.left - lb.left) / z, w = (tr.width / z) / ts0;          // title text at scale 1
        const room = DESC - BULGE - GAP - (x0 + w);                            // free width after the title
        const sc = Math.max(.62, Math.min(.92, (room - GAP) / SW));
        const ts = Math.max(1, Math.min(1.17, (DESC - BULGE - GAP * 2 - SW * sc - x0) / w));
        r.style.setProperty('--ts', ts.toFixed(3));
        const sw = SW * sc, left = Math.min(DESC - BULGE - sw, x0 + w * ts + GAP + BULGE);
        const cy = r.offsetTop + r.offsetHeight / 2, sh = SH * sc;
        const top = Math.min(cy - sh / 2, list.offsetHeight - sh - 24);          // never over the timeline below, tilt included
        const el = stamps[i];
        el.style.left = (left + sw / 2 - SW / 2) + 'px'; el.style.top = (top + sh / 2 - SH / 2) + 'px';
        el.style.setProperty('--sc', sc.toFixed(3));
      });
    }
    let cur = -1, lock = 0;
    function open(i) {
      if (i === cur) return; cur = i;
      parts.forEach((p, k) => p.r.classList.toggle('is-open', k === i));
      // the open row's stamp drops in, the one before it slides away and waits above again
      stamps.forEach((el, k) => {
        if (k === i) { el.classList.remove('is-gone'); el.classList.add('is-in'); }
        else if (el.classList.contains('is-in')) {
          el.classList.remove('is-in'); el.classList.add('is-gone');
          clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('is-gone'), 900);
        }
      });
    }
    rows.forEach((r, i) => {
      r.addEventListener('mouseenter', () => { lock = performance.now() + 2500; open(i); });
      r.addEventListener('click', () => { lock = performance.now() + 4000; open(i); });
    });
    list.addEventListener('mouseleave', () => { lock = 0; dirty = true; });
    // rows never change height, so fixed fifths of the list are a stable trigger; a small margin stops flicker at the edges
    onFrame.push(force => {
      if (!force || performance.now() < lock) return;
      const b = list.getBoundingClientRect();
      if (b.bottom < 0 || b.top > innerHeight) return;
      const t = (innerHeight * .55 - b.top) / b.height * 5;
      let i = clamp(Math.floor(t), 0, 4);
      if (cur >= 0 && i !== cur && Math.abs(t - (i > cur ? i : cur)) < .12) return;
      open(i);
    });
    place(); addEventListener('resize', place);
    if (document.fonts) document.fonts.ready.then(place);
    open(1);
  })();

  /* ---------- 04 · quiz: 3 questions and the request form ---------- */
  (function quiz() {
    const box = document.getElementById('quiz'); if (!box) return;
    const Q = [
      { t: 'Яка нагода свята?', o: ['Новорічний корпоратив', 'Тімбілдинг', 'Річниця компанії', 'Інше'] },
      { t: 'Де проводимо?', o: ['На нашій локації', 'Виїзний', 'Онлайн'] },
      { t: 'Скільки буде учасників?', o: ['4–25 людей', '26–50 людей', '51–100 людей', '100+ людей'] },
    ];
    const prog = $('106:499'), fill = $('106:501'), timer = $('106:502'), title = $('106:503');
    $('106:497').classList.add('quiz-card');
    const answers = [];
    let step = 0, left = 180, tid = null;
    const tick = () => { timer.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); };
    const startTimer = () => { if (!tid) tid = setInterval(() => { left = Math.max(0, left - 1); tick(); if (!left) clearInterval(tid); }, 1000); };
    const setFill = n => { fill.style.width = (373.7 + (1434 - 373.7) * n / 3) + 'px'; };
    fill.style.transition = `width .7s ${EASE}`;
    function render() {
      box.querySelectorAll('.q-step').forEach(o => {
        o.classList.add('is-out');
        if (reduce) return o.remove();
        o.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 260, easing: EASE, fill: 'forwards' }).onfinish = () => o.remove();
      });
      const s = document.createElement('div'); s.className = 'q-step';
      setFill(step);
      prog.textContent = `Питання ${Math.min(step + 1, 4)} / 4`;
      if (step < 3) {
        const q = Q[step], n = q.o.length, x0 = 960 - (n * 255 + (n - 1) * 138.1) / 2;
        title.textContent = q.t;
        q.o.forEach((label, j) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'q-opt';
          b.style.left = (x0 + j * 393.1) + 'px';
          b.setAttribute('aria-pressed', String(answers[step] === label));
          b.innerHTML = `<span class="q-opt__ph"><img src="assets/quiz/c${step}-${j}.jpg" alt=""></span><span class="q-opt__t">${label}</span>`;
          b.addEventListener('click', () => {
            if (s.classList.contains('is-out')) return;
            answers[step] = label; startTimer(); setFill(step + 1);
            s.querySelectorAll('.q-opt').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
            setTimeout(() => { step++; render(); }, 420);
          });
          s.appendChild(b);
        });
      } else {
        title.textContent = 'Куди надіслати 4 програми?';
        const plot = document.querySelector('.qp__pick.is-chosen');
        s.innerHTML = `<p class="q-thanks">Дякуємо за відповіді!</p>
          <div class="q-chips">${answers.map(a => `<span>${a}</span>`).join('')}${plot ? `<span>${plot.dataset.plot}</span>` : ''}</div>
          <form class="q-form" novalidate>
            <label><span class="sr">Ваше ім’я</span><input name="name" autocomplete="name" placeholder="Ваше ім’я" required></label>
            <label><span class="sr">Телефон</span><input name="phone" type="tel" autocomplete="tel" placeholder="38 (123) 456-78-90" required></label>
            <label><span class="sr">Назва компанії</span><input name="company" autocomplete="organization" placeholder="Назва компанії (необов’язково)"></label>
            <button class="q-send" type="submit">Отримати програми</button>
            <p class="q-err" role="alert" hidden></p>
          </form>`;
        const f = s.querySelector('form');
        f.addEventListener('submit', async e => {
          e.preventDefault();
          const name = f.elements.name, phone = f.elements.phone, err = f.querySelector('.q-err');
          const badN = !name.value.trim(), badP = phone.value.replace(/\D/g, '').length < 9;
          name.classList.toggle('is-bad', badN); phone.classList.toggle('is-bad', badP);
          if (badN || badP) { err.hidden = false; err.textContent = badN ? 'Вкажіть, як до вас звертатися.' : 'Перевірте номер телефону: потрібно щонайменше 9 цифр.'; (badN ? name : phone).focus(); return; }
          err.hidden = true;
          const data = { occasion: answers[0], place: answers[1], people: answers[2], plot: plot ? plot.dataset.plot : '', name: name.value.trim(), phone: phone.value.trim(), company: f.elements.company.value.trim() };
          if (window.QTEAM_FORM_ENDPOINT) { try { await fetch(window.QTEAM_FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); } catch (_) { } }
          clearInterval(tid);
          title.textContent = 'Дякуємо! Заявку отримали';
          s.innerHTML = `<p class="q-done">Надішлемо 4 програми під вашу команду на ${data.phone}</p>`;
        });
      }
      if (step > 0) {
        const back = document.createElement('button'); back.type = 'button'; back.className = 'q-back'; back.textContent = 'Попереднє питання';
        back.addEventListener('click', () => { step--; render(); });
        s.appendChild(back);
      }
      box.appendChild(s);
      if (!reduce) [...s.children].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 120 + i * 70, easing: EASE, fill: 'backwards' }));
    }
    render();
  })();

  /* ---------- 06 · stamps stand straight, then the photo stamps peel off one after another ---------- */
  (function stamps() {
    const els = ['106:653', '106:656'].map(id => $(id) && $(id).firstElementChild).filter(Boolean);
    if (reduce || !els.length) return;
    els.forEach(el => { el.dataset.rot = getComputedStyle(el).rotate; el.style.rotate = '0deg'; el.style.transition = `rotate 1s ${POP}, translate 1s ${POP}`; });
    let next = 0;
    onFrame.push(force => {
      if (!force || next >= els.length) return;
      const el = els[next], r = el.getBoundingClientRect();
      if (r.top + r.height / 2 < innerHeight * .62) {
        el.style.rotate = ''; el.style.translate = '0 -6px';
        setTimeout(() => { el.style.translate = ''; }, 500);
        next++;
        if (next < els.length) setTimeout(() => { dirty = true; }, 450);
      }
    });
  })();

  /* ---------- 07 · hosts: arrows, thumbnails, smooth swap, next host every 10 s ---------- */
  (function hosts() {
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
    const sec = document.getElementById('veduchi'), frame = sec.querySelector('.frame');
    const slots = [
      { box: $('106:684') },
      { box: $('106:687'), tag: $('106:689') }, { box: $('106:691'), tag: $('106:693') },
      { box: $('106:695'), tag: $('106:697') }, { box: $('106:699'), tag: $('106:701') },
      { box: $('106:665'), tag: $('106:667') },
    ];
    slots.forEach((s, i) => { s.img = s.box.querySelector('img'); HOSTS[i].photo = s.img.getAttribute('src'); });
    // thumbnails travel outside their own little frames while switching
    slots.forEach(s => { s.box.parentElement.style.overflow = 'visible'; });
    const text = $('106:702'), nameEl = $('106:703'), tagsEl = $('106:704'), descBox = $('106:709'), descEl = $('106:710');
    const labelEl = $('106:715'), quoteEl = $('106:716'), sw = $('106:711'), sticker = $('106:714');
    const tagTpl = tagsEl.firstElementChild.cloneNode(true);
    // long names and three tags wrap instead of running under the «Улюблена гра» sticker
    const room = sticker.offsetLeft - text.offsetLeft - 32;
    nameEl.classList.add('host-name'); nameEl.style.maxWidth = room + 'px';
    tagsEl.classList.add('host-tags'); tagsEl.style.maxWidth = room + 'px';
    const fade = [text, sticker];
    let cur = 0;
    function layout() {
      const t1 = nameEl.offsetHeight + 26, t2 = t1 + tagsEl.offsetHeight + 26, t3 = Math.max(328.65, t2 + descEl.offsetHeight + 54);
      tagsEl.style.top = t1 + 'px'; descBox.style.top = t2 + 'px'; sw.style.top = t3 + 'px';
      const h = Math.max(1158, text.offsetTop + t3 + 60.35 + 70) + 'px';
      frame.style.height = h; frame.firstElementChild.style.height = h;
    }
    function fill(slotsOnly) {
      slots.forEach((s, i) => {
        const k = (cur + i) % HOSTS.length, h = HOSTS[k];
        s.img.src = h.photo; s.img.alt = h.name; s.img.loading = 'eager';
        if (s.tag) s.tag.textContent = h.name.split(' ')[0] + ' ';
        if (i) { s.box.dataset.host = k; s.box.setAttribute('aria-label', 'Показати: ' + h.name); }
      });
      if (!slotsOnly) fillText();
    }
    function fillText() {
      const h = HOSTS[cur];
      nameEl.textContent = h.name;
      tagsEl.replaceChildren(...h.tags.map(t => { const n = tagTpl.cloneNode(true); n.firstElementChild.textContent = t; return n; }));
      descEl.textContent = h.desc;
      labelEl.textContent = h.label;
      const cut = h.quote.indexOf('»') + 1;
      quoteEl.children[0].textContent = h.quote.slice(0, cut);
      quoteEl.children[1].textContent = h.quote.slice(cut);
      layout();
    }
    // photos travel between their places: the next host grows from its thumbnail into the big frame,
    // the current one shrinks into the thumbnail on the left, the rest slide one place along
    const ORDER = [5, 0, 1, 2, 3, 4];   // slots from left to right on the screen
    let busy = false;
    function show(k) {
      k = (k + HOSTS.length) % HOSTS.length;
      if (k === cur || busy) return;
      let delta = k - cur; if (delta > 3) delta -= 6; if (delta < -2) delta += 6;
      if (reduce) { cur = k; return fill(); }
      busy = true;
      const before = ORDER.map(i => slots[i].box.getBoundingClientRect());
      const out = fade.map(el => el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 300, easing: EASE, fill: 'forwards' }));
      cur = k; fill(true);
      ORDER.forEach((i, q) => {
        const box = slots[i].box, from = q + delta, now = box.getBoundingClientRect();
        if (from < 0 || from > 5) {   // came round from the other end: appear in place
          box.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 250, easing: EASE, fill: 'backwards' });
          return;
        }
        const r = before[from], sx = r.width / now.width, sy = r.height / now.height;
        const dx = (r.left - now.left) / Z, dy = (r.top - now.top) / Z;
        box.style.zIndex = from === 1 || i === 0 ? 5 : 4;
        box.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
                     { transformOrigin: '0 0', transform: 'none' }], { duration: 1000, easing: EASE })
          .onfinish = () => { box.style.zIndex = ''; };
      });
      slots.forEach(sl => sl.tag && sl.tag.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 450, fill: 'backwards' }));
      out[0].onfinish = () => {
        fillText();
        fade.forEach(el => el.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE, fill: 'forwards' }));
      };
      setTimeout(() => { busy = false; }, 1000);
    }
    const back = $('106:712'), fwd = $('106:713');
    back.classList.add('chev', 'chev--l', 'chev--dark'); fwd.classList.add('chev', 'chev--r');
    button(back, 'Попередній ведучий', () => { show(cur - 1); restart(); });
    button(fwd, 'Наступний ведучий', () => { show(cur + 1); restart(); });
    slots.slice(1).forEach(s => button(s.box, 'Показати ведучого', () => { show(+s.box.dataset.host); restart(); }));
    // autoplay every 10 s while the block is on screen and the visitor is not pointing at it
    let seen = false, hover = false, timer = null;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .35 }).observe(sec);
    sec.addEventListener('mouseenter', () => { hover = true; });
    sec.addEventListener('mouseleave', () => { hover = false; });
    function restart() { clearInterval(timer); timer = setInterval(() => { if (seen && !hover && !document.hidden) show(cur + 1); }, 10000); }
    fill(); restart();
  })();

  /* ---------- 08 · the ornament sways, falls and breaks ---------- */
  (function ball() {
    const sec = document.getElementById('vidguky'); if (!sec) return;
    const whole = $('106:785'), broken = $('106:815'), canvas = whole.parentElement;
    const floor = new Image(); floor.src = 'assets/ball/rect104.png'; floor.alt = ''; floor.className = 'ball-floor';
    floor.style.cssText = 'left:124.9px;top:854.4px;width:197.4px';
    const shards = document.createElement('div'); shards.className = 'shards'; shards.style.cssText = 'left:222px;top:880px';
    canvas.append(floor, shards);
    whole.classList.add('ball'); broken.classList.add('ball-broken');
    let dropped = false;
    function breakNow() {
      whole.style.opacity = 0;
      broken.classList.add('on'); floor.classList.add('on');
      if (reduce) return;
      sec.querySelector('.frame').animate([{ translate: '0 0' }, { translate: '0 4px' }, { translate: '0 -2px' }, { translate: '0 0' }], { duration: 350 });
      const cols = ['#C8213F', '#F3D9C4', '#E8B04B', '#EC187E', '#9E1630'];
      for (let i = 0; i < 16; i++) {
        const b = document.createElement('i'); b.style.background = cols[i % cols.length]; shards.appendChild(b);
        const ang = Math.PI * (1.05 + Math.random() * .9), d = 60 + Math.random() * 140;
        b.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d * .55 + 30}px) rotate(${Math.random() * 540}deg)`, opacity: 0 }],
          { duration: 700, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
      }
    }
    function drop() {
      if (dropped) return; dropped = true;
      if (reduce) return breakNow();
      const sway = whole.animate([{ rotate: '0deg' }, { rotate: '7deg', offset: .18 }, { rotate: '-9deg', offset: .38 }, { rotate: '11deg', offset: .58 }, { rotate: '-6deg', offset: .78 }, { rotate: '3deg' }],
        { duration: 1700, easing: 'ease-in-out', fill: 'forwards' });
      sway.onfinish = () => {
        whole.animate([{ rotate: '3deg', translate: '0 0' }, { rotate: '24deg', translate: '-26px 588px' }], { duration: 620, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' });
        setTimeout(breakNow, 600);
      };
    }
    onFrame.push(force => {
      if (!force || dropped) return;
      const r = sec.getBoundingClientRect();
      if ((r.top <= 60 && r.bottom > innerHeight * .4) || r.top < innerHeight * .25) drop();
    });
  })();

  /* ---------- 08 · shorts slider: 7 videos, 3 visible, next one every 10 s ---------- */
  (function shorts() {
    const box = document.querySelector('.shorts'); if (!box) return;
    const track = box.querySelector('.shorts__track'), orig = [...track.children], n = orig.length;
    // endless ribbon: a copy of every video on each side, and after a move past either copy
    // the track jumps back by one full set without animation, so the loop never shows a rewind
    const copy = () => orig.map(c => { const k = c.cloneNode(true); k.tabIndex = -1; k.querySelectorAll('img').forEach(i => i.loading = 'lazy'); return k; });
    track.prepend(...copy()); track.append(...copy());
    const cards = [...track.children];
    const prev = document.querySelector('[data-shorts="prev"]'), next = document.querySelector('[data-shorts="next"]');
    const dots = document.querySelector('[data-shorts="dots"]');
    prev.classList.add('chev', 'chev--l', 'chev--dark'); next.classList.add('chev', 'chev--r', 'chev--dark');
    let pos = n;
    dots.innerHTML = orig.map((_, i) => `<button type="button" aria-label="Відео ${i + 1}"></button>`).join('');
    const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
    function put(i, anim) {
      pos = i;
      track.style.transition = anim ? '' : 'none';
      track.style.transform = `translateX(${-pos * step()}px)`;
      if (!anim) void track.offsetWidth;
      const k = ((pos % n) + n) % n;
      [...dots.children].forEach((d, j) => d.setAttribute('aria-current', String(j === k)));
    }
    function show(i) {
      // fast clicks can outrun the reset: shift by one set first so the track never runs out of cards
      if (i < 1 || i > 3 * n - 4) { const d = i < 1 ? n : -n; put(pos + d, false); i += d; }
      put(i, true);
    }
    track.addEventListener('transitionend', e => {
      if (e.target !== track || playing()) return;
      if (pos >= 2 * n) put(pos - n, false); else if (pos < n) put(pos + n, false);
    });
    const playing = () => !!track.querySelector('iframe');
    prev.addEventListener('click', () => { show(pos - 1); restart(); });
    next.addEventListener('click', () => { show(pos + 1); restart(); });
    prev.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); prev.click(); } });
    next.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next.click(); } });
    dots.addEventListener('click', e => { const d = e.target.closest('button'); if (d) { show(n + [...dots.children].indexOf(d)); restart(); } });
    function play(card) {
      if (!card || card.querySelector('iframe')) return;
      cards.forEach(c => { if (c !== card && c.querySelector('iframe')) c.innerHTML = c.dataset.poster; });
      card.dataset.poster = card.innerHTML;
      card.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${card.dataset.yt}?autoplay=1&playsinline=1&rel=0" title="Відео від команди" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    }
    track.addEventListener('click', e => play(e.target.closest('.short')));
    track.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(e.target.closest('.short')); } });
    let x0 = null;
    box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { show(pos + (dx < 0 ? 1 : -1)); restart(); } });
    let hover = false, seen = false, timer = null;
    box.addEventListener('mouseenter', () => { hover = true; }); box.addEventListener('mouseleave', () => { hover = false; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .3 }).observe(box);
    function restart() { clearInterval(timer); timer = setInterval(() => { if (seen && !hover && !playing() && !document.hidden) show(pos + 1); }, 10000); }
    put(n, false); addEventListener('resize', () => put(pos, false)); restart();
  })();
})();
