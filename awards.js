// End-of-year awards: Heisman (finalists and a vote), position awards, coach of the year, All-America teams.
// Judged on the regular season (like the real vote, before the playoff), team success counts.
'use strict';
const AD = require('./ad');
let x = 777; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
// Calibrated like the real vote (owner bug Dec 23, 2026: both watch lists were all
// defenders two weeks running): quarterbacks lead, a monster running back or receiver can
// crash it, and only a truly outstanding defensive season (double-digit sacks, or a
// ball-hawking secondary) cracks the list, low. Old DEF weights (sack 18, INT 28) made
// a 4-sack/1-INT fortnight outscore any QB alive; now ~0.6x with monster-season bonuses
// past 8 sacks / 4 INTs so a Suh/Woodson year can still surface. Tuned on 4 simulated
// seasons: round-12 top-10s went from ~4 defenders each to ~0-1, QBs/RBs/WRs dominate.
const val = {
  QB: s => (s.py || 0) / 20 + (s.ptd || 0) * 4 + (s.ry || 0) / 10 + (s.rtd || 0) * 6 - (s.int || 0) * 4,
  RB: s => (s.ry || 0) / 9 + (s.rtd || 0) * 5 + (s.recy || 0) / 12 + (s.rectd || 0) * 5,
  WR: s => (s.recy || 0) / 6 + (s.rectd || 0) * 6 + (s.rec || 0) * .3,
  TE: s => (s.recy || 0) / 7 + (s.rectd || 0) * 7 + (s.rec || 0) * .3,
  // sustained-season factor: voters don't crown a defender off a two-game hot streak
  DEF: s => ((s.sk || 0) * 11 + (s.defint || 0) * 16 + (s.tfl || 0) * 3.2 + (s.tk || 0) * .5 + (s.pbu || 0) * 2
    + Math.max(0, (s.sk || 0) - 8) * 14 + Math.max(0, (s.defint || 0) - 4) * 20)   // monster-season bonus
    * (.65 + .35 * Math.min(1, (s.gp || 0) / 8)),
};
const DEFP = new Set(['DE', 'DT', 'LB', 'CB', 'S']);
function score(p, t) {
  const s = p.ss || {}, f = DEFP.has(p.pos) ? val.DEF : val[p.pos]; if (!f) return 0;
  const gp = t.w + t.l, team = .85 + .3 * (gp ? t.w / gp : .5) + Math.max(0, t.w - 6) * .05;   // winning teams get the votes; 1-1 stat-padders don't
  const tier = t.division === 'FCS' ? .7 : 1;   // one FBS level (owner Dec 23, 2026): no conference-stage bonus, numbers and team record speak
  let v = f(s) * team * tier + p.ovr * .4;
  if (p.heisman) v *= .5;   // repeat winner: only Archie Griffin ever did it; voters demand a monster encore
  return v;
}
function award(L) {
  x = (L.seed || 1) * 7 + L.season * 131;
  const C = []; for (const t of L.teams) if (t.division === 'FBS') for (const p of t.roster) if (p.ss) C.push({ p, t, sc: score(p, t) });
  const line = c => ({ n: c.p.name, pos: c.p.pos === 'OL' ? (c.p.spot || 'OL') : c.p.pos, yr: c.p.yr, rs: c.p.redshirted ? 2 : c.p.rs ? 1 : 0, t: c.t.i, rec: `${c.t.w}-${c.t.l}`, s: { ...(c.p.ss || {}) }, ovr: c.p.ovr });
  const best = (f, n = 1) => C.filter(f).sort((a, b) => b.sc - a.sc).slice(0, n);
  // Theismann: three finalists invited to New York, 870 computer voters rank them (3-2-1),
  // plus the human ADs' ballots (owner, Dec 16, 2026): each AD ballot counts as 25 voters,
  // a real say in a prestigious award without drowning the electorate.
  const fin = C.slice().sort((a, b) => b.sc - a.sc).slice(0, 3), pts = fin.map(() => 0), first = fin.map(() => 0);
  for (let v = 0; v < 870; v++) { const b = fin.map((c, i) => [i, c.sc * (1 + (R() - .5) * .35)]).sort((a, b) => b[1] - a[1]); pts[b[0][0]] += 3; pts[b[1][0]] += 2; pts[b[2][0]] += 1; first[b[0][0]]++; }
  const adVotes = Object.values(L.heisVotes || {});
  for (const ballot of adVotes) (ballot || []).slice(0, 3).forEach((nm, rank) => { const i = fin.findIndex(c => c.p.name === nm); if (i >= 0) { pts[i] += (3 - rank) * 25; if (rank === 0) first[i] += 25; } });
  const heis = fin.map((c, i) => ({ ...line(c), pts: pts[i], first: first[i] })).sort((a, b) => b.pts - a.pts);
  const one = (f, why) => { const c = best(f)[0]; return c ? { ...line(c), why } : null; };
  const pos = {
    'Davey O\'Brien Award': one(c => c.p.pos === 'QB', 'best quarterback'),
    'Doak Walker Award': one(c => c.p.pos === 'RB', 'best running back'),
    'Biletnikoff Award': one(c => c.p.pos === 'WR', 'best receiver'),
    'John Mackey Award': one(c => c.p.pos === 'TE', 'best tight end'),
    'Bronko Nagurski Trophy': one(c => DEFP.has(c.p.pos), 'best defensive player'),
    'Freshman of the Year': one(c => c.p.yr === 'FR', 'best freshman'),
  };
  // coach of the year: most wins above what his program was expected to win
  const coy = L.teams.filter(t => t.division === 'FBS' && t.staff.HC).map(t => ({ t, v: t.w - AD.EXPECT[t.stars] * (t.w + t.l) })).sort((a, b) => b.v - a.v)[0];
  // All-America teams: first, second, freshman; all-conference teams and conference awards
  const slots = { QB: 1, RB: 2, WR: 3, TE: 1, OL: 5, DE: 2, DT: 2, LB: 3, CB: 3, S: 2, K: 1, P: 1 };
  const team = (teams, ok = () => true, skip = new Set()) => { const o = {};
    for (const p in slots) { const pool = []; for (const t of teams) for (const q of t.roster) if (q.pos === p && ok(q) && !skip.has(q)) pool.push({ p: q, t, sc: (q.ss ? score(q, t) : 0) + q.ovr * 1.2 });
      pool.sort((a, b) => b.sc - a.sc);
      let pick;
      if (p === 'OL') { pick = [];   // All-America line is a real line: one LT, LG, C, RG, RT
        for (const spot of ['LT', 'LG', 'C', 'RG', 'RT']) { const c = pool.find(x => (x.p.spot || 'LT') === spot && !pick.includes(x)); if (c) pick.push(c); }
        for (const c of pool) { if (pick.length >= 5) break; if (!pick.includes(c)) pick.push(c); } }
      else pick = pool.slice(0, slots[p]);
      pick.forEach(c => skip.add(c.p)); o[p] = pick.map(line); }
    return o; };
  const FBS = L.teams.filter(t => t.division === 'FBS'), used = new Set();
  const AA = team(FBS, undefined, used), AA2 = team(FBS, undefined, used), AAFR = team(FBS, q => q.yr === 'FR');
  const conf = {}, OFF = new Set(['QB', 'RB', 'WR', 'TE']);
  for (const t of L.teams) if (t.conference && t.conference !== 'Independent') (conf[t.conference] = conf[t.conference] || []).push(t);
  const confOut = {};
  for (const [cn, ts] of Object.entries(conf)) { const P = []; for (const t of ts) for (const p of t.roster) if (p.ss) P.push({ p, t, sc: score(p, t) });
    const top = f => { const c = P.filter(f).sort((a, b) => b.sc - a.sc)[0]; return c ? line(c) : null; };
    confOut[cn] = { div: ts[0].division, opoy: top(c => OFF.has(c.p.pos)), dpoy: top(c => DEFP.has(c.p.pos)), foy: top(c => c.p.yr === 'FR'), team: team(ts) }; }
  // FCS gets its own honors, like real life: Payton (offense), Buchanan (defense), Rice (freshman), Robinson (coach)
  const FC = []; for (const t of L.teams) if (t.division === 'FCS') for (const q of t.roster) if (q.ss) FC.push({ p: q, t, sc: score(q, t) });
  const fone = f => { const c = FC.filter(f).sort((a, b) => b.sc - a.sc)[0]; return c ? line(c) : null; };
  const fcoy = L.teams.filter(t => t.division === 'FCS' && t.staff.HC).map(t => ({ t, v: t.w - AD.EXPECT[t.stars] * (t.w + t.l) })).sort((a, b) => b.v - a.v)[0];
  const FCS = L.teams.filter(t => t.division === 'FCS');
  const fcs = { payton: fone(c => ['QB','RB','WR','TE'].includes(c.p.pos)), buchanan: fone(c => DEFP.has(c.p.pos)), rice: fone(c => c.p.yr === 'FR'),
    robinson: fcoy ? { n: fcoy.t.staff.HC.name, t: fcoy.t.i, rec: `${fcoy.t.w}-${fcoy.t.l}`, stars: fcoy.t.stars } : null, aa: team(FCS) };
  const out = { season: L.season, heisman: heis, awards: pos, fcs, coy: coy ? { n: coy.t.staff.HC.name, t: coy.t.i, rec: `${coy.t.w}-${coy.t.l}`, stars: coy.t.stars } : null, aa: AA, aa2: AA2, aafr: AAFR, conf: confOut };
  const w = heis[0]; if (w) { const pl = L.teams[w.t].roster.find(p => p.name === w.n); if (pl) pl.heisman = (pl.heisman || 0) + 1; }
  return out;
}
function watch(L) {   // Heisman watch during the season
  const C = []; for (const t of L.teams) if (t.division === 'FBS') for (const p of t.roster) if (p.ss) C.push({ p, t, sc: score(p, t) });
  return C.sort((a, b) => b.sc - a.sc).slice(0, 5).map(c => ({ n: c.p.name, pos: c.p.pos, yr: c.p.yr, rs: c.p.redshirted ? 2 : c.p.rs ? 1 : 0, t: c.t.i, rec: `${c.t.w}-${c.t.l}`, s: { ...c.p.ss } }));
}
function watchFcs(L) {   // Payton Award watch: the FCS version of the Theismann race
  const C = []; for (const t of L.teams) if (t.division === 'FCS') for (const p of t.roster) if (p.ss && ['QB','RB','WR','TE'].includes(p.pos)) C.push({ p, t, sc: score(p, t) });   // Payton is offense-only, like the final award (Buchanan is the defensive one)
  return C.sort((a, b) => b.sc - a.sc).slice(0, 5).map(c => ({ n: c.p.name, pos: c.p.pos, yr: c.p.yr, rs: c.p.redshirted ? 2 : c.p.rs ? 1 : 0, t: c.t.i, rec: `${c.t.w}-${c.t.l}`, s: { ...c.p.ss } }));
}
module.exports = { award, watch, watchFcs };
