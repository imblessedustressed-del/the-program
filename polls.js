// Polls like real life: AP and Coaches top 25 (voters with their own opinions, slow to change, punish losses),
// and the Playoff Committee ranking (top 25 plus the next three) from game day 8 on. The committee seeds the playoff.
'use strict';
let x = 4242; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += R(); return (u - 3) * 1.41; };
const setSeed = v => { x = v % 2147483646 + 1; };
const FBS = L => L.teams.filter(t => t.division === 'FBS');

// a voter's view of a team: what it has shown (power) mixed with what he thought before (brand early in the year)
function opinion(t, g, kind) {
  const played = t.w + t.l, preseason = 100 + t.stars * 3 + t.prestige * .1 + ((t.proj || 70) - 70) * .35;
  const shown = (t.power || 0) + (t.w - t.l) * .9 - (t.l ? 2.5 * t.l : -3);        // losses hurt voters more than the computer
  const trust = Math.min(1, played / (kind === 'coaches' ? 9 : 7));                 // coaches hold on to preseason opinions longer
  return preseason * (1 - trust) + shown * trust;
}
function vote(L, kind, voters) {
  const T = FBS(L), pts = new Map(), first = new Map();
  for (let v = 0; v < voters; v++) {
    const ballot = T.map(t => [t, opinion(t, L.round, kind) + gauss() * 1.6]).sort((a, b) => b[1] - a[1]).slice(0, 25);
    ballot.forEach(([t], i) => pts.set(t, (pts.get(t) || 0) + 25 - i));
    first.set(ballot[0][0], (first.get(ballot[0][0]) || 0) + 1);
  }
  const prev = new Map(((L.polls && L.polls[kind]) || []).map((r, i) => [r.t, i + 1]));
  const all = [...pts].sort((a, b) => b[1] - a[1]);
  return { top: all.slice(0, 25).map(([t, p]) => ({ t: t.i, w: t.w, l: t.l, pts: p, fpv: first.get(t) || 0, prev: prev.get(t.i) || null })),
    others: all.slice(25, 40).map(([t, p]) => ({ t: t.i, pts: p })) };
}
// committee: resume first (record, quality wins, bad losses), then the eye test (power)
function committee(L) {
  const T = FBS(L), rk = new Map(T.slice().sort((a, b) => b.power - a.power).map((t, i) => [t, i + 1]));
  const score = t => { let s = t.power * 1.0 + t.w * 2 - t.l * 3.2;
    for (const g of t.games) { const r = rk.get(g.opp); if (!r) { if (g.us < g.them) s -= 4; continue; } if (g.us > g.them && r <= 25) s += 1.8; if (g.us > g.them && r <= 10) s += 1; if (g.us < g.them && r > 50) s -= 3; }
    return s; };
  const prev = new Map(((L.polls && L.polls.cfp) || []).map((r, i) => [r.t, i + 1]));
  const order = T.map(t => [t, score(t)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return { order, top: order.slice(0, 28).map(t => ({ t: t.i, w: t.w, l: t.l, prev: prev.get(t.i) || null })) };
}
// after each game day (and before the season)
function update(L) {
  setSeed((L.seed || 1) * 31 + L.season * 977 + L.round * 13);
  const ap = vote(L, 'ap', 62), co = vote(L, 'coaches', 66);
  L.polls = { ...(L.polls || {}), season: L.season, round: L.round, ap: ap.top, apOthers: ap.others, coaches: co.top, coachesOthers: co.others };
  if (L.round >= 8) { const c = committee(L); L.polls.cfp = c.top; L.polls.cfpRound = L.round; L.cfpOrder = c.order.map(t => t.i); }
  else if (L.round === 0) { L.polls.cfp = null; L.cfpOrder = null; }
  return L.polls;
}
module.exports = { update, committee, setSeed };
