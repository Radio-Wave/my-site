(async () => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), KIT = 'site/';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
history.scrollRestoration = 'manual';
const room = new Room($('#room')), view = $('#view'), dWorks = $('#works'), dPhoto = $('#photo');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---- content ---- */
const FIX = [['Bakerlite', 'Bakelite'], ['Transjuicer', 'Transducer'], ['is a interactive transmedia instaltion', 'is an interactive transmedia installation'],
  ['voice cloning Ai linked to a llm', 'voice cloning AI linked to an LLM'], ['day to day life Striking', 'day to day life. Striking'], ['drawing forms and aethetics from reconsiling', 'drawing forms and aesthetics from reconciling'],
  ['intimite sythetic', 'intimate synthetic'], ['This was a opening', 'This was an opening'], ['project, and It remains', 'project, and it remains'], ['Xach Hill is British-Kiwi', 'Xach Hill is a British-Kiwi'], ['Entrall', 'ENTHRALL'],
  ['"Settup"', '"Setup"'], ['Top down pannels', 'Top down panels'], ['Testing pannel limits and settups', 'Testing panel limits and setups'], ['been choosen', 'been chosen']];
let data;
for (let i = 0; !data; i++) {
  try { const r = await fetch(KIT + 'content.json'); if (!r.ok) throw r.status; data = JSON.parse(FIX.reduce((t, [a, b]) => t.replaceAll(a, b), await r.text())); }
  catch (e) { if (i > 2) { view.append($('#plain').content.cloneNode(true)); return; } await new Promise(r => setTimeout(r, 400 * 2 ** i)); }
}
const works = data.works, L = data.links; Play.data(data);
// the photograph that lights the room best for each work
const COVER = {'in-light-poured-skin': 18, 'i-live-there-with-you': 4, 'the-place-where-its-buried': 2, '020524': 3, 'cuckoo-calls': 2, 'scroller': 1};
for (const w of works) {
  w.cover = w.images[COVER[w.slug] || 0];
  const T = w.text.slice(1), h = w.text[0].text.split(/\s+[—-]\s+/), cut = T.findIndex(t => t.tag === 'divider');
  const head = cut < 0 ? T : T.slice(0, cut), rest = cut < 0 ? [] : T.slice(cut);
  w.facts = w.meta.map(m => ({label: m.label, lines: head.filter(t => m.value.includes(t.text)).map(t => t.text)}));
  let intro = head.filter(t => !w.meta.some(m => m.value.includes(t.text)));
  if (!w.meta.length) {
    w.facts = [{label: 'Medium', lines: [intro[0].text]}]; intro = intro.slice(1);
    intro = intro.filter(t => { const m = t.text.match(/^Exhibited at: (.*)/); if (m) w.facts.push({label: 'Exhibited', lines: m[1].split(' · ')}); return !m; });
    if (h.length === 3) w.facts.push({label: 'Location', lines: [h[1]]});
  }
  w.intro = intro; w.sections = []; for (const t of rest) t.tag === 'divider' ? w.sections.push({title: t.text, text: [], images: []}) : w.sections.at(-1).text.push(t);
  w.images.forEach((im, i) => { im.i = i; if (!i) return; const s = w.sections.find(s => s.title === im.section) || w.sections.find(s => /Documentation|Installations/.test(s.title)); if (s) s.images.push(im); else (w.loose ||= []).push(im); });
}
const img = (im, sizes, attr = '') => {
  const M = Math.max(im.width, im.height), seen = new Set(), set = [480, 1200, 2000].map(n => [KIT + im['w' + n], Math.round(im.width * Math.min(1, n / M))]).filter(([, w]) => !seen.has(w) && seen.add(w));
  return `<span class="frame" style="--src:url('${KIT + im.w480}')"><img src="${KIT + im.w1200}" srcset="${set.map(([u, w]) => `${esc(u)} ${w}w`).join(', ')}" sizes="${sizes}" width="${im.width}" height="${im.height}" alt="${esc(im.alt)}" decoding="async" ${attr}></span>`;
};
const ext = (href, t) => `<a href="${href}">${t}</a>`;
const ELSE = `<ul class="else">
  <li>${ext(L.shortFilms, 'Short Films')}</li><li>${ext(L.phreaking, 'Phreaking Collective')}</li><li>${ext(L.ledAstray, 'LED Astray')}</li>
  <li>${ext(L.instagram, 'Instagram')}</li><li>${ext(L.cuckooSoundcloud, 'SoundCloud')}</li><li>${ext('mailto:' + L.email, L.email)}</li></ul>`;
