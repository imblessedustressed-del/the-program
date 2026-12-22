// Game-plan balance check (Dec 22, 2026 audit): each plan vs Balanced, equal teams,
// rotating through ALL 26 offensive / 8 defensive schemes so scheme fit is averaged in.
const S = require('./sim');
const offs = Object.keys(S.OFF), defs = Object.keys(S.DEF);
const r = v => ({ qb: v, qbRun: v, rb: v, wr: v, ol: v, dl: v, lb: v, db: v, k: v });
const T = (off, def, oplan, dplan, tempo) => ({ name: 'x', abbr: 'x', off, def, r: r(74), oplan, dplan, tempo: tempo || 'Traditional huddle' });
function test(kind, names, n = 2600) {
  console.log(kind + ' plan vs Balanced (equal teams, all schemes):');
  for (const name of names) {
    S.setSeed(12345); let w = 0, pf = 0, pa = 0, pl = 0;
    for (let i = 0; i < n; i++) {
      const off = offs[i % offs.length], def = defs[i % defs.length];
      const A = T(off, def, kind === 'off' ? name : 'Balanced', kind === 'def' ? name : 'Balanced', kind === 'tempo' ? name : undefined);
      const B = T(off, def, 'Balanced', 'Balanced');
      const g = i % 2 ? S.playGame(B, A, { neutral: 1 }) : S.playGame(A, B, { neutral: 1 }), ai = i % 2 ? 1 : 0;
      w += g.score[ai] > g.score[1 - ai] ? 1 : g.score[ai] === g.score[1 - ai] ? .5 : 0;
      pf += g.score[ai]; pa += g.score[1 - ai]; pl += g.st[ai].plays;
    }
    console.log(' ', name.padEnd(24), 'win', (100 * w / n).toFixed(1) + '%', 'for', (pf / n).toFixed(1), 'against', (pa / n).toFixed(1), 'plays', (pl / n).toFixed(1));
  }
}
test('off', Object.keys(S.OPLANS));
test('def', Object.keys(S.DPLANS));
test('tempo', ['Blistering (no huddle)', 'Fast', 'Traditional huddle', 'Slow (eat the clock)']);
