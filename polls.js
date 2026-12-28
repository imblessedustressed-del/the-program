// Polls like real life: AP and Coaches top 25 (voters with their own opinions, slow to change, punish losses),
// and the Playoff Committee ranking (top 25 plus the next three) from game day 8 on. The committee seeds the playoff.
'use strict';
let x = 4242; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += R(); return (u - 3) * 1.41; };
const setSeed = v => { x = v % 2147483646 + 1; };
const FBS = L => L.teams.filter(t => t.division === 'FBS');

// A voter's view, like real AP/Coaches ballots: anchored to the preseason opinion and slow to
// move, wins only count for who they came against, and a one-loss blue blood does not fall
// behind an undefeated team that has beaten nobody. No conference tiers (owner Dec 23,
// 2026: Group of Five/Six and power conferences abolished) -- schedule strength is in the
// results below, the conference label adds nothing.
function opinion(t, g, kind) {
  const played = t.w + t.l, pre = t.stars * 3.4 + t.prestige * .12 + ((t.proj || 70) - 70) * .4;   // on-paper view
  const trust = Math.min(1, played / (kind === 'coaches' ? 12 : 10));   // voters let go of preseason slowly, coaches slowest
  let sos = 0, qw = 0, res = 0;
  for (const x of t.games) {
    const op = x.opp ? (x.opp.proj || 70) : 58; sos += op - 70;
    if (x.us > x.them) { res += 1.1 + Math.max(-.7, (op - 72) * .09); if (op >= 80) qw++; }        // beating a nobody barely moves you
    else res -= (kind === 'coaches' ? 3.4 : 4.2) - Math.max(0, (op - 78) * .22);                    // losing to a giant is forgiven more
    if (x.us < x.them && x.opp && op < (t.proj || 70) - 4) res -= 4;                               // losing to a weaker team hurts
    if (x.us < x.them && !x.opp) res -= 5;                                                          // losing to an FCS team is a stain
  }
  res += qw * 1.2 + (played ? sos / played * .16 : 0);
  return pre * (1 - trust) + ((t.power || 0) + 12) * trust + res;
}
function vote(L, kind, voters, prevList) {
  const T = FBS(L), pts = new Map(), first = new Map();
  for (let v = 0; v < voters; v++) {
    const ballot = T.map(t => [t, opinion(t, L.round, kind) + gauss() * 1.1]).sort((a, b) => b[1] - a[1]).slice(0, 25);
    ballot.forEach(([t], i) => pts.set(t, (pts.get(t) || 0) + 25 - i));
    first.set(ballot[0][0], (first.get(ballot[0][0]) || 0) + 1);
  }
  const prev = new Map((prevList || (L.polls && L.polls[kind]) || []).map((r, i) => [r.t, i + 1]));
  const all = [...pts].sort((a, b) => b[1] - a[1]);
  return { top: all.slice(0, 25).map(([t, p]) => ({ t: t.i, w: t.w, l: t.l, pts: p, fpv: first.get(t) || 0, prev: prev.get(t.i) || null })),
    others: all.slice(25, 40).map(([t, p]) => ({ t: t.i, pts: p })) };
}
// The Playoff Committee, like real life: 13 members, each with his own style, seven rounds of
// secret ballots ranking small pools (top 4, then 4, 4, 4, then 3, 3, 3 = 25, plus next three).
// Protocol criteria: strength of schedule, head-to-head, common opponents, championships, and
// key-player availability -- no single metric, and margin of victory is not rewarded.
const MEMBERS = [
  // [style, resume, eye test, SOS, quality wins, bad losses, recent form, brand]
  ['the chair, balanced', 1.0, 1.0, 1.0, 1.0, 1.0, .6, .3],
  ['former coach, eye test', .8, 1.6, .7, .9, .8, .8, .4],
  ['former coach, trenches', .9, 1.4, .8, 1.0, .9, .5, .3],
  ['AD, resume first', 1.4, .7, 1.2, 1.3, 1.2, .4, .2],
  ['AD, schedule hawk', 1.1, .8, 1.7, 1.2, 1.0, .4, .1],
  ['former player, who did you beat', 1.2, 1.0, 1.0, 1.6, 1.1, .7, .2],
  ['former player, hot hand', .9, 1.2, .8, 1.0, .8, 1.5, .2],
  ['journalist, no bad losses', 1.2, .9, 1.0, 1.1, 1.7, .5, .1],
  ['journalist, brand skeptic', 1.3, .8, 1.3, 1.2, 1.3, .6, -.4],
  ['administrator, by the book', 1.3, .6, 1.2, 1.1, 1.2, .3, .3],
  ['AD, conference loyalist', 1.0, .9, .9, 1.0, 1.0, .5, .8],
  ['former coach, losses to giants forgive', 1.1, 1.1, 1.4, 1.3, .6, .6, .3],
  ['former player, undefeated matters', 1.5, .8, .8, .9, 1.4, .5, .4],
];
function committee(L) {
  const T = FBS(L), rk = new Map(T.slice().sort((a, b) => b.power - a.power).map((t, i) => [t, i + 1]));
  const feat = new Map();
  for (const t of T) {
    let sos = 0, qw = 0, bl = 0, h2h = 0, common = 0, n = 0;
    const mine = new Map(t.games.filter(g => g.opp).map(g => [g.opp, g.us > g.them ? 1 : -1]));
    for (const g of t.games) {
      const r = rk.get(g.opp); n++;
      sos += g.opp ? (g.opp.w - g.opp.l) : -4;                       // record strength of who you played
      if (g.us > g.them && r && r <= 25) qw += r <= 10 ? 2 : 1;      // quality wins
      if (g.us < g.them && (!r || r > 50)) bl += !r ? 1.5 : 1;      // bad losses (FCS loss worst)
      if (g.us > g.them && r && r <= 40) h2h += 1;                  // head-to-head over a contender
    }
    for (const o of T) { if (o === t) continue; let d = 0, c = 0;   // common opponents, no margin
      for (const g of o.games) if (g.opp && mine.has(g.opp)) { c++; d += mine.get(g.opp) - (g.us > g.them ? 1 : -1); }
      if (c >= 2) common += d / c; }
    const recent = t.games.slice(-3).reduce((a, g) => a + (g.us > g.them ? 1 : -1), 0);
    const hurt = (t.roster || []).filter(p => p.inj > 0 && p.ovr >= 78).length;
    // Dec 22 audit: losses bite harder (6.4), eye test/brand cannot swamp resume.
    // Dec 28 (Bobby): SOS still seeded 7-5 over 9-3 (Michigan #23 over 9-3
    // Virginia Tech; Texas A&M 7-5 #18 over 9-3 Pitt). The SOS term was
    // avg opp win-diff x 2.3 x member weight -- up to ~20 pts, enough to
    // erase two extra losses. Losses bite harder still, and every
    // schedule/eye term is capped so it separates similar resumes instead
    // of overturning the standings. SOS still matters, heavily, between
    // teams with comparable records (Bobby Dec 17).
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    feat.set(t, { resume: t.w * 2.2 - t.l * 7.4, eye: clamp((t.power - 75) * .45, -5, 5), sos: clamp(n ? sos / n : 0, -2.4, 2.4), qw: Math.min(qw, 5), bl, recent, brand: t.stars, h2h: Math.min(h2h, 3), common: clamp(common, -3, 3), hurt });   // no conference-tier benefit of the doubt (owner Dec 23, 2026): SOS/quality wins carry the schedule argument
  }
  // each member's ballot: his style weights the same facts differently, plus a little human noise
  const ballots = MEMBERS.map(m => T.map(t => { const f = feat.get(t);
    return [t, f.resume * m[1] + f.eye * m[2] + f.sos * 1.15 * m[3] + f.qw * 1.5 * m[4] - f.bl * 2.2 * m[5] + f.recent * .8 * m[6] + f.brand * .2 * m[7] + f.h2h * 1.2 + f.common * .5 - f.hurt * .7 + gauss() * .55];
  }).sort((a, b) => b[1] - a[1]).map(x => x[0]));
  // seven rounds: list a pool of six, rank it, place the top group, carry the rest over
  const placed = [], left = new Set(T);
  for (const take of [4, 4, 4, 4, 3, 3, 3, 3]) {   // 25 ranked + next three out
    const votes = new Map();
    for (const b of ballots) { let c = 0; for (const t of b) { if (!left.has(t)) continue; votes.set(t, (votes.get(t) || 0) + 1); if (++c >= 6) break; } }
    const pool = [...votes].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
    const pts = new Map(pool.map(t => [t, 0]));
    for (const b of ballots) b.filter(t => pts.has(t)).forEach((t, i) => pts.set(t, pts.get(t) + i));  // low composite wins
    const ranked = pool.sort((a, b) => pts.get(a) - pts.get(b));
    for (const t of ranked.slice(0, take)) { placed.push(t); left.delete(t); }
  }
  const rest = ballots[0].filter(t => left.has(t));
  let order = placed.concat(rest);
  // Dec 22 audit: an 8-4 (4+ losses) team cannot earn a first-round bye, no
  // matter the brand. Bye-eligible teams (<=3 losses) fill seeds 1-8 first;
  // 4-loss teams slide to seed 9+ in their committee order.
  { const eligible = order.filter(t => t.l <= 3 || t.w + t.l < 11);   // cap binds once records are final-ish, not mid-season
    if (eligible.length >= 8) order = [...eligible.slice(0, 8), ...order.filter(t => !eligible.slice(0, 8).includes(t))]; }
  // Dec 28 guardrail (Bobby): once records are final-ish, a 5-loss team
  // never sits ahead of a 9-win team with 3 or fewer losses, whatever the
  // schedule. 8-4 can still jump 9-3 on a gauntlet; 7-5 cannot. The
  // highest-champion guarantee is applied later in seedPost and untouched.
  { const strong = t => t.w >= 9 && t.l <= 3, weak = t => t.l >= 5 && t.w + t.l >= 11;
    if (order.some(weak) && order.some(strong)) {
      const lastStrong = Math.max(...order.map((t, i) => strong(t) ? i : -1));
      order = [...order.slice(0, lastStrong + 1).filter(t => !weak(t)), ...order.slice(0, lastStrong + 1).filter(weak), ...order.slice(lastStrong + 1)];
    } }
  const prev = new Map(((L.polls && L.polls.cfp) || []).map((r, i) => [r.t, i + 1]));
  return { order, top: order.slice(0, 28).map(t => ({ t: t.i, w: t.w, l: t.l, prev: prev.get(t.i) || null })) };
}
// after each game day (and before the season)
function update(L) {
  setSeed((L.seed || 1) * 31 + L.season * 977 + L.round * 13);
  // Move column: prev must be LAST round's poll. A same-round re-vote (heal/
  // republish) used to compare against itself or, after the Dec 24 save bug
  // wiped polls, against nothing -- every team showed NR. Keep the prior
  // round's lists in polls.prevAp/prevCoaches and reuse them on re-votes.
  const old = L.polls || {}, sameRound = old.season === L.season && old.round === L.round;
  const prevAp = sameRound && old.prevAp ? old.prevAp : (old.ap || []), prevCo = sameRound && old.prevCoaches ? old.prevCoaches : (old.coaches || []);
  const ap = vote(L, 'ap', 62, prevAp), co = vote(L, 'coaches', 66, prevCo);
  L.polls = { ...old, season: L.season, round: L.round, ap: ap.top, apOthers: ap.others, coaches: co.top, coachesOthers: co.others, prevAp, prevCoaches: prevCo };
  if (L.round >= 8) { const c = committee(L); L.polls.cfp = c.top; L.polls.cfpRound = L.round; L.cfpOrder = c.order.map(t => t.i); }
  else if (L.round === 0) { L.polls.cfp = null; L.cfpOrder = null; }
  return L.polls;
}
module.exports = { update, committee, setSeed };
