import { tidy, letters, tryFold, hidden, reads, solve, pattern, packStrip, unpackStrip, dayNumber } from './fold.js';
import { daily } from './strips.js';
import { base, linkTo, readLink, postUrl, copyText } from './share.js';

const $ = (id) => document.getElementById(id);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('crease.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('crease.' + k, JSON.stringify(v)); } catch {} } };
const day = dayNumber(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode = 'daily', set, at = 0, S, strip, folds = [], done = false, seen = Date.now();
const clock = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/* ---- paper sound: a short breath of filtered noise ---- */
let ac; function rustle(up) { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const n = ac.sampleRate * .13, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n) ** 2 * (Math.random() > .4 ? 1 : .2); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = up ? 1.35 : 1; f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = .22; s.connect(f).connect(g).connect(ac.destination); s.start(); } catch {} }

/* ---- the paper: each square keeps its own angle, eased towards where it should be ---- */
let sq = [], tabs = [], angle = [], want = [], W = 40, raf = 0, sel = null;
function build(text) {
  strip.text = text; $('strip').innerHTML = [...text].map((c, i) => `<div class="sq" data-i="${i}">${c === ' ' ? '' : c.replace('&', '&amp;')}</div>`).join('');
  sq = [...$('strip').children]; angle = sq.map(() => 0); want = sq.map(() => 0); tabs = []; size(); refold();
}
function size() {
  const n = Math.max(8, sq.length); W = Math.min(66, (innerWidth - 32) / n); const st = document.documentElement.style;
  st.setProperty('--w', W + 'px'); st.setProperty('--h', Math.max(54, Math.min(104, W * 1.75)) + 'px'); st.setProperty('--f', Math.min(52, W * 1.02) + 'px'); place();
}
function refold() {
  want = sq.map(() => 0); const n = sq.length;
  for (const [a, b] of folds) for (let i = a; i < b; i++) want[i] = a === 0 ? -1 : b === n ? 1 : i < (a + b) / 2 ? 1 : -1;
  tabs.forEach(t => t.remove());
  tabs = done ? [] : folds.map(([a, b]) => { const t = document.createElement('button'); t.className = 'tab'; t.textContent = b - a; t.setAttribute('aria-label', `Unfold ${b - a} squares`); t.onpointerdown = (e) => e.stopPropagation(); t.onclick = () => { folds = folds.filter(f => f[0] !== a); rustle(true); changed(); }; $('strip').append(t); return t; });
  if (!raf) raf = requestAnimationFrame(ease);
}
let then = 0;
function ease(now) {
  const dt = Math.min(.04, (now - then) / 1000 || .016); then = now; let moving = false; const k = calm ? 1 : 1 - Math.exp(-dt * 11);
  for (let i = 0; i < sq.length; i++) { const d = want[i] - angle[i]; if (Math.abs(d) > .002) { angle[i] += d * k; moving = true; } else angle[i] = want[i]; }
  place(); raf = moving ? requestAnimationFrame(ease) : 0;
}
function place() { // walk along the paper, turning at each crease
  if (!sq.length) return; const A = 1.545, pos = []; let x = 0, z = 0, lead = 0;
  while (lead < sq.length && want[lead] === -1 && (lead === 0 || folds[0]?.[0] === 0 && lead < folds[0][1])) lead++;
  if (folds[0]?.[0] !== 0) lead = 0;
  for (let i = 0; i < lead; i++) z -= W * Math.sin(-angle[i] * A); // a tucked start hangs back from the first visible square
  for (let i = 0; i < sq.length; i++) { const t = angle[i] * A; pos.push([x, z, t]); x += W * Math.cos(t); z -= W * Math.sin(t); if (z > 0 && want[i] === 0) z = 0; }
  const off = (innerWidth - x) / 2;
  sq.forEach((el, i) => { const [px, pz, t] = pos[i]; el.style.transform = `translate3d(${(px + off).toFixed(2)}px,0,${pz.toFixed(2)}px) rotateY(${t.toFixed(4)}rad)`; el.style.setProperty('--s', (Math.abs(Math.sin(t)) * .55).toFixed(3)); el.style.visibility = Math.abs(angle[i]) > .985 && want[i] ? 'hidden' : ''; });
  tabs.forEach((t, k) => { const [a, b] = folds[k], m = pos[a === 0 ? Math.min(b, sq.length - 1) : a][0] + off; t.style.transform = `translate(${Math.max(0, Math.min(innerWidth - 44, m - 22))}px,0)`; });
  layout = pos.map(p => p[0] + off);
}
let layout = [];
addEventListener('resize', size);

