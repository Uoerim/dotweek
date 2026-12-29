// The live parts of the Dotweek page. They run only while you can see them, and stop playing by themselves once you touch them.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const again = (el, c) => { if (calm) return; el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); };

/* Dot, drawn like in the app */
const two = f => f(340) + f(684);
const MOOD = {
  meh: ['#edbd55', '#3b2207', two(x => `M${x - 140} 400H${x + 140}A140 120 0 0 1 ${x - 140} 400Z`), 'M434 690Q512 600 590 690'],
  happy: ['#a5dd7c', '#12330b', two(x => `M${x - 140} 431A140 140 0 1 0 ${x + 140} 431A140 140 0 1 0 ${x - 140} 431Z`), 'M434 629Q512 746 590 629'],
  party: ['#a5dd7c', '#12330b', two(x => `M${x - 140} 500A140 170 0 0 1 ${x + 140} 500Z`), 'M390 620Q512 830 634 620'],
};
const face = (m, flip) => { let [bg, ink, eyes, mouth] = MOOD[m]; if (flip) [bg, ink] = [ink, bg];
  return `<svg viewBox="0 0 1024 1024" aria-hidden="true"><circle cx="512" cy="512" r="512" fill="${bg}"/><g class="look"><g class="lid" fill="${ink}"><path d="${eyes}"/></g><path d="${mouth}" stroke="${ink}" stroke-width="64" stroke-linecap="round" fill="none"/></g></svg>`; };
// eyes follow the pointer, or your finger
if (!calm) { let due = false; addEventListener('pointermove', e => { if (due) return; due = true; requestAnimationFrame(() => { due = false;
  for (const g of $$('.look')) { const r = g.ownerSVGElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(60, d / 3); g.style.transform = `translate(${x / d * k}px,${y / d * k}px)`; } }); }, { passive: true }); }

/* seen or not: things outside the screen rest */
const seen = new WeakMap();
const eye = new IntersectionObserver(es => es.forEach(e => { seen.set(e.target, e.isIntersecting); e.target.classList.toggle('rest', !e.isIntersecting); }), { rootMargin: '-12% 0px' });
// plays step() again and again while el is on screen, until someone uses it
const play = (el, step, gap) => { eye.observe(el); let held = false; const stop = () => { held = true; };
  ['pointerdown', 'focusin', 'keydown'].forEach(n => el.addEventListener(n, e => e.isTrusted && stop()));
  if (!calm) (async () => { for (;;) { await wait(gap); if (held) return; if (seen.get(el) && !document.hidden) await step(() => held); } })();
  return () => held; };

