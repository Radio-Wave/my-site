/* Shared tools and sound, and the walk through the gallery. The walk is drawn twice: once
   for the eye, and once very small, for the room, so that what it shows lights the plaster. */
(() => {
'use strict';
/* ---- lights on a grid, for the works that are made of LEDs ---- */
const GL = [[0,0,0,0,0],[0,0,95,0,0],[0,7,0,7,0],[20,127,20,127,20],[36,42,127,42,18],[35,19,8,100,98],[54,73,85,34,80],[0,5,3,0,0],[0,28,34,65,0],[0,65,34,28,0],[8,42,28,42,8],[8,8,62,8,8],[0,80,48,0,0],[8,8,8,8,8],[0,96,96,0,0],[32,16,8,4,2],[62,81,73,69,62],[0,66,127,64,0],[66,97,81,73,70],[33,65,69,75,49],[24,20,18,127,16],[39,69,69,69,57],[60,74,73,73,48],[1,113,9,5,3],[54,73,73,73,54],[6,73,73,41,30],[0,54,54,0,0],[0,86,54,0,0],[8,20,34,65,0],[20,20,20,20,20],[0,65,34,20,8],[2,1,81,9,6],[50,73,121,65,62],[126,17,17,17,126],[127,73,73,73,54],[62,65,65,65,34],[127,65,65,34,28],[127,73,73,73,65],[127,9,9,1,1],[62,65,65,81,50],[127,8,8,8,127],[0,65,127,65,0],[32,64,65,63,1],[127,8,20,34,65],[127,64,64,64,64],[127,2,4,2,127],[127,4,8,16,127],[62,65,65,65,62],[127,9,9,9,6],[62,65,81,33,94],[127,9,25,41,70],[70,73,73,73,49],[1,1,127,1,1],[63,64,64,64,63],[31,32,64,32,31],[127,32,24,32,127],[99,20,8,20,99],[3,4,120,4,3],[97,81,73,69,67]];
const SWAP = {'‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '.', '·': '-', '_': '-'};
const fold = s => [...s].map(c => SWAP[c] || c).join('').toUpperCase(), tw = s => s.length * 6 - 1;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[ri(0, a.length - 1)];
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), hash = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const mk = (w, h, o) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); c.x = c.getContext('2d', o); return c; };
function wrap(text, n) { const out = []; let l = ''; for (let w of fold(text).split(/\s+/).filter(Boolean)) { while (w.length > n) { if (l) { out.push(l); l = ''; } out.push(w.slice(0, n - 1) + '-'); w = w.slice(n - 1); } if (!l) l = w; else if (l.length + 1 + w.length <= n) l += ' ' + w; else { out.push(l); l = w; } } if (l) out.push(l); return out; }
const sentences = s => s.match(/[^.?!]+[.?!]+(?=\s|$)\s*|[^.?!]+$/g).map(t => t.trim()).filter(Boolean);
const pages = (list, cols, rows) => { const l = wrap(list.join(' '), Math.max(4, Math.floor((cols - 4) / 6))), n = Math.max(1, Math.floor((rows - 4) / 10)), o = []; for (let i = 0; i < l.length; i += n) o.push(l.slice(i, i + n)); return o; };