const bio = data.about.text.find(t => t.tag === 'p').text, sent = bio.match(/[^.]+\.(?=\s|$)\s*/g).map(s => s.trim());

/* ---- views ---- */
const home = () => `<div class="home-view">
  <div class="who"><h1 class="name" data-glow>Xach Hill</h1><p class="role" data-read>${esc(data.artist.role)}</p></div>
  <div class="scene" data-live><div class="lights">${works.map((w, i) => `<a href="#/${w.slug}" tabindex="-1" aria-hidden="true" class="light" style="--k:${(w.cover.width / w.cover.height).toFixed(4)}">${img(w.cover, '(min-width:700px) 37vw, 56vw', `data-light data-lit="0" draggable="false" ${i ? 'data-wait' : 'fetchpriority="high"'}`)}</a>`).join('')}</div>
   <div class="stand" data-skull></div></div>
  <nav class="titles" aria-label="Works"><ol>${works.map(w => `<li><a href="#/${w.slug}" draggable="false"><span class="t" data-glow>${esc(w.title)}</span> <span class="yr">${w.year}</span></a></li>`).join('')}</ol></nav>
  <p class="say" data-read>${esc(sent[1])}</p>
  <footer class="foot">${ELSE}</footer></div>`;

const fig = (w, im, size, cap) => { const k = im.width / im.height;
  return `<figure style="--k:${k.toFixed(4)}"><a href="#/${w.slug}/${im.i + 1}" aria-label="Enlarge photograph ${im.i + 1}: ${esc(im.alt)}">${img(im, size, 'data-light loading="lazy"')}</a>${cap ? `<figcaption data-read>${esc(cap)}</figcaption>` : ''}</figure>`; };