/* headings, word by word */
$$('h2.in').forEach(h => { const ws = h.textContent.trim().split(/\s+/); h.textContent = ''; ws.forEach((w, i) => { const a = document.createElement('span'), b = document.createElement('span'); a.className = 'w'; a.style.setProperty('--n', i); b.textContent = w; a.append(b); h.append(a, i < ws.length - 1 ? ' ' : ''); }); });
const big = $('.big'); big.innerHTML = [...'Dotweek'].map((c, i) => `<span style="--n:${i}"${i === 1 ? ' class="o">' + face('happy', true) : '>' + c}</span>`).join(''); big.classList.add('seen');
$('.o').addEventListener('click', () => again($('.o svg'), 'hop'));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('go'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('.in').forEach(e => io.observe(e)); io.observe(big);

/* first screen: Dot puts your task on the first day with room */
{ const rows = $$('.row'), START = [5, 5, 4, 5, 3, 5, 0], n = calm ? [...START] : START.map(() => 0), ball = $('#ball'), say = $('#say'), box = $('#task'), week = $('#week'), hero = $('.hero');
  let at = 0, turn = 0, busy = false;
  ball.innerHTML = `<span class="hopper">${face('happy')}</span>`; const hopper = ball.firstChild, svg = $('svg', ball);
  rows.forEach(r => { const s = document.createElement('span'); for (let j = 0; j < 5; j++) s.append(document.createElement('i')); s.append($('em', r)); r.append(s); });
  const draw = fresh => rows.forEach((r, i) => { r.classList.toggle('on', i === at); $$('i', r).forEach((d, j) => { d.classList.toggle('f', j < n[i]); d.classList.toggle('new', i === fresh && j === n[i] - 1); }); $('em', r).textContent = n[i] === 5 ? 'Full' : n[i] ? 'Room for ' + (5 - n[i]) : 'Free'; });
  const roll = () => { const r = rows[at]; ball.style.transform = `translateY(${r.offsetTop + r.offsetHeight / 2 - ball.offsetHeight / 2}px)`; svg.style.transform = `rotate(${turn * 360}deg)`; };
  const to = i => { if (i !== at) turn += i > at ? 1 : -1; at = i; roll(); };
  const fill = async () => { busy = true; for (let i = 0; i < 7; i++) { if (START[i]) to(i); for (let j = 1; j <= START[i]; j++) { n[i] = j; draw(i); await wait(45); } n[i] = START[i]; draw(); } to(0); draw(); busy = false; };
  const fresh = async () => { if (calm) { START.forEach((v, i) => n[i] = v); to(0); return draw(); } n.fill(0); draw(); await wait(250); await fill(); };
  const put = async x => { const i = n.findIndex(k => k < 5); if (i < 0) { say.textContent = 'That week is full. Here is a new one.'; return fresh(); }
    busy = true; to(i);
    if (!calm) { const c = document.createElement('div'); c.className = 'fly'; c.textContent = x; week.append(c); const W = week.getBoundingClientRect(), a = box.getBoundingClientRect(), b = $('b', rows[i]).getBoundingClientRect();
      await c.animate([{ transform: `translate(${a.left - W.left}px,${a.top - W.top}px)` }, { transform: `translate(${b.left - W.left + 30}px,${(a.top + b.top) / 2 - W.top - 30}px) rotate(-5deg)`, offset: .55 }, { transform: `translate(${b.left - W.left}px,${b.top - W.top}px) scale(.55)`, opacity: .2 }], { duration: 720, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.catch(() => {}); c.remove(); }
    n[i]++; draw(i); again(rows[i], 'land'); again(hopper, 'hop'); say.textContent = '“' + x + '” goes on ' + DAYS[i] + '.'; busy = false; };
  $('#try').addEventListener('submit', e => { e.preventDefault(); if (busy) return; const x = box.value.trim(); if (!x) { say.textContent = 'Type something first.'; box.focus(); return; } say.setAttribute('aria-live', 'polite'); put(x); box.value = ''; box.placeholder = 'What else?'; });
  const LINES = ['Hi, I am Dot.', 'That tickles.', 'Sunday looks nice and empty.', 'One small thing is enough.']; let l = 0;
  ball.addEventListener('click', () => { again(hopper, 'hop'); say.textContent = LINES[l++ % LINES.length]; });
  draw(); roll(); addEventListener('resize', roll); document.fonts?.ready.then(roll); if (!calm) wait(500).then(fill);
  // shows itself until you try it
  const IDEAS = ['Call mom', 'Book the dentist', 'Water the plants', 'Fix the bike', 'Read 10 pages', 'Buy a gift']; let k = 0;
  say.setAttribute('aria-live', 'off'); hero.addEventListener('focusin', () => say.setAttribute('aria-live', 'polite'), { once: true });
  play($('.hero>.in'), async held => { if (busy) return; const x = IDEAS[k++ % IDEAS.length]; box.value = ''; for (const c of x) { if (held()) return; box.value += c; await wait(60); } await wait(350); if (held()) return; box.value = ''; await put(x); }, 2600);
}

/* the story: light rain, and the film */
{ const r = document.createElement('div'); r.className = 'rain'; r.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37 + 7) % 104}%;animation-duration:${2.2 + i * 7 % 5 * .35}s;animation-delay:-${(i * 13 % 30) / 10}s"></i>`).join(''); $('.story').prepend(r); eye.observe($('.story'));
  const film = $('#film'), go = $('#play'), start = () => { go.style.display = 'none'; film.controls = true; film.play().catch(() => {}); };
  go.addEventListener('click', start); $('#watch').addEventListener('click', start);
}

/* small working phones, in the app's own colors: background, ink, soft, empty dot, line, highlight */
const paint = (el, c) => ['bg', 'ink', 'soft', 'dot', 'line', 'hot'].forEach((k, i) => el.style.setProperty('--' + k, c[i]));
const phone = (img, colors, html) => { const s = $(`img[src*="${img}"]`).closest('.shot'); s.classList.add('live'); s.dataset.ui = ''; if (colors) paint(s, colors); s.innerHTML = `<div class="ph">${html}</div>`; return s; };
const pips = (n, extra = '') => `<div class="pips"><span>${[0, 1, 2, 3, 4].map(j => `<i class="${j < n ? 'f' : ''}"></i>`).join('')}</span><em style="font-style:normal">${n === 5 ? 'Full' : n ? 'Room for ' + (5 - n) : 'Free'}</em>${extra}</div>`;
const day = (d, n, now, more = '') => `<div class="day${now ? ' now' : ''}"><div><b>${DAYS[d].toUpperCase()}</b>${pips(n)}</div>${more}</div>`;
const todo = (t, c = '') => `<div class="todo ${c}"><u></u><span>${t}</span></div>`;
const tabs = (on, m = 'happy') => `<div class="tabs" aria-hidden="true">${['Week', 'Month', '', 'Habits', 'Stats'].map(t => t ? t === on ? `<b>${t}</b>` : `<span>${t}</span>` : `<span class="me">${face(m)}</span>`).join('')}</div>`;

/* fell behind: Dot moves the late task to Sunday */
{ const s = phone('late.webp', ['#d5e0e7', '#15252f', '#485a65', '#a0b2bd', '#b8c8d2', '#2b8ad2'], `<div class="top">Dec 21 to Dec 27</div>${[5, 4, 5, 3, 5, 5, 0].map((n, i) => day(i, n, i === 3, i === 1 ? todo('Call mom', 'late') : i === 6 ? todo('Call mom', 'gone') : '')).join('')}<div class="bub"><span></span><button type="button">Find room</button></div>${tabs('Week', 'meh')}`);
  const ph = $('.ph', s), a = $('.todo.late', s), b = $$('.todo', s)[1], me = $('.me', s), text = $('.bub span', s), btn = $('.bub button', s), sun = $$('.day', s)[6], pip = $('i', sun), word = $('em', sun); let busy = false, done = false;
  const reset = () => { done = false; a.classList.remove('gone'); b.classList.add('gone'); pip.className = ''; word.textContent = 'Free'; me.innerHTML = face('meh'); text.textContent = '1 task slipped by. It happens. Shall I find room?'; btn.textContent = 'Find room'; };
  const move = async () => { if (busy) return; if (done) return reset(); busy = true; a.classList.add('gone');
    if (!calm) { const c = document.createElement('div'); c.className = 'chip'; c.textContent = 'Call mom'; ph.append(c); const P = ph.getBoundingClientRect(), A = a.getBoundingClientRect(), B = b.getBoundingClientRect(), x = A.left - P.left;
      await c.animate([{ transform: `translate(${x}px,${A.top - P.top}px)` }, { transform: `translate(${x + P.width * .32}px,${(A.top + B.top) / 2 - P.top}px) rotate(7deg)` }, { transform: `translate(${x}px,${B.top - P.top}px)` }], { duration: 950, easing: 'cubic-bezier(.45,0,.2,1)' }).finished.catch(() => {}); c.remove(); }
    b.classList.remove('gone'); pip.className = 'f new'; word.textContent = 'Room for 4'; me.innerHTML = face('party'); again(me.firstChild, 'hop'); text.textContent = 'Call mom has a Sunday now.'; btn.textContent = 'Again'; done = true; busy = false; };
  reset(); btn.addEventListener('click', move);
  play(s, async () => { btn.classList.add('push'); await wait(180); btn.classList.remove('push'); await move(); }, 3000);
}

/* habits and water: press them */
{ const L = 'MTWTFSS', H = [['Stretch', [1, 1, 1, 1, 1, 0, 0], 5], ['Journal', [1, 1, 1, 1, 1, 0, 0], 7], ['Read 10 pages', [1, 1, 1, 1, 1, 0, 0], 15]];
  const s = phone('habits.webp', ['#d6ebe4', '#12302a', '#42605a', '#9cbdb4', '#b6d3cb', '#1f9f86'], `<div class="top">Habits this week</div><div class="drink"><button type="button" class="cup" aria-label="Drink a cup of water"><span class="sea"><svg viewBox="0 0 200 115" preserveAspectRatio="none" aria-hidden="true"><path d="M0 7Q12.5 0 25 7T50 7T75 7T100 7T125 7T150 7T175 7T200 7V115H0Z" fill="currentColor"/></svg></span></button><div><b>Water</b><span class="cups"></span><span>Press each time you drink</span></div></div>${H.map(([n, d], i) => `<div class="habit"><p><b>${n}</b><em></em></p><div class="seven">${d.map((f, j) => j === 5 ? `<button type="button" class="today" data-h="${i}" aria-pressed="false" aria-label="${n} today"><i></i>S</button>` : `<span class="${f ? 'f' : ''}"><i></i>${L[j]}</span>`).join('')}</div></div>`).join('')}`);
  let cups = 5; const cup = $('.cup', s), said = $('.cups', s), ts = $$('.today', s);
  const pour = () => { cup.style.setProperty('--full', cups / 8); said.textContent = cups === 8 ? '8 of 8 cups. Done!' : cups + ' of 8 cups'; };
  const mark = (t, on) => { const i = +t.dataset.h; t.classList.toggle('f', on); t.setAttribute('aria-pressed', on); $$('.habit em', s)[i].textContent = H[i][2] + on + ' days in a row'; };
  const drink = () => { cups = cups === 8 ? 0 : cups + 1; pour(); };
  cup.addEventListener('click', drink); ts.forEach(t => { mark(t, false); t.addEventListener('click', () => mark(t, !t.classList.contains('f'))); }); pour();
  let k = 0; const STEPS = [drink, () => mark(ts[0], true), drink, () => mark(ts[1], true), drink, () => mark(ts[2], true), () => {}, () => { cups = 5; pour(); ts.forEach(t => mark(t, false)); }];
  play(s, async () => STEPS[k++ % STEPS.length](), 1300);
}

/* month: press a day */
{ const V = [55, 35, 35, 75, 55, 15, 0, 55, 40, 40, 75, 55, 15, 0, 55, 40, 40, 75, 55, 15, 35, 15, 100, 15, 0, 80, 15, 50, 0, 100, 0];
  const s = phone('month.webp', ['#f8e0d2', '#38190f', '#74493a', '#d6ab96', '#e8c5b3', '#f05a3c'], `<div class="top">Fuller dot, fuller day</div><div class="num">26</div><div class="mname"><span><b>DECEMBER</b> 2026</span><span class="wd">Sat</span></div><div class="grid"><span></span>${V.map((v, i) => `<div class="cell" style="--v:${v};--k:${i}"><i></i>${i + 1}</div>`).join('')}</div>`);
  s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'December as a grid of dots, filled more on busier days');
  const cells = $$('.cell', s), num = $('.num', s), wd = $('.wd', s), pick = i => { cells.forEach((c, j) => c.classList.toggle('sel', i === j)); num.textContent = i + 1; wd.textContent = DAYS[(i + 1) % 7].slice(0, 3); };
  pick(25); cells.forEach((c, i) => c.addEventListener('click', () => pick(i)));
  const TOUR = [22, 10, 14, 29, 3, 25]; let k = 0; play(s, async () => pick(TOUR[k++ % TOUR.length]), 1700);
}