class Leds {
  constructor(cols, rows, pitch, dpr) {              // pitch is rounded to whole device pixels so the dots stay even
    this.cols = cols; this.rows = rows; this.pd = Math.max(2, Math.round(pitch * dpr)); this.p = this.pd / dpr; this.dpr = dpr; this.w = cols * this.p; this.h = rows * this.p;
    this.d = new Float32Array(cols * rows * 3); this.low = mk(cols, rows, {willReadFrequently: true}); this.im = this.low.x.createImageData(cols, rows); this.out = mk(cols * this.pd, rows * this.pd);
    const t = mk(this.pd, this.pd), r = this.pd * .39; t.x.fillStyle = '#fff'; t.x.beginPath(); t.x.arc(this.pd / 2, this.pd / 2, r, 0, 7); t.x.fill();
    this.mask = mk(this.out.width, this.out.height); this.mask.x.fillStyle = this.mask.x.createPattern(t, 'repeat'); this.mask.x.fillRect(0, 0, this.out.width, this.out.height);
  }
  clear() { this.d.fill(0); }
  put(x, y, r, g, b) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return; const i = (y * this.cols + x) * 3, d = this.d; if (r > d[i]) d[i] = r; if (g > d[i + 1]) d[i + 1] = g; if (b > d[i + 2]) d[i + 2] = b; }
  over(x, y, r, g, b) { if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return; const i = (y * this.cols + x) * 3, d = this.d; d[i] = r; d[i + 1] = g; d[i + 2] = b; }
  text(s, x, y, [r, g, b], v = 1) { for (const ch of s) { const g5 = GL[ch.charCodeAt(0) - 32] || GL[0]; for (let c = 0; c < 5; c++) for (let q = 0; q < 7; q++) if (g5[c] >> q & 1) this.put(x + c, y + q, r * v, g * v, b * v); x += 6; } }
  line(x0, y0, x1, y1, r, g, b) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) this.put(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), r, g, b); }
  flush() {
    const a = this.im.data, d = this.d; for (let i = 0, j = 0; j < d.length; i += 4, j += 3) { const m = Math.min(1, Math.max(d[j], d[j + 1], d[j + 2])); if (m < .012) { a[i + 3] = 0; continue; } const k = 255 / m; a[i] = d[j] * k; a[i + 1] = d[j + 1] * k; a[i + 2] = d[j + 2] * k; a[i + 3] = m * 255; }
    this.low.x.putImageData(this.im, 0, 0); const x = this.out.x; x.globalCompositeOperation = 'copy'; x.imageSmoothingEnabled = false; x.drawImage(this.low, 0, 0, this.out.width, this.out.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(this.mask, 0, 0);
  }
  /** Draw a cut of the grid as one panel centred on cx,cy. */
  panel(c, sx, sy, sw, sh, cx, cy, {ang = 0, skew = 0, bare = false, glow = .45} = {}) {
    const w = sw * this.p, h = sh * this.p, q = this.pd; c.save(); c.translate(cx, cy); if (ang) c.rotate(ang); if (skew) c.transform(1, skew, 0, 1, 0, 0);
    if (c.lite) { if (!bare) { c.fillStyle = '#000'; c.fillRect(-w / 2, -h / 2, w, h); } c.drawImage(this.low, sx, sy, sw, sh, -w / 2, -h / 2, w, h); }
    else {
      if (!bare) { const m = 3; c.fillStyle = '#08080a'; c.fillRect(-w / 2 - m, -h / 2 - m, w + 2 * m, h + 2 * m); c.fillStyle = '#1b1b1e'; c.fillRect(-w / 2 - m, -h / 2 - m, w + 2 * m, 1); c.fillRect(-w / 2 - m, -h / 2 - m, 1, h + 2 * m); c.globalAlpha = .045; c.drawImage(this.mask, sx * q, sy * q, sw * q, sh * q, -w / 2, -h / 2, w, h); c.globalAlpha = 1; }
      if (glow) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = glow; c.drawImage(this.low, sx, sy, sw, sh, -w / 2, -h / 2, w, h); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      c.drawImage(this.out, sx * q, sy * q, sw * q, sh * q, -w / 2, -h / 2, w, h);
    }
    c.restore();
  }
}
const cache = new Map();
const load = src => { let i = cache.get(src); if (!i) { i = new Image(); i.onerror = () => { i.onerror = null; setTimeout(() => i.src = src + '?again', 600); }; i.src = src; cache.set(src, i); } return i; };
const ready = i => i.complete && i.naturalWidth > 0;
const sample = (im, w, h) => { const m = mk(Math.min(480, w * 3), Math.min(480, h * 3)), c = mk(w, h, {willReadFrequently: true}), iw = im.naturalWidth, ih = im.naturalHeight, s = Math.max(m.width / iw, m.height / ih); m.x.drawImage(im, (m.width - iw * s) / 2, (m.height - ih * s) / 2, iw * s, ih * s); c.x.imageSmoothingQuality = 'high'; c.x.drawImage(m, 0, 0, w, h); return c.x.getImageData(0, 0, w, h).data; };
const spot = (r, g, b) => { const c = mk(128, 128), q = c.x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [k, a] of [[0, 1], [.25, .55], [.55, .16], [1, 0]]) q.addColorStop(k, `rgba(${r},${g},${b},${a})`); c.x.fillStyle = q; c.x.fillRect(0, 0, 128, 128); return c; };
const glow = (c, s, x, y, r, a) => { if (a < .01) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.drawImage(s, x - r, y - r, 2 * r, 2 * r); c.restore(); };
const BONE = [.93, .92, .85], sans = 'Sora, system-ui, sans-serif', type = '"Courier New", Courier, monospace';