const pack = (w, ims, capped) => {                  // whole photographs, packed into rows by shape, never cropped
  const R = []; let r = [], a = 0;
  for (const im of ims) { const k = im.width / im.height; if (r.length && a + k > 2.35) { R.push(r); r = []; a = 0; } r.push(im); a += k; }
  if (r.length) R.push(r);
  return R.map(r => { const A = r.reduce((s, i) => s + i.width / i.height, 0);
    return `<div class="row" style="--a:${A.toFixed(4)}">${r.map(im => fig(w, im, `(min-width:700px) ${Math.round(88 * im.width / im.height / A)}vw, 92vw`, capped && im.caption)).join('')}</div>`; }).join('');
};
const runs = ims => ims.reduce((R, im) => { const l = R.at(-1); l && im.caption && l.cap === im.caption ? l.ims.push(im) : R.push({cap: im.caption, ims: [im]}); return R; }, []);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const rows = (w, ims) => {                          // photographs that share a label (a venue, a night) hang together under it
  let out = '', loose = [];
  const flush = () => { out += pack(w, loose, true); loose = []; };
  for (const g of runs(ims)) if (g.ims.length < 2) loose.push(...g.ims); else { flush(); out += `<h3 id="at-${slug(g.cap)}" tabindex="-1" data-read>${esc(g.cap)}</h3>${pack(w, g.ims)}`; }
  flush(); return out;
};
const jump = w => { const g = runs(w.images.slice(1)).filter(g => g.ims.length > 1); return g.length < 2 ? '' : `<div class="jump"><dt>Photographs</dt>${g.map(g => `<dd><button type="button" data-jump="at-${slug(g.cap)}">${esc(g.cap)} <span class="yr">${g.ims.length}</span></button></dd>`).join('')}</div>`; };
const prose = ts => ts.map(t => t.tag === 'h2' ? `<p class="say-big" data-read>${esc(t.text)}</p>` : `<p data-read>${esc(t.text)}</p>`).join('');
const work = w => {
  const h = w.images[0], i = works.indexOf(w), p = works[(i + works.length - 1) % works.length], n = works[(i + 1) % works.length], k = h.width / h.height;
  const near = (x, t) => `<a href="#/${x.slug}"><span class="dir">${t}</span><strong data-glow>${esc(x.title)}</strong>${img(x.cover, '(min-width:700px) 28vw, 44vw', 'data-light loading="lazy"')}</a>`;
  const m = Model.SET[w.slug];
  return `<article class="work"><div class="open"><h1 data-glow ${flared ? 'data-flare="7"' : ''}>${esc(w.title)} <span class="yr">${w.year}</span></h1>
  <figure class="hero" style="--k:${k.toFixed(4)}"><a href="#/${w.slug}/1" aria-label="Enlarge photograph 1: ${esc(h.alt)}">${img(h, '(min-width:700px) 88vw, 92vw', `data-light fetchpriority="high" ${flared ? 'data-late="320" class="late"' : ''}`)}</a>${h.caption ? `<figcaption data-read>${esc(h.caption)}</figcaption>` : ''}</figure>
  <section class="piece" aria-label="The piece, in three dimensions"><div class="turn" data-model="${w.slug}" tabindex="0" role="application" aria-label="${esc(m.name)}. ${KEYS}"><img class="flatly" src="site/models/still/${w.slug}.webp" alt="" loading="lazy"></div>
   <p class="said"></p><p class="heard" aria-live="polite"></p>
   <div class="hands"><div class="btns"><button type="button" data-turn="-1" aria-label="Turn it to the left">${ARROW(-1)}</button><button type="button" data-turn="1" aria-label="Turn it to the right">${ARROW(1)}</button></div>
   <label class="orbit"><span>Lamp</span><input type="range" min="-180" max="180" step="3" value="-38" aria-label="Carry the lamp around it"></label>
   <p class="how" data-read>${how(w)}</p><button type="button" class="snd" data-sound aria-pressed="${Touch.sound}">Sound ${Touch.sound ? 'on' : 'off'}</button></div></section></div>
  <div class="lead"><dl>${w.facts.map(f => `<div><dt>${esc(f.label)}</dt>${f.lines.map(l => `<dd data-read>${esc(l)}</dd>`).join('')}</div>`).join('')}${jump(w)}</dl><div class="body first">${prose(w.intro)}</div></div>
  ${walk(w)}
  ${w.loose ? rows(w, w.loose) : ''}
  ${w.sections.map(s => `<section>${s.text.length || !s.images.length ? `<div class="part"><h2 data-glow>${esc(s.title)}</h2><div class="body">${prose(s.text)}${s.title === 'Soundscape' ? `<p><a class="out" href="${L.cuckooSoundcloud}">Listen to Cuckoo Calls on SoundCloud</a></p>` : ''}</div></div>` : `<h2 data-glow>${esc(s.title)}</h2>`}${rows(w, s.images)}</section>`).join('')}
  </article>
  <nav class="onward" aria-label="More works">${near(p, 'Previous')}<div class="stand" data-skull></div>${near(n, 'Next')}</nav>
  <footer class="foot"><a class="all" href="#/works">All works</a>${ELSE}</footer>`;
};
const KEYS = 'Enter touches it, left and right arrows turn it, up and down arrows carry the lamp around it';
const how = w => `${fine ? 'Click' : 'Tap'} ${Play.tip(w.slug)}. Drag to turn it.${fine ? ' The lamp follows your pointer.' : ' Slide to move the lamp.'}`;
const walk = w => !Touch.has(w.slug) ? '' : `<section class="touch" aria-label="Walk through the gallery"><div class="stage" data-feed tabindex="0" role="application" aria-label="${esc(w.title)}. ${esc(Touch.hint(w.slug))} Arrow keys move, Enter walks."><canvas aria-hidden="true"></canvas></div><p class="how" data-read>${esc(Touch.hint(w.slug))}</p></section>`;
const ARROW = d => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="${d < 0 ? 'M5 9 9 5M5 9l4 4M5 9h9a5 5 0 0 1 0 10h-3' : 'M19 9l-4-4M19 9l-4 4M19 9h-9a5 5 0 0 0 0 10h3'}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
const VENUE = /\s+(?=Annex by|Copeland Gallery|V&A|Das Lot|The Photographers|Millbank Tower|Luminor|Camberwell College|Southwark Park|Barge House|Cactus House)/;
const about = () => `<div class="about"><div class="stand" data-skull data-fixed></div>
  <h1 data-glow>About</h1><div class="body first"><p data-read>${esc(sent.slice(0, 1).join(' '))}</p></div>
  <dl class="contact">
   <div><dt>Commissions and lighting design</dt><dd><a href="mailto:${L.commissions}" data-glow>${L.commissions}</a></dd></div>
   <div><dt>Email</dt><dd><a href="mailto:${L.email}" data-glow>${L.email}</a></dd></div>
   <div><dt>Social</dt><dd><a href="${L.instagram}" data-glow>@xach_hill</a></dd></div>
   <div><dt>Also at</dt><dd><a href="${L.phreaking}" data-glow>Phreaking Collective</a><br><a href="${L.ledAstray}" data-glow>LED Astray</a></dd></div>
   <div><dt>Watch and listen</dt><dd><a href="${L.shortFilms}" data-glow>Short Films</a><br><a href="${L.cuckooSoundcloud}" data-glow>SoundCloud</a></dd></div></dl>
  <div class="body">${[sent.slice(1, 3), sent.slice(3, 5), sent.slice(5)].map(s => `<p data-read>${esc(s.join(' '))}</p>`).join('')}</div>
  <h2 data-glow>Selected Exhibitions</h2>
  <ul class="shows">${data.about.text.filter(t => t.tag === 'li').map(t => { const [a, b] = t.text.replace('Project·', 'Project ·').split(VENUE), at = b.lastIndexOf(' · ');
    return `<li data-read><strong>${esc(a)}</strong><span>${esc(b.slice(0, at))}</span><time>${esc(b.slice(at + 3))}</time></li>`; }).join('')}</ul></div>`;

