import test from 'node:test';
import assert from 'node:assert/strict';
import { SETS, daily, DAYS } from '../js/strips.js';
import { solve, reads, letters, tryFold, packStrip, unpackStrip, pattern, tidy, MAX } from '../js/fold.js';

test('every strip folds into its answer', () => {
  const bad = []; for (const s of SETS.flat()) { const f = solve(s[0], s[1]); if (!f || letters(reads(s[0], f)) !== letters(s[1])) bad.push(s[0] + ' -> ' + s[1]); }
  assert.deepEqual(bad, []);
});
test('the three levels ask for more and more folds', () => {
  const avg = SETS.map(S => S.reduce((t, s) => t + solve(s[0], s[1]).length, 0) / S.length); assert.ok(avg[0] <= avg[1] && avg[1] < avg[2], avg.join());
});
test('levels are the same length, texts fit, nothing repeats', () => { for (const S of SETS) assert.equal(S.length, DAYS); const t = SETS.flat().map(s => s[0]); assert.equal(new Set(t).size, t.length); for (const s of t) { assert.ok(s.length <= MAX, s); assert.equal(tidy(s), s); } });
test('pairs in the middle, anything at the ends', () => {
  const T = 'ABCDEFGH';
  assert.ok(tryFold(T, [], 2, 4).error); assert.deepEqual(tryFold(T, [], 2, 3).folds, [[2, 4]]); assert.deepEqual(tryFold(T, [], 0, 2).folds, [[0, 3]]); assert.deepEqual(tryFold(T, [], 7, 7).folds, [[7, 8]]); assert.ok(tryFold(T, [], 0, 7).error);
});
test('dragging across a pleat takes it in', () => { const { folds } = tryFold('ABCDEFGHIJ', [[3, 5]], 2, 5); assert.deepEqual(folds, [[2, 6]]); });
test('a strip you make survives the link, and nonsense does not', () => {
  const s = { text: 'I NEVER LIKED HIM', folds: solve('I NEVER LIKED HIM', 'I LIKED HIM'), clue: 'Ask Giulia’s friends' };
  assert.deepEqual(unpackStrip(packStrip(s)), { text: s.text, answer: 'I LIKED HIM', clue: s.clue });
  assert.ok(!/LIKED/.test(atob(packStrip(s).replace(/-/g, '+').replace(/_/g, '/'))), 'answer readable at a glance');
  for (const x of ['', null, 'abcdefgh', packStrip({ text: 'ABCDEF', folds: [[1, 2]], clue: '' }), packStrip({ text: 'ABCDEF', folds: [], clue: '' }), packStrip({ text: 'ABCDEF', folds: [[-4, 90]], clue: '' })]) assert.equal(unpackStrip(x), null);
});
test('clue lengths', () => assert.equal(pattern('IT GETS BEER'), '(2, 4, 4)'));
test('days cycle through every strip', () => { assert.equal(daily(1)[1].text, 'UNPOPULAR OPINION'); assert.deepEqual(daily(1), daily(1 + DAYS)); });