const lerp = (a, b, k) => a + (b - a) * k;
/* ================= The Gallery Is Closed: a doorway to walk through ================= */
const MAP = ['###############', '######...######', '######...######', '#######.#######', '######...######', '#....#...######', '#........######', '#....#........#', '######...#....#', '######...######', '#....#...##...#', '#.............#', '#....#...##...#', '######...######', '#######.#######', '######...######', '######...######', '###############'], WALK = [[7.5, 12], [7.5, 9], [7.5, 6.5], [3, 6.5], [2, 6.5], [7.5, 6.6], [7.5, 7.5], [12.5, 7.6], [7.5, 7.5], [7.5, 4.6], [7.5, 1.8], [7.5, 4.6], [7.5, 11.5], [12.5, 11.5], [7.5, 11.5], [2.2, 11.5], [7.5, 11.5], [7.5, 15.5]], solid = (x, y) => MAP[y | 0]?.[x | 0] !== '.';
const Closed = {gain: 9, warm: .1, hint: 'Hold the left or right side to turn, the middle to walk in.',
  init(e) { const {W, H} = e, w = this.w = Math.min(W - 4, H * 1.25), h = this.h = H - 4; this.X = (W - w) / 2; const k = 1 / (W < 520 ? 1.7 : 2.6); this.im = mk(Math.round(w * k), Math.round(h * k)); this.id = this.im.x.createImageData(this.im.width, this.im.height); this.x = 7.5; this.y = 12.6; this.a = -1.571; this.wp = 1; this.pic = e.w.images.map(i => load(e.img(i))); this.tx = []; this.idle = 9; this.zb = []; },
  step(e, dt) { this.pic.forEach((p, i) => { if (!this.tx[i] && ready(p)) this.tx[i] = sample(p, 128, 80); }); const p = e.down && e.touches[0]; this.idle += dt; if (p) { this.idle = 0; const u = clamp((p.x - this.X) / this.w) - .5; this.a += Math.sign(u) * Math.max(0, Math.abs(u) - .1) * 4 * dt; if (Math.abs(u) < .3) { const f = 1.7 * dt * (1 - Math.abs(u) * 2); this.mv(Math.cos(this.a) * f, Math.sin(this.a) * f); } }
    else if (this.idle > 2.5 && !e.still) { const g = WALK[this.wp], dx = g[0] - this.x, dy = g[1] - this.y; if (Math.hypot(dx, dy) < .3) this.wp = (this.wp + 1) % WALK.length; else { let q = Math.atan2(dy, dx) - this.a; q = Math.atan2(Math.sin(q), Math.cos(q)); this.a += clamp(q, -1, 1) * dt * 1.3; const f = Math.max(0, Math.cos(q)) ** 3 * dt * .8, bx = this.x, by = this.y; this.mv(Math.cos(this.a) * f, Math.sin(this.a) * f); this.stuck = f > .004 && Math.hypot(this.x - bx, this.y - by) < f * .2 ? (this.stuck || 0) + dt : 0; if (this.stuck > 1) { this.stuck = 0; let b = 9e9; WALK.forEach((v, i) => { const z = Math.hypot(v[0] - this.x, v[1] - this.y); if (z < b && this.sees(v)) { b = z; this.wp = i; } }); } } } },
  sees([x, y]) { for (let i = 0; i <= 24; i++) if (solid(this.x + (x - this.x) * i / 24, this.y + (y - this.y) * i / 24)) return false; return true; },
  mv(dx, dy) { const r = .26; if (!solid(this.x + dx + Math.sign(dx) * r, this.y)) this.x += dx; if (!solid(this.x, this.y + dy + Math.sign(dy) * r)) this.y += dy; },
  arch(c) { const {X, w, h} = this, r = Math.min(w / 2, h * .42); c.beginPath(); c.moveTo(X, 2 + h); c.lineTo(X, 2 + r); c.ellipse(X + w / 2, 2 + r, w / 2, r, 0, Math.PI, 0); c.lineTo(X + w, 2 + h); c.closePath(); },
  draw(c, e) { if (!c.lite) { const I = this.id, d = I.data, C = I.width, R = I.height, fov = Math.min(.9, C / R * .62), sc = C / (2 * fov), hz = R * .5; for (let q = 0; q < C; q++) { const cam = (2 * q / C - 1) * fov, dx = Math.cos(this.a) - Math.sin(this.a) * cam, dy = Math.sin(this.a) + Math.cos(this.a) * cam; let mx = this.x | 0, my = this.y | 0, side = 0; const ax = Math.abs(1 / dx), ay = Math.abs(1 / dy), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1; let lx = (dx < 0 ? this.x - mx : mx + 1 - this.x) * ax, ly = (dy < 0 ? this.y - my : my + 1 - this.y) * ay; for (let k = 0; k < 40; k++) { if (lx < ly) { lx += ax; mx += sx; side = 0; } else { ly += ay; my += sy; side = 1; } if (solid(mx, my)) break; }
          const D = Math.max(.05, side ? ly - ay : lx - ax), hh = sc / D, top = hz - hh * .62, bot = hz + hh * .42; let u = side ? this.x + D * dx : this.y + D * dy; u -= Math.floor(u); const sh = clamp(1.7 / (D + .7)) * (side ? .72 : 1), T = this.tx[(mx * 7 + my * 5 + side) % (this.tx.length || 1)], hung = (mx + my) % 3 !== 0;
          for (let y = 0; y < R; y++) { const j = (y * C + q) * 4; let r, g, b; if (y >= top && y < bot) { const v = (y - top) / (bot - top); if (hung && T && u > .08 && u < .92 && v > .2 && v < .7) { const z = (((v - .2) / .5 * 79 | 0) * 128 + ((u - .08) / .84 * 127 | 0)) * 4, k = Math.min(1.15, sh * 1.7); r = T[z] * k; g = T[z + 1] * k; b = T[z + 2] * k; } else { const k = sh * sh * (52 + 30 * (1 - v)) * (hung && u > .05 && u < .95 && v > .16 && v < .74 ? .25 : 1); r = k * .94; g = k; b = k * 1.06; } } else if (y >= bot) { const f = sc * .42 / (y - hz + .01), fx = this.x + dx * f, fy = this.y + dy * f, k = clamp(.9 / (f + .8)) * (((fx * 2 | 0) + (fy * 2 | 0)) % 2 ? 62 : 26); r = k * .95; g = k; b = k * 1.05; } else { const f = sc * .62 / (hz - y + .01), fx = this.x + dx * f, fy = this.y + dy * f, sky = fx > 7.1 && fx < 7.9 && (fy % 1 + 1) % 1 > .18, k = clamp(1 / (f + .7)); r = g = b = sky && !solid(fx, fy) ? 250 * Math.min(1, k * 2.4) : 14 * k; } d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = 255; } } this.im.x.putImageData(I, 0, 0); }
    c.save(); this.arch(c); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(this.im, this.X, 2, this.w, this.h); c.restore(); if (!c.lite) { c.strokeStyle = 'rgba(190,196,200,.28)'; c.lineWidth = 1.5; this.arch(c); c.stroke(); } }};