/* ---- dragging across squares ---- */
function under(cx) { const h = hidden(strip.text, folds); let best = 0, d = 1e9; for (let i = 0; i < sq.length; i++) if (!h[i]) { const c = Math.abs(layout[i] + W / 2 - cx); if (c < d) { d = c; best = i; } } return best; }
function paint() { const [a, b] = sel ? [Math.min(...sel), Math.max(...sel)] : [1, 0]; sq.forEach((el, i) => el.classList.toggle('on', i >= a && i <= b)); if (sel) { const r = tryFold(strip.text, folds, a, b); say(r.error || `Let go to fold away ${b - a + 1}`); } }
$('stage').addEventListener('pointerdown', (e) => { if (done || !sq.length || e.target.closest('.tab')) return; try { $('stage').setPointerCapture(e.pointerId); } catch {} const i = under(e.clientX); sel = [i, i]; paint(); });
$('stage').addEventListener('pointermove', (e) => { if (!sel) return; const i = under(e.clientX); if (i !== sel[1]) { sel[1] = i; paint(); } });
$('stage').addEventListener('pointerup', () => { if (!sel) return; const [a, b] = sel; sel = null; paint(); const r = tryFold(strip.text, folds, a, b); if (r.error) { say(r.error); return; } folds = r.folds; rustle(); changed(); });
$('stage').addEventListener('pointercancel', () => { sel = null; paint(); say(''); });
const say = (t) => { $('msg').textContent = t; };

function changed() {
  say(''); refold();
  if (mode === 'make') return making();
  if (letters(reads(strip.text, folds)) === letters(strip.answer)) win();
}

/* ---- playing ---- */
function load(s) {
  strip = { ...s }; folds = []; done = false; $('clue').textContent = s.clue || 'Fold it until it says what they mean.'; $('count').textContent = pattern(s.answer);
  $('tools').hidden = false; $('won').hidden = $('result').hidden = $('maker').hidden = true; build(s.text); say(at === 0 ? 'Drag across letters to fold them away.' : '');
}
function win() {
  done = true; navigator.vibrate?.(30); refold(); $('tools').hidden = true; $('clue').textContent = strip.answer; $('count').textContent = strip.clue; say('');
  if (mode === 'guest') { $('result').hidden = false; $('headline').textContent = 'That’s what they meant.'; $('post').href = postUrl(`I unfolded it. Or folded it. 📄 Found what this one really says:`, location.protocol === 'https:' ? base() + location.hash : base()); $('post').textContent = 'Tell them on X'; $('copy').hidden = true; $('wait').textContent = ''; return; }
  S.solved[at] = true; keep(); if (S.solved.every(Boolean)) finish(); else { $('won').hidden = false; $('next').focus({ preventScroll: true }); }
}
const keep = () => { if (mode === 'daily') store.set('day', { day, S }); };
function score() { return `Crease no. ${day} in ${clock(S.ms)}, ${S.peeks ? S.peeks + (S.peeks === 1 ? ' peek' : ' peeks') : 'no peeking'} 📄\n\nYour turn. Fold “${set[1].text}” until it says something else. Clue: ${set[1].clue.replace(/\.$/, '')}.`; }
function finish() {
  $('won').hidden = true; $('result').hidden = false; $('copy').hidden = false; $('headline').textContent = `Three strips in ${clock(S.ms)}${S.peeks ? '' : ', no peeking'}.`; $('post').textContent = 'Post on X'; $('post').href = postUrl(score(), base()); $('day').textContent = `No. ${day}`;
}
$('next').onclick = () => { at = S.solved.findIndex(x => !x); load(set[at]); head(); };
$('flat').onclick = () => { if (folds.length) { folds = []; rustle(true); changed(); } };
$('peek').onclick = () => { // one correct fold, starting afresh if the paper is folded wrongly
  const good = solve(strip.text, strip.answer), has = (f) => folds.some(g => g[0] === f[0] && g[1] === f[1]); folds = folds.filter(f => good.some(g => g[0] === f[0] && g[1] === f[1]));
  const f = good.find(g => !has(g)); if (S) { S.peeks++; keep(); } if (f) folds = [...folds, f].sort((a, b) => a[0] - b[0]); rustle(); changed();
};
$('copy').onclick = () => copyText(score() + ' ' + base(), $('copy'));
function head() { $('day').textContent = mode === 'daily' ? `No. ${day}, strip ${at + 1} of 3 · ${clock(S.ms)}` : mode === 'guest' ? 'A message for you' : ''; }
setInterval(() => {
  const now = Date.now(); if (mode === 'daily' && !document.hidden && !S.solved.every(Boolean) && !done) { S.ms += Math.min(1500, now - seen); head(); keep(); } seen = now;
  if (mode === 'daily' && !$('result').hidden) { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; $('wait').textContent = `New strips in ${Math.floor(m / 36e5)} h ${Math.floor(m / 6e4) % 60} min`; if (dayNumber() !== day) location.reload(); }
}, 1000);