/* themes: the whole part changes color */
{ const T = { Paper: ['#dddbd7,#262524,#5b5955,#aeaba5,#c4c1bb,#f36b1c', '#323232,#e6e4e0,#b3b0ab,#5c5b59,#4a4948,#f36b1c'], Snow: ['#ffffff,#141414,#5f5f5f,#cccccc,#e0e0e0,#ee4b2b', '#000000,#f2f2f2,#a0a0a0,#3a3a3a,#2a2a2a,#ff5c3d'], Ocean: ['#d5e0e7,#15252f,#485a65,#a0b2bd,#b8c8d2,#2b8ad2', '#16232c,#e0eaf0,#a3b4bf,#43545f,#2f404b,#4aa8ee'], Forest: ['#dbe3d3,#1e281a,#4e5a45,#a7b39b,#bfcab4,#4c9632', '#1e291d,#e3eadd,#abb8a3,#4a5847,#364434,#7fc65c'], Berry: ['#eedce1,#2e1820,#684955,#c2a3ad,#d8c0c8,#d8447a', '#2b1921,#f1e1e7,#c2a7b1,#5c444e,#46313a,#f0679a'], Lavender: ['#e6e0f0,#241c33,#5a4f6e,#b5a9ca,#cec4df,#9270dc', '#221c30,#ebe5f5,#b3a7c6,#51466a,#3b3250,#ab8cf2'], Mint: ['#d6ebe4,#12302a,#42605a,#9cbdb4,#b6d3cb,#1f9f86', '#142824,#def0ea,#9dbbb3,#3e5a53,#2b433d,#46cdb0'], Sunset: ['#f8e0d2,#38190f,#74493a,#d6ab96,#e8c5b3,#f05a3c', '#30191a,#fae5da,#cfa498,#69433f,#4c2f2d,#ff7f56'], Coffee: ['#e8dccb,#2e2015,#665240,#bfab92,#d4c3ad,#b87333', '#261d16,#f0e5d6,#b9a68f,#57483a,#40342a,#d59552'], Lemon: ['#f7efc4,#2e2a10,#645c2f,#cbbf80,#e0d69f,#d99a00', '#28250f,#f5efcf,#bab17f,#585126,#413c1b,#f5c722'], Slate: ['#dadfe6,#1a212b,#4d5866,#a5afbc,#bec6d1,#6485b8', '#1b2029,#e3e8ef,#a5afbd,#465060,#333b48,#83a6de'], Mono: ['#ededed,#111111,#555555,#b5b5b5,#d0d0d0,#8c8c8c', '#121212,#f0f0f0,#a3a3a3,#444444,#303030,#c9c9c9'] };
  const sec = $('.also'), names = Object.keys(T);
  const wk = phone('dark.webp', null, `<div class="top">Dec 21 to Dec 27</div>${[2, 1, 5, 1, 0].map((n, i) => day(i, n)).join('')}${day(5, 4, true, todo('5km run', 'done') + todo('Read 10 pages', 'done') + todo('Walk the dog') + todo('Get groceries') + todo('Call mom'))}<div class="bub small"><span></span></div>${tabs('Week')}`);
  const st = phone('stats.webp', null, `<div class="top">Your progress</div><div class="stat"><div class="hundred">93%</div><span>25 of 27 tasks and habits done</span><div class="bars">${[30, 45, 30, 100, 30, 20, 70].map((v, i) => `<i style="--v:${v};--k:${i}"></i>`).join('')}</div>${[['Stretch', 85], ['Journal', 100], ['Read 10 pages', 92], ['5km run', 100]].map(([n, v]) => `<div class="line"><p><span>${n}</span><span>${v}%</span></p><div><i style="--v:${v}"></i></div></div>`).join('')}</div>${tabs('Stats')}`);
  [[wk, 'The week, in the theme you pick'], [st, 'A week of statistics, in the theme you pick']].forEach(([e, l]) => { e.setAttribute('role', 'img'); e.setAttribute('aria-label', l); });
  const box = document.createElement('div'); box.className = 'in'; box.innerHTML = `<div class="pick" role="group" aria-label="Themes">${names.map(n => `<button type="button" aria-label="${n}"><i></i></button>`).join('')}</div><div class="mode"><button type="button"></button><span></span></div>`; $('ul', sec).before(box); io.observe(box);
  const bs = $$('.pick button', box), sw = $('.mode button', box), name = $('.mode span', box), bars = $('.bars', st); let at = 4, dark = 1;
  const show = () => { paint(sec, T[names[at]][dark].split(',')); name.textContent = names[at] + (dark ? ', dark' : ', light'); sw.textContent = dark ? 'Turn on the light' : 'Make it dark'; bs.forEach((b, i) => { const c = T[names[i]][dark].split(','); b.setAttribute('aria-pressed', i === at); b.firstChild.style.background = c[0] === T[names[at]][dark].split(',')[0] ? c[1] : c[0]; b.firstChild.style.setProperty('--h', c[5]); }); again(bars, 'up'); };
  bs.forEach((b, i) => b.addEventListener('click', () => { at = i; show(); })); sw.addEventListener('click', () => { dark = 1 - dark; show(); }); show();
  // a tick lands on the next task now and then
  const ts = $$('.todo', wk), cheer = $('.bub span', wk), count = () => { const d = $$('.done', wk).length; cheer.textContent = d === 5 ? 'All done. Look at you!' : d + ' done, ' + (5 - d) + ' to go. Lovely pace.'; }; let k = 2; count();
  play(sec, async held => { ts[k]?.classList.add('done'); if (++k > ts.length) { k = 2; ts.slice(2).forEach(t => t.classList.remove('done')); } count(); await wait(1500); if (held()) return; at = (at + 1) % names.length; show(); }, 2000);
}

/* price: Dot rolls along with your scrolling */
{ const p = $('.price'), d = document.createElement('div'); d.className = 'roller'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = face('happy'); p.append(d); let due = false;
  const go = () => { due = false; const r = p.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight) return; const w = d.offsetWidth, k = calm ? .5 : Math.min(1, Math.max(0, (innerHeight - r.bottom + r.height * .75) / (innerHeight * .9))), x = k * (p.clientWidth - w); d.style.transform = `translateX(${x}px)`; d.firstChild.style.transform = calm ? '' : `rotate(${(x / (Math.PI * w)) * 360}deg)`; };
  addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(go); } }, { passive: true }); addEventListener('resize', go); go(); $$('.cost').forEach((c, i) => { c.classList.add('in'); c.style.setProperty('--i', i + 1); io.observe(c); });
}
eye.observe($('footer'));