const PIECES = {'the-gallery-is-closed': Closed};

/* ---- sound: a small synth, silent until asked for ---- */
let ac, out, noise, sound = false, lastPlay = 0;
const tone = (f, d, a, ty = 'sine', to) => { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); };
const hiss = (d, a, f0, f1) => { const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + d); };
const S = {blip: () => tone(rnd(600, 3600), .03, .05, 'square'), chime: () => { const f = pick([220, 261.63, 293.66, 329.63, 392, 440, 523.25]); tone(f, 1.6, .12); tone(f * 2.01, .9, .04); }, thunder: () => hiss(2.6, .9, 500, 40), ring: () => { for (let i = 0; i < 9; i++) tone(1100, .07, .0001); for (let i = 0; i < 8; i++) setTimeout(() => { if (sound) { tone(1100, .07, .07); tone(1390, .07, .06); } }, i * 48); }, click: () => hiss(.05, .4, 5000, 900), modem: () => tone(pick([1070, 1270]), .05, .03), voice: () => tone(rnd(130, 190), .11, .08, 'sawtooth', 110)};
function setSound(on) { sound = on; if (on && !ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac) { on && ac.resume(); out.gain.linearRampToValueAtTime(on ? .8 : 0, ac.currentTime + .08); } }
const play = n => { if (!sound || !ac || ac.state !== 'running') return; const t = performance.now(); if (t - lastPlay < 35 && n !== 'thunder') return; lastPlay = t; S[n](); };