dWorks.innerHTML = `<div class="bar"><strong>Works</strong><button type="button" data-close>Close</button></div>
  <ol class="index">${works.map(w => `<li><a href="#/${w.slug}"><span class="thumb" style="--k:${(w.cover.width / w.cover.height).toFixed(4)}">${img(w.cover, '(min-width:700px) 20vw, 96px', 'data-light loading="lazy"')}</span><span class="t" data-glow>${esc(w.title)} <span class="yr">${w.year}</span></span></a></li>`).join('')}</ol>${ELSE}`;

/* ---- routing: #/  #/slug  #/slug/3  #/works  #/about ---- */
let base = null, moved = false, inApp = 0, flared = false, lastFocus = null; const spots = new Map();
const parse = () => { const [a = '', b] = location.hash.replace(/^#\/?/, '').split('/'); const w = works.find(w => w.slug === a);
  if (w) return {base: w.slug, w, n: b && w.images[b - 1] ? +b : 0}; if (a === 'about') return {base: 'about'}; if (a === 'works') return {base: base ?? '', works: true}; return {base: ''}; };
let scrolls = 0; addEventListener('scroll', () => { if (!busyRoute && !document.querySelector('dialog[open]')) scrolls = scrollY; }, {passive: true}); let busyRoute = false, going = false, landed = 0;

// the eye adapts: fewer lights in the room, wider pupil
const see = () => { if (!base) wire(); room.stage(view, window, base === 'about' ? 2.4 : base ? 1.5 : 1.5, base === 'about' ? 3.4 : 1); hand(); };
function route(first) {
  const r = parse(), clicked = moved; moved = false; landed = performance.now(); busyRoute = true;
  document.documentElement.classList.toggle('over', !!(r.works || r.n));
  if (r.base !== base) {
    if (base !== null) spots.set(base, scrolls);
    dWorks.open && dWorks.close(); dPhoto.open && dPhoto.close();
    base = r.base; view.innerHTML = r.w ? work(r.w) : r.base === 'about' ? about() : home();
    document.body.dataset.page = r.w ? 'work' : r.base || 'home';
    scrollTo(0, clicked || first === true ? 0 : spots.get(base) || 0); scrolls = scrollY;
    Touch.start($('.stage', view), r.w, data, room, still);
    if (!r.works && !r.n) see();
    if (r.works || r.n) base === '' && wire();
    if (first !== true && clicked) view.focus({preventScroll: true});
    watchName(); flared = false;
  } else if (!r.works && dWorks.open) { dWorks.close(); see(); }
  if (!r.n && dPhoto.open) { dPhoto.close(); see(); lastFocus?.focus({preventScroll: true}); }
  if (r.works && !dWorks.open) { dWorks.showModal(); dWorks.scrollTop = 0; dWorks.querySelectorAll('.index a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#/' + base)); room.stage(dWorks, dWorks, .8); dWorks.focus(); }
  if (r.n) enlarge(r.w, r.n);
  document.title = r.works ? 'Works, Xach Hill' : r.w ? `${r.w.title} (${r.w.year}), Xach Hill` : r.base === 'about' ? 'About, Xach Hill' : 'Xach Hill, transmedia artist';
  document.querySelectorAll('[data-nav]').forEach(a => { const on = a.dataset.nav === 'about' ? base === 'about' : !!r.w; on ? a.setAttribute('aria-current', a.dataset.nav === 'about' ? 'page' : 'true') : a.removeAttribute('aria-current'); });
  requestAnimationFrame(() => { busyRoute = false; Touch.poke(); });
}
const close = to => { if (inApp > 0) history.back(); else location.replace(to); };
addEventListener('hashchange', () => { route(); });
addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]');
  const sb = e.target.closest('[data-sound]'); if (sb) { Touch.setSound(!Touch.sound); sb.textContent = 'Sound ' + (Touch.sound ? 'on' : 'off'); sb.setAttribute('aria-pressed', Touch.sound); return; }
  if (e.target.closest('[data-close]')) return close(dPhoto.open ? '#/' + base : '#/' + (base || ''));
  if (!a) { if (e.target.closest('.skip')) { e.preventDefault(); view.focus(); } return; }
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  if (a.hash === location.hash) { if (!dPhoto.open) scrollTo({top: 0, behavior: still ? 'auto' : 'smooth'}); return; }
  if (a.closest('.steps')) { e.preventDefault(); return step(a.dataset.step | 0); }
  // the second of two quick taps belongs to the title, not to whatever has just appeared under the finger
  if (going || performance.now() - landed < 500 && a.closest('figure, .onward')) return e.preventDefault();
  lastFocus = a;
  if (a.closest('.titles, .light, .index, .onward') && !still && room.ok) { e.preventDefault(); return flare(a); }
  moved = true; inApp++;
});
addEventListener('popstate', () => { if (!moved) inApp = Math.max(0, inApp - 1); });
for (const d of [dWorks, dPhoto]) d.addEventListener('cancel', e => { e.preventDefault(); close('#/' + (base || '')); });