function startDaily() {
  mode = 'daily'; set = daily(day); const old = store.get('day'); S = old?.day === day && old.S?.solved?.length === 3 ? old.S : { solved: [false, false, false], ms: 0, peeks: 0 };
  $('mode').textContent = 'Hide a message in your own strip'; at = S.solved.findIndex(x => !x);
  if (at < 0) { at = 2; load(set[2]); folds = solve(strip.text, strip.answer); win(); } else load(set[at]); head();
}

/* ---- making your own ---- */
function startMaking() {
  mode = 'make'; done = false; folds = []; strip = { text: '' }; $('mode').textContent = 'Back to today’s strips'; $('tools').hidden = $('won').hidden = $('result').hidden = true; $('maker').hidden = false; $('count').textContent = ''; head();
  const d = store.get('draft', {}); $('text').value = d.text || ''; $('hint').value = d.clue || ''; retext(); $('text').focus({ preventScroll: true });
}
function retext() { folds = []; const t = tidy($('text').value); if ($('text').value !== t) { const c = $('text').selectionStart; $('text').value = t; $('text').setSelectionRange(c, c); } build(t.trimEnd() || $('text').placeholder); making(); }
function making() {
  const typed = !!tidy($('text').value).trim(), r = reads(strip.text, folds), ok = typed && folds.length > 0 && letters(r).length > 0 && strip.text.length >= 3;
  $('clue').textContent = folds.length ? `It says: ${r}` : 'Say one thing. Mean another.'; $('send').setAttribute('aria-disabled', !ok); $('copylink').disabled = !ok; $('copylink').style.opacity = ok ? 1 : .5;
  store.set('draft', { text: $('text').value, clue: $('hint').value }); if (!ok) { $('send').removeAttribute('href'); return; }
  $('send').href = postUrl(myPost(), myLink());
}
const myLink = () => linkTo({ s: packStrip({ text: strip.text, folds, clue: $('hint').value.trim() }) });
const myPost = () => `${strip.text}\n\nThat’s not what I mean. Fold it ${pattern(reads(strip.text, folds))} 📄`;
$('text').oninput = retext; $('hint').oninput = making; $('maker').onsubmit = (e) => e.preventDefault(); $('copylink').onclick = () => copyText(myLink(), $('copylink'));
$('mode').onclick = () => { history.replaceState(null, '', location.pathname + location.search); mode === 'make' ? startDaily() : startMaking(); };

function open() { const g = unpackStrip(readLink().s); if (g) { mode = 'guest'; S = null; at = 0; load(g); head(); $('mode').textContent = 'Send one back'; } else startDaily(); }
addEventListener('hashchange', open); open(); document.fonts?.ready.then(size);
window.__game = { get S() { return S; }, get strip() { return strip; }, get folds() { return folds; }, get layout() { return layout; }, get W() { return W; }, score, myLink, myPost, solve };