/* ---- running one ---- */
let cur = null;
class Touch {
  constructor(el, w, data, room, still) {
    this.el = el; this.room = room; this.still = still; this.P = Object.create(PIECES[w.slug]); this.cv = el.querySelector('canvas'); this.pt = new Map();
    const all = w.text.map(t => t.text).join(' '), captions = []; const seen = new Set(); for (const k of data.works) for (const i of k.images) if (!/nestpoem/.test(i.w480)) for (const t of [i.caption, i.alt]) if (t && t.split(' ').length > 2 && !seen.has(t)) { seen.add(t); captions.push({t, i: 'site/' + i.w480}); }
    this.e = {w, all, captions, el, skull: this.P.own ? el.querySelector('.stand') : null, img: i => 'site/' + i.w480, para: re => w.text.filter(t => t.tag !== 'divider' && re.test(t.text)).flatMap(t => sentences(t.text)), touches: [], taps: [], t: 0, W: 0, H: 0, burst: 0, still, play, down: false};
    this.cx = this.cv.getContext('2d'); this.e.c = this.cx; this.feed = mk(8, 8, {willReadFrequently: true}); this.feed.x.lite = true; el._feed = {cv: this.feed, gain: this.P.gain, v: 0};
    const at = e => { const r = this.cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; }, T = this.pt;
    el.addEventListener('pointerdown', e => { if (e.button) return; const q = at(e); T.delete('k'); T.set(e.pointerId, q); this.e.taps.push(q); this.e.down = true; this.poke(); });
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || T.has(e.pointerId)) { T.set(e.pointerId, at(e)); this.poke(); } });
    const end = e => { if (e.type !== 'pointerup' || e.pointerType !== 'mouse') T.delete(e.pointerId); this.e.down = false; }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, end); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('keydown', e => { const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key]; if (!d && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); const q = this.key ||= {x: this.e.W / 2, y: this.e.H / 2}, s = Math.max(14, this.e.W / 26); if (d) { q.x = clamp(q.x + d[0] * s, 4, this.e.W - 4); q.y = clamp(q.y + d[1] * s, 4, this.e.H - 4); } else if (!e.repeat) this.e.taps.push({...q}); T.set('k', {...q}); this.e.down = true; clearTimeout(this.kt); this.kt = setTimeout(() => { T.delete('k'); this.e.down = false; }, 2600); this.poke(); });
    el.addEventListener('blur', () => { T.delete('k'); this.e.down = false; });
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(el); document.fonts?.ready.then(() => cur === this && this.fit(true)); this.fit();
  }
  fit(force) {
    const W = this.el.clientWidth, H = this.el.clientHeight; if (!W || !H || !force && W === this.e.W && H === this.e.H) return; const e = this.e; e.W = W; e.H = H; e.dpr = this.dpr = Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.5); this.cv.width = Math.round(W * this.dpr); this.cv.height = Math.round(H * this.dpr);
    const k = Math.min(1, 112 / Math.max(W, H)); this.k = k; this.feed.width = Math.round(W * k); this.feed.height = Math.round(H * k); this.key = null; this.P.init(e); for (let i = 0, n = Math.round((this.P.warm || 0) * 30); i < n; i++) { e.t += 1 / 30; this.P.step(e, 1 / 30); } this.paint(); this.poke();
    if (this.still) for (const ms of [500, 1500]) setTimeout(() => cur === this && this.quiet(8), ms);         // a picture may arrive after the first drawing
  }
  quiet(n) { const e = this.e; e.touches = [...this.pt.values()]; for (let i = 0; i < n; i++) { e.t += 1 / 30; this.P.step(e, 1 / 30); e.taps.length = 0; } this.paint(); }
  paint() {
    const e = this.e, c = this.cx, d = this.dpr; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, e.W, e.H); this.P.draw(c, e);
    if (this.pt.has('k')) { const q = this.pt.get('k'); c.strokeStyle = '#e9e7db'; c.lineWidth = 2; c.beginPath(); c.arc(q.x, q.y, 13, 0, 7); c.stroke(); }
    const f = this.feed.x; f.setTransform(this.k, 0, 0, this.k, 0, 0); f.clearRect(0, 0, e.W, e.H); this.P.draw(f, e); this.el._feed.v++; if (this.room.ok) { this.room.burst = e.burst; this.room.wake(); }
  }
  poke() { if (this.still) { cancelAnimationFrame(this.sr); this.sr = requestAnimationFrame(() => this.quiet(this.pt.size || this.e.taps.length ? 14 : 4)); return; } if (!this.raf) this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame(t) {
    this.raf = 0; if (cur !== this || !this.el.isConnected) return; const b = this.el.getBoundingClientRect(), on = b.bottom > -40 && b.top < innerHeight + 40 && !document.hidden && !document.querySelector('dialog[open]');
    if (!on) { this.last = 0; this.room.burst = 0; this.room.paced = false; return; }                          // nothing runs off screen; scrolling or closing a photograph wakes it
    this.raf = requestAnimationFrame(t => this.frame(t)); const gap = t - (this.last || t - 34); if (gap < (this.pace || 15)) return; this.last = t; this.avg = (this.avg || 17) * .95 + Math.min(100, gap) * .05; if (innerWidth < 700 || this.avg > 26) this.pace = 30; this.room.paced = !!this.pace; const dt = Math.min(.05, gap / 1000), e = this.e; e.touches = [...this.pt.values()]; e.t += dt; this.P.step(e, dt); e.taps.length = 0; this.paint();
  }
  stop() { this.ro.disconnect(); cancelAnimationFrame(this.raf); cancelAnimationFrame(this.sr); this.room.burst = 0; this.room.paced = false; if (cur === this) cur = null; }
}
addEventListener('scroll', () => cur && !cur.still && cur.poke(), {passive: true}); document.addEventListener('visibilitychange', () => cur && !cur.still && cur.poke());
window.TouchKit = {GL, fold, mk, rnd, ri, pick, clamp, smooth, hash, load, ready, sentences, wrap, play};
window.Touch = {has: s => s in PIECES, hint: s => PIECES[s].hint, own: s => !!PIECES[s].own, start(el, w, data, room, still) { cur?.stop(); cur = null; if (el && w && PIECES[w.slug]) { cur = new Touch(el, w, data, room, still); window.__touch = cur; } }, poke: () => cur?.poke(), get sound() { return sound; }, setSound};
})();