/* a title is chosen: everything else goes out, its letters flare, and the room is lit by the name alone.
   Its page opens with the title still burning; the photograph comes up after it. */
function flare(a) {
  going = true; const word = a.matches('.light') ? $(`.titles a[href="${a.hash}"]`) : a, t = word.querySelector('[data-glow]');
  document.documentElement.classList.add('flaring'); word.classList.add('chosen'); room.dark(t); room.eye.to = 1.6; room.set(t, 9, 70);
  setTimeout(() => { going = false; document.documentElement.classList.remove('flaring'); flared = moved = true; inApp++; location.hash = a.hash; }, 300);
}

/* the room on the front page: one work lit at a time, the skull looking at it */
let chosen = -1, wired = null;
function choose(i) {
  const box = $('.home-view', view); if (!box || i === chosen && wired === box || going) return; chosen = i;
  box.querySelectorAll('.light').forEach((l, j) => { const on = i === j, m = l.querySelector('img'); if (on) fill(m); l.classList.toggle('on', on); m.dataset.lit = +on; room.set(m, +on); });
  box.querySelectorAll('.titles a').forEach((a, j) => { a.classList.toggle('on', i === j); room.set(a.querySelector('[data-glow]'), i === j ? 3 : .5); });
}
const fill = m => { if (m.dataset.hold) { m.srcset = m.dataset.hold; delete m.dataset.hold; m.src = m.dataset.src; } };
const small = () => innerWidth < 700;
function wire() {
  const box = $('.home-view', view); if (!box || box === wired) return; const first = wired === null;
  box.querySelectorAll('[data-wait]').forEach(m => { m.dataset.hold = m.srcset; m.dataset.src = m.src; m.removeAttribute('src'); m.removeAttribute('srcset'); });
  const i = Math.max(0, chosen); chosen = -1; choose(i); wired = box; follow();
  const rest = [...box.querySelectorAll('[data-hold]')]; const next = () => { const m = rest.shift(); if (!m || !m.isConnected) return; if (!m.dataset.hold) return next(); m.addEventListener('load', next, {once: true}); m.addEventListener('error', next, {once: true}); fill(m); };
  setTimeout(next, first ? 1200 : 200);
}
// on a phone the scene stays put and the list runs up into it: whichever title reaches the light is lit
let held = 0;
function follow() {
  const box = $('.home-view', view); if (!box || document.documentElement.classList.contains('over')) return;
  const as = [...box.querySelectorAll('.titles a')]; if (!small()) { for (const a of as) a.style.opacity = ''; return; }
  const under = [$('.say', box), ...box.querySelectorAll('.foot li')]; const edge = $('.scene', box).getBoundingClientRect().bottom; let best = 0;
  as.forEach((a, i) => { const b = a.getBoundingClientRect(), v = Math.max(0, Math.min(1, 1 + (b.top + 6 - edge) / (b.height * .5))); a.style.opacity = v; a.style.visibility = v < .05 ? 'hidden' : ''; if (b.top + b.height * .25 < edge) best = i + 1; });
  for (const u of under) u.style.opacity = u.getBoundingClientRect().top < edge - 4 ? 0 : '';
  if (performance.now() > held && scrollY > 4) choose(Math.min(best, as.length - 1));
}
addEventListener('scroll', follow, {passive: true}); addEventListener('resize', follow);
const over = e => { const a = e.target.closest?.('.titles a'); if (a) choose([...view.querySelectorAll('.titles a')].indexOf(a)); };
if (fine) document.addEventListener('pointerover', over);
document.addEventListener('focusin', e => { if (e.target.matches?.(':focus-visible')) { held = performance.now() + 600; over(e); } });
document.addEventListener('touchstart', e => { held = performance.now() + 500; over(e); }, {passive: true});
document.addEventListener('dragstart', e => e.target.closest?.('.home-view, .index, .onward') && e.preventDefault());
document.addEventListener('click', e => { const b = e.target.closest('[data-jump]'); if (!b) return; const h = document.getElementById(b.dataset.jump); h.scrollIntoView({behavior: still ? 'auto' : 'smooth', block: 'start'}); h.focus({preventScroll: true}); });

