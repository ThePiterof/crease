// A strip of paper with one letter per square. A pleat in the middle goes back
// and comes forward again, so it always swallows an even number of squares.
// The two loose ends can be tucked behind at any length.
export const START = Date.UTC(2026, 11, 23);
export const MAX = 26;
export const tidy = (s) => String(s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/[^A-Z0-9 '?!.,&-]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, MAX);
export const letters = (s) => s.replace(/[^A-Z0-9]/g, '');

// folds: sorted, separate [from, to) runs
export function tryFold(text, folds, a, b) {
  if (a > b) [a, b] = [b, a]; b += 1;
  for (let again = true; again;) { again = false; for (const [x, y] of folds) if (x < b && y > a && (x < a || y > b)) { a = Math.min(a, x); b = Math.max(b, y); again = true; } }
  const n = text.length, len = b - a;
  if (a === 0 && b === n) return { error: 'Leave something to read.' };
  if (a > 0 && b < n && len % 2) return { error: `That’s ${len} ${len === 1 ? 'square' : 'squares'}. Pleats in the middle hide squares in pairs.` };
  return { folds: [...folds.filter(([x, y]) => y <= a || x >= b), [a, b]].sort((p, q) => p[0] - q[0]) };
}
export const hidden = (text, folds) => { const h = Array(text.length).fill(false); for (const [a, b] of folds) for (let i = a; i < b; i++) h[i] = true; return h; };
export const reads = (text, folds) => { const h = hidden(text, folds); return [...text].filter((_, i) => !h[i]).join('').replace(/\s+/g, ' ').trim(); };
export const pattern = (answer) => '(' + answer.split(' ').map(w => letters(w).length).filter(Boolean).join(', ') + ')';

// Fewest folds that leave the wanted letters showing; prefers natural spacing.
export function solve(text, want) {
  const n = text.length, W = letters(want), memo = new Map();
  const go = (i, k) => { // i: next square, k: letters matched; returns [cost, folds]
    if (i === n) return k === W.length ? [0, []] : null;
    const key = i * 100 + k; if (memo.has(key)) return memo.get(key);
    let best = null; const take = (r, c, f) => { if (r && (!best || r[0] + c < best[0])) best = [r[0] + c, f ? [f, ...r[1]] : r[1]]; };
    const ch = text[i], plain = !letters(ch);
    if (plain) take(go(i + 1, k), .01); else if (ch === W[k]) take(go(i + 1, k + 1), 0);
    for (let j = i + 1; j <= n; j++) { if (i === 0 && j === n) continue; if (i > 0 && j < n && (j - i) % 2) continue; take(go(j, k), 1, [i, j]); }
    memo.set(key, best); return best;
  };
  const r = go(0, 0); if (!r) return null;
  const out = []; for (const f of r[1]) { const l = out.at(-1); if (l && l[1] === f[0]) l[1] = f[1]; else out.push([...f]); }
  return out;
}

/* ---- strips people make: text, the folds, a clue ---- */
const b64 = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function packStrip({ text, folds, clue }) { return b64(encodeURIComponent(JSON.stringify([text, folds.flat(), String(clue || '').slice(0, 60)])).split('').reverse().join('')); }
export function unpackStrip(s) {
  if (!/^[\w-]{8,1200}$/.test(s || '')) return null;
  try {
    const [t, f, c] = JSON.parse(decodeURIComponent(atob(s.replace(/-/g, '+').replace(/_/g, '/')).split('').reverse().join('')));
    const text = tidy(t).trimEnd(); if (text !== t || text.length < 3 || !Array.isArray(f) || f.length % 2 || f.length > 26) return null;
    let folds = []; for (let i = 0; i < f.length; i += 2) { if (!Number.isInteger(f[i]) || !Number.isInteger(f[i + 1]) || f[i] < 0 || f[i + 1] > text.length || f[i] >= f[i + 1]) return null; const r = tryFold(text, folds, f[i], f[i + 1] - 1); if (r.error) return null; folds = r.folds; }
    const answer = reads(text, folds); if (!folds.length || !letters(answer)) return null;
    return { text, answer, clue: String(c || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 60) };
  } catch { return null; }
}
export const dayNumber = (d = new Date()) => Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - START) / 864e5) + 1);