/* one photograph, everything else off */
let cur = null;
function enlarge(w, n) {
  const im = w.images[n - 1]; cur = {w, n};
  dPhoto.innerHTML = `<figure style="--k:${(im.width / im.height).toFixed(4)}">${img(im, `max(100vw, ${Math.round(90 * im.width / im.height)}vh)`)}</figure>
   <div class="steps"><p class="cap" data-read>${esc(im.caption || `${w.title}, ${w.year}`)}</p><div class="btns">${w.images.length > 1 ? `<button type="button" data-step="-1">Previous</button><span class="n">${n} of ${w.images.length}</span><button type="button" data-step="1">Next</button>` : ''}<button type="button" data-close>Close</button></div></div>`;
  if (!dPhoto.open) { dPhoto.showModal(); dPhoto.focus(); } room.stage(dPhoto, dPhoto);
}
function step(d) { if (!cur || !dPhoto.open) return; const N = cur.w.images.length; if (N < 2) return; const n = (cur.n - 1 + d + N) % N + 1; history.replaceState(null, '', `#/${cur.w.slug}/${n}`); enlarge(cur.w, n); dPhoto.querySelector(`[data-step="${d}"]`)?.focus({preventScroll: true}); }
dPhoto.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) step(+b.dataset.step); });
dPhoto.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
let sx = null; dPhoto.addEventListener('touchstart', e => sx = e.touches.length === 1 ? e.touches[0].clientX : null, {passive: true});
dPhoto.addEventListener('touchend', e => { if (sx === null || (visualViewport?.scale || 1) > 1.05) return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) step(d < 0 ? 1 : -1); sx = null; });

/* choosing: the thing you point at, or tab to, comes up and the rest go down */
let kept = null; const favour = a => { if (a === kept) return; kept?.classList.remove('on'); kept = a; const box = a?.closest('.index, .onward'); document.querySelectorAll('.choosing').forEach(b => b !== box && b.classList.remove('choosing')); box?.classList.add('choosing'); a?.classList.add('on'); room.favour(a); };
const pick = e => favour(e.target.closest?.('.index a, .onward a') || null);
if (fine) document.addEventListener('pointerover', pick);
document.addEventListener('focusin', e => e.target.matches?.(':focus-visible') && pick(e)); document.addEventListener('focusout', () => favour(null));

/* a small lamp in the visitor's hand: letters and the skull throw shadows from it */
const lamp = (e, on) => { if (!room.ok) return; const l = room.lamp; if (on) { l.x = e.clientX; l.y = e.clientY; } l.to = on ? 1 : 0; room.wake(); };
const free = t => !dPhoto.open && !t.closest?.('.frame, .bar, .piece, .stage');
addEventListener('pointermove', e => e.pointerType === 'mouse' && lamp(e, free(e.target)), {passive: true});
for (const t of ['touchstart', 'touchmove']) addEventListener(t, e => lamp(e.touches[0], !dPhoto.open && !e.target.closest?.('.piece, .stage')), {passive: true});
for (const t of ['touchend', 'touchcancel']) addEventListener(t, () => lamp(null, false), {passive: true});
document.documentElement.addEventListener('mouseleave', e => lamp(e, false));

/* the piece itself: drag turns it, the lamp goes round it */
const piece = () => room.ok && room.model?.ready && room.model;
let grab = null, acted = -1e9;
addEventListener('pointerdown', e => { const t = e.target.closest?.('.turn'); if (!t || !piece() || e.button) return; grab = {id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0}; if (e.pointerType === 'mouse') { t.setPointerCapture(e.pointerId); t.classList.add('held'); } });
addEventListener('pointermove', e => { const m = piece(); if (!m) return;
  if (grab && grab.id === e.pointerId) { const w = m.el.clientWidth, dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.far = Math.max(grab.far, Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0)); if (grab.far > 5) m.turn(dx / w * 4.4, e.pointerType === 'mouse' ? dy / w * 1.6 : 0); grab.x = e.clientX; grab.y = e.clientY; }
  else if (e.pointerType === 'mouse' && e.target.closest?.('.turn')) m.point(e.clientX, e.clientY); }, {passive: true});
addEventListener('pointerup', e => { const m = piece(); if (grab && m && grab.id === e.pointerId && grab.far < 8) { acted = performance.now(); if (e.pointerType !== 'mouse') m.intro = 0; m.play?.act(m.hit(e.clientX, e.clientY, e.pointerType === 'mouse' ? 30 : 46), e.clientX, e.clientY); } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { grab = null; $('.turn.held')?.classList.remove('held'); });
document.addEventListener('click', e => { const b = e.target.closest('[data-turn]'); if (b) piece()?.turn(b.dataset.turn * .5); });
view.addEventListener('input', e => { if (e.target.matches('.orbit input')) { piece()?.orbit((+e.target.value + 360) % 360); said(e.target); } });
view.addEventListener('keydown', e => { if (!e.target.matches?.('.turn')) return; const m = piece(); if (m && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) { acted = performance.now(); m.play?.act(null); } return; } const k = {ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, 15], ArrowDown: [0, -15]}[e.key]; if (!m || !k) return; e.preventDefault(); if (k[0]) m.turn(k[0]); else { m.orbit((m.angle + k[1] + 360) % 360); follows(m); } });
const said = i => { const a = (+i.value + 360) % 360; i.setAttribute('aria-valuetext', a < 45 || a > 315 ? 'in front' : a < 135 ? 'to the right' : a < 225 ? 'behind' : 'to the left'); };
const follows = m => { const i = $('.orbit input', view); if (i && document.activeElement !== i) { i.value = m.angle > 180 ? m.angle - 360 : m.angle; said(i); } };
function hand() { const m = room.model; if (m) { m.onlamp = () => follows(m); const q = $('.said', view); let was = '', ht; m.onsay = t => { if (t === was) return; q.textContent = was = t; if (performance.now() - acted < 15000) { clearTimeout(ht); ht = setTimeout(() => { const h = $('.heard', view); if (h) h.textContent = t; }, 700); } }; } }

/* a dropped connection should not leave a hole in the wall */
document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG' || !i.hasAttribute('src')) return;
  if ((i._try = (i._try || 0) + 1) > 4) { const a = i.closest('a'); i.closest('.frame').classList.add('gone'); if (a && a.closest('figure')) a.href = i.src; return; } setTimeout(() => { const s = i.srcset; i.srcset = ''; i.srcset = s; }, 500 * i._try); }, true);

/* the bar only repeats the name once the big one has gone */
let io; function watchName() { io?.disconnect(); const n = $('.name'), h = $('.bar .home'); h.classList.remove('hush'); if (!n) return; io = new IntersectionObserver(([x]) => h.classList.toggle('hush', x.isIntersecting)); io.observe(n); }

route(true);
window.__room = room;
})();
