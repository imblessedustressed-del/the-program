// A full season: staffs, schedule (12 games, 3 a week), rankings, 24-team playoffs (FBS and FCS), bowls, money.
'use strict';
const SIM = require('./sim'), RS = require('./roster'), P = require('./program'), RC = require('./recruit'), RV = require('./rivals');
let x = 1; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const seed = v => { x = v % 2147483646 + 1; SIM.setSeed(v); P.setSeed(v + 7); RC.setSeed(v + 13); require('./ad').setSeed(v + 29); };
const OP = Object.keys(SIM.OPLANS), DP = Object.keys(SIM.DPLANS);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- setup ----------
function setup(schools) {
  const pool = P.coachPool(200); setup.pool = pool;
  const take = (role, level) => { // best available coach near this program's level the school can afford
    let best = null; for (const c of pool) if (c.role === role && !c.taken && Math.abs(c.ovr - level) < 8 && (!best || c.ovr > best.ovr)) best = c;
    best = best || P.makeCoach(role, level); best.taken = 1; return best;
  };
  return schools.map((s) => {
    const p = P.newProgram(s), lvl = 38 + s.stars * 9 - (s.division === 'FCS' ? 14 : 0) + (R() - .5) * 10;   // Dec 24 audit: FCS staffs/rosters were generated at FBS level (salaries + talent)
    for (const r of ['HC', 'OC', 'DC', 'RC', 'SC', 'ST']) P.hire(p, take(r, lvl));
    p.off = p.staff.OC.off; p.def = p.staff.DC.def;
    p.oplan = R() < .5 ? 'Balanced' : OP[Math.floor(R() * OP.length)]; p.dplan = R() < .5 ? 'Balanced' : DP[Math.floor(R() * DP.length)];
    const stp = SIM.OFF[p.off].tempo; p.tempo = stp <= 22 ? 'Blistering (no huddle)' : stp <= 24 ? 'Fast' : stp >= 32 ? 'Slow (eat the clock)' : 'Traditional huddle';
    p.roster = RS.makeRoster(R, Math.max(1, s.stars - (s.division === 'FCS' ? 1 : 0))); p.abbr = s.school; p.name = s.school;
    return p;
  });
}

// Dec 22 audit: home counts were a coin flip (1-10). Flip orientation (never
// the matchup, never a guarantee game where FBS bought the home date) until
// every program sits at 5-7 home games, like real schedules. Exported so
// league.newSeason can re-balance after Easy/Cupcake/series swaps.
function balanceHome(rounds, T) {
  for (const g of rounds) for (let i = 0; i < g.length; i++) { const [h, a] = g[i];
    if (h.division === 'FCS' && a.division === 'FBS') g[i] = [a, h]; }   // guarantee game: FBS bought the home date
  const home = new Map(T.map(t => [t, 0]));
  for (const g of rounds) for (const [h] of g) if (home.has(h)) home.set(h, home.get(h) + 1);
  const pen = (t, n) => { const lo = 5, hi = t.division === 'FBS' ? 7 : 6;
    return (n < lo ? (lo - n) * (lo - n) : n > hi ? (n - hi) * (n - hi) : 0) + Math.abs(n - 6) * .01; };
  for (let pass = 0; pass < 160; pass++) {
    let flipped = false;
    for (const g of shuffle(rounds.slice())) for (let i = 0; i < g.length; i++) {
      const [h, a] = g[i];
      if (h.division !== a.division) continue;
      const after = pen(h, home.get(h) - 1) + pen(a, home.get(a) + 1);
      if (pen(h, home.get(h)) + pen(a, home.get(a)) > after + .001) {
        g[i] = [a, h]; home.set(h, home.get(h) - 1); home.set(a, home.get(a) + 1); flipped = true;
      }
    }
    if (!flipped) break;
  }
  return rounds;
}
// Local-search schedule repair (owner, Dec 23, 2026 realignment): swaps opponents
// inside a round (so bye weeks and games-per-week never change) and flips home
// teams until conference-game counts hit their targets, rematches are gone and
// home counts sit in range. Used by schedule() itself (rivalry forcing can steal
// a conference game from donor schools) and by the mid-season realignment
// migration, where the first two game days already played count toward the
// targets. Protected rivalry games and the Red River game are never broken.
function repairSchedule(rounds, T, opts = {}) {
  const key = (a, b) => a < b ? a * 512 + b : b * 512 + a;
  const isConf = (h, a) => h.division === a.division && h.conference === a.conference && h.conference !== 'Independent';
  const conf = new Map(T.map(t => [t, (opts.playedConf && opts.playedConf.get(t)) || 0]));
  const home = new Map(T.map(t => [t, (opts.playedHome && opts.playedHome.get(t)) || 0]));
  const cross = new Map(T.map(t => [t, (opts.playedCross && opts.playedCross.get(t)) || 0]));
  const pairs = new Map();
  if (opts.playedPairs) for (const k of opts.playedPairs) pairs.set(k, (pairs.get(k) || 0) + 1);
  for (const g of rounds) for (const [h, a] of g) {
    pairs.set(key(h.i, a.i), (pairs.get(key(h.i, a.i)) || 0) + 1);
    home.set(h, home.get(h) + 1);
    if (isConf(h, a)) { conf.set(h, conf.get(h) + 1); conf.set(a, conf.get(a) + 1); }
    if (h.division !== a.division) { cross.set(h, cross.get(h) + 1); cross.set(a, cross.get(a) + 1); }
  }
  const targetConf = opts.targetConf || new Map(T.map(t => [t, t.division === 'FBS' ? 9 : conf.get(t)]));
  const targetCross = opts.targetCross || new Map(T.map(t => [t, cross.get(t)]));
  const homePen = t => { const n = home.get(t), lo = 5, hi = t.division === 'FBS' ? 7 : 6;
    return (n < lo ? (lo - n) * (lo - n) : n > hi ? (n - hi) * (n - hi) : 0) * 30 + Math.abs(n - 6); };
  const teamPen = t => Math.abs(conf.get(t) - targetConf.get(t)) * 400 + homePen(t) + Math.abs(cross.get(t) - targetCross.get(t)) * 100;
  const byName = new Map(T.map(t => [t.name, t]));
  const rivalKeys = new Set(RV.RIVALS.map(([a, b]) => { const A = byName.get(a), B = byName.get(b); return A && B ? key(A.i, B.i) : null; }).filter(Boolean));
  const rivalsOf = new Map(T.map(t => [t, []]));
  for (const [a, b] of RV.RIVALS) { const A = byName.get(a), B = byName.get(b);
    if (A && B) { rivalsOf.get(A).push(B); rivalsOf.get(B).push(A); } }
  const pairPen = k => Math.max(0, (pairs.get(k) || 0) - 1) * 5000 - (rivalKeys.has(k) && (pairs.get(k) || 0) >= 1 ? 5000 : 0);
  const earlyBad = () => false;   // Dec 24, 2026: major rivalries play LAST (final week); OU/Texas byes spread weeks 4 and 10 instead of stacking in weeks 4-5
  const offset = opts.roundOffset || 0;
  const apply = (h, a, d) => { // d = +1 add game, -1 remove game
    pairs.set(key(h.i, a.i), (pairs.get(key(h.i, a.i)) || 0) + d);
    home.set(h, home.get(h) + d);
    if (isConf(h, a)) { conf.set(h, conf.get(h) + d); conf.set(a, conf.get(a) + d); }
    if (h.division !== a.division) { cross.set(h, cross.get(h) + d); cross.set(a, cross.get(a) + d); }
  };
  const scoreOf = (teams, ks) => teams.reduce((n, t) => n + teamPen(t), 0) + ks.reduce((n, k) => n + pairPen(k), 0);
  const iters = opts.iters || 60000;
  // who plays in which round never changes (swaps stay inside a round)
  const pos = T.map(() => Array(rounds.length).fill(-1));
  rounds.forEach((g, r) => g.forEach(([h, a], i) => { pos[h.i][r] = i; pos[a.i][r] = i; }));
  let deviating = [];
  const refreshDeviating = () => { const set = new Set(T.filter(t => conf.get(t) !== targetConf.get(t)
    || home.get(t) < 5 || home.get(t) > (t.division === 'FBS' ? 7 : 6)));
    for (const g of rounds) for (const [h, a] of g) if ((pairs.get(key(h.i, a.i)) || 0) > 1) { set.add(h); set.add(a); }
    for (const [a, b] of RV.RIVALS) { const A = byName.get(a), B = byName.get(b);
      if (A && B && !pairs.has(key(A.i, B.i))) { set.add(A); set.add(B); } }
    deviating = [...set]; };
  const confMates = new Map(T.map(t => [t, T.filter(B => B !== t && B.conference === t.conference && B.division === t.division)]));
  refreshDeviating();
  for (let it = 0; it < iters; it++) {
    if (it % 500 === 499) { refreshDeviating(); if (!deviating.length) break; }   // perfect slate: stop burning CPU (edge limit, Dec 24)
    const temp = 25 * Math.pow(0.01, it / iters) + 0.2;
    // targeted move: start from a school whose counts are off, try many partners
    let r, i;
    if (deviating.length && R() < 0.9) {
      const a = deviating[Math.floor(R() * deviating.length)];
      const myRounds = pos[a.i].map((gi, rr) => gi >= 0 ? rr : -1).filter(rr => rr >= 0);
      if (!myRounds.length) continue;
      r = myRounds[Math.floor(R() * myRounds.length)]; i = pos[a.i][r];
    } else { r = Math.floor(R() * rounds.length); i = Math.floor(R() * rounds[r].length); }
    const g = rounds[r]; if (!g.length) continue;
    const [h1, a1] = g[i];
    if (R() < 0.1) { // flip home team
      if (h1.division !== a1.division) continue;
      const teams = [h1, a1], before = scoreOf(teams, []);
      apply(h1, a1, -1); apply(a1, h1, 1);
      const delta = scoreOf(teams, []) - before;
      if (delta <= 0 || R() < Math.exp(-delta / temp)) g[i] = [a1, h1];
      else { apply(a1, h1, -1); apply(h1, a1, 1); }
      continue;
    }
    if (RV.isRival(h1, a1) && (pairs.get(key(h1.i, a1.i)) || 0) <= 1) continue;   // a rivalry already played can be swapped away -- it is satisfied
    let best = null;
    const trialJs = [];
    for (const A of [h1, a1]) for (const B of rivalsOf.get(A) || [])
      if (!pairs.has(key(A.i, B.i)) && pos[B.i][r] >= 0) trialJs.push(pos[B.i][r]);
    // smart partners: a same-conference school short/excess the same way, playing
    // this round -- swapping with its game can fix both counts at once
    for (const A of [h1, a1]) { const dev = conf.get(A) - targetConf.get(A); if (!dev) continue;
      for (const B of confMates.get(A)) if (Math.sign(conf.get(B) - targetConf.get(B)) === Math.sign(dev) && pos[B.i][r] >= 0) trialJs.push(pos[B.i][r]); }
    for (let trial = 0; trial < 16; trial++) trialJs.push(Math.floor(R() * g.length));
    for (const j of trialJs) { if (j === i) continue;
      const [h2, a2] = g[j];
      if (RV.isRival(h2, a2) && (pairs.get(key(h2.i, a2.i)) || 0) <= 1) continue;
      for (const cand of [[[h1, h2], [a1, a2]], [[h1, a2], [a1, h2]]]) {
        if (cand.some(([h, a]) => h === a || earlyBad(h, a, offset + r))) continue;
        if (cand.some(([h, a]) => h.division === 'FCS' && a.division === 'FBS')) continue;
        const crossBefore = (h1.division !== a1.division) + (h2.division !== a2.division);
        const crossAfter = (cand[0][0].division !== cand[0][1].division) + (cand[1][0].division !== cand[1][1].division);
        if (crossAfter !== crossBefore) continue;   // guarantee-game count never moves
        const teams = [...new Set([h1, a1, h2, a2])];
        const ks = [...new Set([key(h1.i, a1.i), key(h2.i, a2.i), key(cand[0][0].i, cand[0][1].i), key(cand[1][0].i, cand[1][1].i)])];
        const before = scoreOf(teams, ks);
        apply(h1, a1, -1); apply(h2, a2, -1); apply(cand[0][0], cand[0][1], 1); apply(cand[1][0], cand[1][1], 1);
        const delta = scoreOf(teams, ks) - before;
        apply(cand[0][0], cand[0][1], -1); apply(cand[1][0], cand[1][1], -1); apply(h1, a1, 1); apply(h2, a2, 1);
        if (!best || delta < best.delta) best = { j, cand, delta };
      }
    }
    if (!best) continue;
    if (best.delta <= 0 || R() < Math.exp(-best.delta / temp)) {
      const [h2, a2] = g[best.j];
      apply(h1, a1, -1); apply(h2, a2, -1); apply(best.cand[0][0], best.cand[0][1], 1); apply(best.cand[1][0], best.cand[1][1], 1);
      g[i] = best.cand[0]; g[best.j] = best.cand[1];
    }
  }
  return rounds;
}

// Mid-season realignment reschedule (owner, Dec 23, 2026): Season 2 is two game
// days in. Played games stand; the remaining ten game days are regenerated from
// a fresh geographic schedule's weeks 3-14, then repaired so season totals land
// on 9 conference / 3 non-conference (one 8/4 team per odd-sized league, the
// mathematical minimum), no rematch with anyone already played, home counts
// 5-7, every protected rivalry still on the slate, Red River week 6 as both
// schools' Big 12 opener (unless one of them already played a Big 12 school in
// the first two game days, which cannot be unplayed).
function rescheduleRemaining(T, round, prevBye) {
  if (round < 2 || round > 6) return null;   // round 3: Dec 24 Perfection 2.0 realignment (supersedes bye-spread repair), regeneration from week 4; later rounds tolerated if a run slips
  const key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  const isConf = (h, a) => h.division === a.division && h.conference === a.conference && h.conference !== 'Independent';
  const playedPairs = new Set(), playedConf = new Map(T.map(t => [t, 0])),
        playedHome = new Map(T.map(t => [t, 0])), playedCross = new Map(T.map(t => [t, 0]));
  for (const t of T) for (const g of t.games || []) {
    if (!g.opp) continue;
    playedPairs.add(t.i < g.opp.i ? t.i * 512 + g.opp.i : g.opp.i * 512 + t.i);
    if (isConf(t, g.opp)) playedConf.set(t, playedConf.get(t) + 1);
    if (g.h) playedHome.set(t, playedHome.get(t) + 1);
    if (t.division !== g.opp.division) playedCross.set(t, playedCross.get(t) + 1);
  }
  let best = null, bestScore = 1e18;
  for (let attempt = 0; attempt < 5; attempt++) {
    const fresh = schedule(T, true, { repairIters: 3000 });
    const rounds = fresh.slice(round).map(g => g.map(x => x.slice()));
    // conference targets: 9 for FBS; in odd-sized leagues one team plays 8 --
    // pick the team whose played/fresh counts make that cheapest. FCS keep
    // whatever the fresh schedule + played games give them.
    const freshConf = new Map(T.map(t => [t, 0])), freshCross = new Map(T.map(t => [t, 0]));
    for (const g of rounds) for (const [h, a] of g) {
      if (isConf(h, a)) { freshConf.set(h, freshConf.get(h) + 1); freshConf.set(a, freshConf.get(a) + 1); }
      if (h.division !== a.division) { freshCross.set(h, freshCross.get(h) + 1); freshCross.set(a, freshCross.get(a) + 1); }
    }
    const targetConf = new Map(), targetCross = new Map();
    const byConf = {}; for (const t of T) if (t.division === 'FBS') (byConf[t.conference] = byConf[t.conference] || []).push(t);
    for (const t of T) {
      targetCross.set(t, playedCross.get(t) + freshCross.get(t));
      targetConf.set(t, t.division === 'FBS' ? 9 : playedConf.get(t) + freshConf.get(t));
    }
    for (const ts of Object.values(byConf)) if (ts.length % 2 === 1) {
      const pick8 = ts.slice().sort((x, y) =>
        Math.abs(8 - playedConf.get(x) - freshConf.get(x)) - Math.abs(8 - playedConf.get(y) - freshConf.get(y)))[0];
      targetConf.set(pick8, 8);
    }
    repairSchedule(rounds, T, { playedPairs, playedConf, playedHome, playedCross, targetConf, targetCross, roundOffset: round, iters: 30000 });
    // score the attempt: conference deviation, rematches, home range, rivalries
    const conf = new Map(T.map(t => [t, playedConf.get(t)])), home = new Map(T.map(t => [t, playedHome.get(t)]));
    const seen = new Map(); for (const k of playedPairs) seen.set(k, 1);
    for (const g of rounds) for (const [h, a] of g) {
      seen.set(key(h.i, a.i), (seen.get(key(h.i, a.i)) || 0) + 1); home.set(h, home.get(h) + 1);
      if (isConf(h, a)) { conf.set(h, conf.get(h) + 1); conf.set(a, conf.get(a) + 1); }
    }
    let score = 0;
    { const ou = T.find(t => t.name === 'Oklahoma'), tx = T.find(t => t.name === 'Texas');
      const rrWeek = rounds.findIndex(g => g.some(([h, a]) => (h === ou && a === tx) || (h === tx && a === ou)));
      if (round + rrWeek !== 13) score += 100000;   // Dec 24: Red River plays LAST (week 14, index 13), like the other major rivalries
      const bn = new Map(T.map(t => [t.name, t]));
      for (const [a, b] of RV.MAJOR_RIVALS) { const A = bn.get(a), B = bn.get(b); if (!A || !B) continue;
        const w = rounds.findIndex(g => g.some(([h, x]) => (h === A && x === B) || (h === B && x === A)));
        if (w >= 0 && round + w !== 13) score += 20000; }   // major rivalries pinned to the final week
      for (const t of T) { let pb = !!(prevBye && prevBye.has(t));   // byes spread, never consecutive (incl. vs the week already played)
        for (const g of rounds) { const bye = !g.some(([h, a]) => h === t || a === t);
          if (bye && pb) score += (t === ou || t === tx) ? 100000 : 20000; pb = bye; } } }
    for (const t of T) { score += Math.abs(conf.get(t) - targetConf.get(t)) * 400;
      const n = home.get(t); if (n < 5 || n > 7) score += 100; }
    for (const v of seen.values()) if (v > 1) score += (v - 1) * 5000;
    const byName = new Map(T.map(t => [t.name, t]));
    for (const [a, b] of RV.RIVALS) { const A = byName.get(a), B = byName.get(b);
      if (A && B && !seen.has(key(A.i, B.i))) score += 5000; }
    if (score < bestScore) { bestScore = score; best = rounds; }
    if (bestScore === 0) break;
  }
  return best;
}

// ---------- schedule: 3 non-conference games, then 9 conference games (owner, Dec 23, 2026:
// geographic realignment + "we're going to go back to nine conference games a year"; fewer in
// small FCS leagues). Odd-sized FBS conferences (ACC 15, CUSA/Pac-12 13, American 11) cannot
// give every team exactly 9 -- 9 x odd is an odd degree sum -- so one team per odd league
// plays 8 conference / 4 non-conference and everyone else plays 9/3. ----------
function scheduleOnce(T, byes, opts = {}) {
  const rounds = [], met = new Set(), key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  const greedy = (list, ok) => { const g = [], left = shuffle(list.slice()); let bad = 0;
    while (left.length > 1) { const a = left.shift(); let j = left.findIndex(b => ok(a, b) && !met.has(key(a.i, b.i))); if (j < 0) j = left.findIndex(b => !met.has(key(a.i, b.i))); if (j < 0) { j = 0; bad += 10; } g.push([a, left.splice(j, 1)[0]]); }
    bad += g.filter(([a, b]) => !ok(a, b)).length * 2;   // prefer pairings that honor the round's rule (non-conference, same division)
    return { g, bye: left, bad }; };
  const pairUp = (list, ok) => { let best = null;   // try several shuffles, keep the one with no rematches
    for (let k = 0; k < 240; k++) { const r = greedy(list, ok); if (!best || r.bad < best.bad) best = r; if (!r.bad) break; }
    for (const [a, b] of best.g) met.add(key(a.i, b.i));
    return { g: best.g.map(([a, b]) => R() < .5 ? [a, b] : [b, a]), bye: best.bye }; };
  const circle = list => { const p = shuffle(list.slice()); if (p.length % 2) p.push(null); const n = p.length, out = [];   // round robin: everyone meets once
    for (let r = 0; r < n - 1; r++) { const g = [], bye = []; for (let i = 0; i < n / 2; i++) { const a = p[i], b = p[n - 1 - i]; if (a && b) g.push([a, b]); else bye.push(a || b); } out.push({ g, bye }); p.splice(1, 0, p.pop()); }
    return shuffle(out); };
  T.forEach((t, i) => t.i = i);
  const conf = {}; for (const t of T) (conf[t.division + t.conference] = conf[t.division + t.conference] || []).push(t);
  const CIR = {}, buyUsed = new Set();
  for (let r = 0; r < 12; r++) {
    let games = [], spare = [];
    if (r < 3) { // non-conference: mostly your own division, plus real guarantee games
      // Dec 22 audit: FBS-buy-FCS was 4-10 games a year total; real life is ~110.
      // First two non-conference rounds, about 52 FBS programs buy an FCS home
      // game each round (~104 a year, distinct buyers; FCS visitor gets the guarantee check in
      // events.gameMoney). Everyone else pairs inside their division.
      const used = new Set();
      if (r < 2) {
        const fbs = shuffle(T.filter(t => t.division === 'FBS')), fcs = shuffle(T.filter(t => t.division === 'FCS'));
        let buys = 0;
        for (const h of fbs) { if (buys >= 52) break;
          if (buyUsed.has(h)) continue;
          const a = fcs.find(x => !used.has(x) && !buyUsed.has(x) && !met.has(key(h.i, x.i)));
          if (!a) continue;
          used.add(h); used.add(a); buyUsed.add(h); buyUsed.add(a); met.add(key(h.i, a.i)); games.push([h, a]); buys++; }
      }
      for (const d of ['FBS', 'FCS']) { const res = pairUp(T.filter(t => t.division === d && !used.has(t)), (a, b) => a.conference !== b.conference); games.push(...res.g); spare.push(...res.bye); }
    } else for (const c in conf) { const ind = conf[c][0].conference === 'Independent';
      if (ind) { spare.push(...conf[c]); continue; }
      const rr = CIR[c] || (CIR[c] = circle(conf[c])), slot = rr[r - 3];
      if (!slot) { spare.push(...conf[c]); continue; }   // small league: played everyone, fill with a non-conference game
      const ok = slot && slot.g.every(([a, b]) => !met.has(key(a.i, b.i)));
      const res = ok ? (slot.g.forEach(([a, b]) => met.add(key(a.i, b.i))), { g: slot.g.map(([a, b]) => R() < .5 ? [a, b] : [b, a]), bye: slot.bye }) : pairUp(conf[c], () => true);
      games.push(...res.g); spare.push(...res.bye); }
    games.push(...pairUp(spare, (a, b) => a.division === b.division && a.conference !== b.conference).g);
    rounds.push(games);
  }
  // Odd-sized FBS conferences: 9 conference rounds leave the 9 teams who drew the
  // round-robin bye with 8 conference games. Pair eight of them up in the last
  // non-conference round (a-x, b-y -> a-b, x-y) so they reach 9; one team stays
  // at 8 (see header -- exactly 9 for all is mathematically impossible).
  { const confCount = t => rounds.flat().filter(([h, a]) => (h === t || a === t) && h.division === a.division && h.conference === a.conference).length;
    const metNow = () => { const m = new Set(); for (const g of rounds) for (const [h, a] of g) m.add(key(h.i, a.i)); return m; };
    for (const c in conf) { const ts = conf[c]; if (ts[0].division !== 'FBS' || ts.length % 2 === 0) continue;
      let need = shuffle(ts.filter(t => confCount(t) < 9));
      while (need.length > 1) { let done = false;
        outer: for (let i = 0; i < need.length && !done; i++) for (let j = i + 1; j < need.length; j++) {
          const a = need[i], b = need[j], met = metNow(); if (met.has(key(a.i, b.i))) continue;
          const g = rounds[2], ai = g.findIndex(([x, y]) => x === a || y === a), bi = g.findIndex(([x, y]) => x === b || y === b);
          if (ai < 0 || bi < 0 || ai === bi) continue;
          const x = g[ai][0] === a ? g[ai][1] : g[ai][0], y = g[bi][0] === b ? g[bi][1] : g[bi][0];
          if (x === y || met.has(key(x.i, y.i)) || x.division !== 'FBS' || y.division !== 'FBS') continue;
          if (x.conference === y.conference) continue;                       // x-y stays non-conference, their counts don't move
          if (RV.isRival(a, x) || RV.isRival(b, y) || RV.isRival(x, y)) continue;
          g[ai] = R() < .5 ? [a, b] : [b, a]; g[bi] = R() < .5 ? [x, y] : [y, x];
          need = need.filter(t => t !== a && t !== b); done = true; break outer;
        }
        if (!done) break;
      } } }
  // Protected rivalries (owner, Dec 23, 2026: "make sure other programs keep
  // their core rivalry games every year will play each other every year" +
  // Oklahoma-Texas always the Red River game, week 6 / their SEC opener).
  // Before this, RIVALS only fed hype/news and the scheduler ignored it:
  // OU-Texas happened 22 of 40 simulated years, never in week 6, and only
  // ~43% of listed rivalries occurred at all. Now every pair in rivals.js is
  // forced into the schedule by swapping opponents inside one round
  // (a-x, b-y -> a-b, x-y): same-conference pairs in a conference round
  // (3-11), everyone else in a non-conference round (0-2), Oklahoma-Texas
  // pinned to round 3, the first conference round -- the bye step below
  // gives both byes in weeks 4-5 so Red River lands in week 6 as their
  // Big 12 opener (with only 3 non-conference games, both byes must come
  // before week 6 for it to be the opener). Swaps are scored to avoid breaking another protected pair,
  // creating a rematch, or putting a same-conference game in a
  // non-conference round; passes repeat until every pair is on the slate.
  const earlySEC = () => false;   // Dec 24, 2026: major rivalries play last; no early-conference ban
  { const byName = new Map(T.map(t => [t.name, t]));
    const pairs = RV.RIVALS.map(([a, b]) => [byName.get(a), byName.get(b)]).filter(([a, b]) => a && b);
    const isOU = ([a, b]) => (a.name === 'Oklahoma' && b.name === 'Texas') || (a.name === 'Texas' && b.name === 'Oklahoma');
    const sameConf = (a, b) => a.division === b.division && a.conference === b.conference && a.conference !== 'Independent';
    const metCount = () => { const m = new Map(); for (const g of rounds) for (const [h, a] of g) m.set(key(h.i, a.i), (m.get(key(h.i, a.i)) || 0) + 1); return m; };
    const present = (a, b) => rounds.some(g => g.some(([x, y]) => (x === a && y === b) || (x === b && y === a)));
    const force = (a, b, onlyRound) => {
      const candRounds = onlyRound != null ? [onlyRound] : sameConf(a, b) ? [3, 4, 5, 6, 7, 8, 9, 10, 11] : [0, 1, 2];
      const met = metCount(); let best = null;
      for (const r of shuffle(candRounds.slice())) { const g = rounds[r];
        const ai = g.findIndex(([x, y]) => x === a || y === a), bi = g.findIndex(([x, y]) => x === b || y === b);
        if (ai < 0 || bi < 0 || ai === bi) continue;
        const x = g[ai][0] === a ? g[ai][1] : g[ai][0], y = g[bi][0] === b ? g[bi][1] : g[bi][0];
        if (x === y) continue;
        if (RV.isMajor(a, x) || RV.isMajor(b, y)) continue;   // never break a major rivalry already pinned to the final week
        let pen = R() * .5;
        if (RV.isRival(a, x) || RV.isRival(b, y) || RV.isRival(x, y)) pen += 2000;   // break none, and don't recreate one elsewhere (duplicate)         // never break another protected pair
        if ((met.get(key(x.i, y.i)) || 0) > 0) pen += 500;             // x-y would be a rematch
        // Keep every school's conference-game count and the guarantee-game
        // count where the draw put them: penalize any swap that changes
        // how many conference / cross-division games the four schools play.
        const confDelta = Math.abs(sameConf(a, b) - sameConf(a, x)) + Math.abs(sameConf(a, b) - sameConf(b, y)) + Math.abs(sameConf(x, y) - sameConf(a, x)) + Math.abs(sameConf(x, y) - sameConf(b, y));
        const guarDelta = Math.abs(((a.division !== b.division) + (x.division !== y.division)) - ((a.division !== x.division) + (b.division !== y.division)));
        pen += confDelta * 400 + guarDelta * 200;
        if (r >= 3 && !sameConf(x, y)) pen += 1000;              // no non-conference donor games in conference rounds
        if (r < 3 && sameConf(x, y)) pen += 1000;               // no conference games in non-conference rounds
        // Oklahoma/Texas play no Big 12 game before Red River (round 3)
        if (earlySEC(a, b, r) || earlySEC(x, y, r)) pen += 10000;
        if (!best || pen < best.pen) best = { r, ai, bi, x, y, pen };
      }
      if (!best) return false;
      const g = rounds[best.r];
      g[best.ai] = R() < .5 ? [a, b] : [b, a];
      g[best.bi] = R() < .5 ? [best.x, best.y] : [best.y, best.x];
      return true;
    };
    // Major rivalries play LAST (owner, Dec 24, 2026): pinned to round 11,
    // which the bye step always lands in week 14. This supersedes the
    // Dec 23 Red River week-6 pin.
    for (const [a, b] of RV.MAJOR_RIVALS) { const A = byName.get(a), B = byName.get(b); if (A && B) force(A, B, 11); }
    const ordered = pairs.filter(p => !RV.isMajor(p[0], p[1])).sort((p, q) => (sameConf(p[0], p[1]) ? 1 : 0) - (sameConf(q[0], q[1]) ? 1 : 0));
    for (let pass = 0; pass < 8; pass++) { let missing = 0;
      for (const [a, b] of ordered) if (!present(a, b)) { missing++; force(a, b); }
      if (!missing) break;
    }
    // A forced pair may duplicate a meeting the random draw already had
    // (Oklahoma-Texas is forced to round 3 regardless). Keep the right
    // occurrence -- round 3 for Red River, conference rounds for
    // same-conference pairs, non-conference rounds otherwise -- and swap
    // the extra meeting away inside its own round.
    for (const [a, b] of pairs) {
      const occ = []; rounds.forEach((g, r) => g.forEach(([x, y], i) => { if ((x === a && y === b) || (x === b && y === a)) occ.push([r, i]); }));
      if (occ.length < 2) continue;
      const keepR = RV.isMajor(a, b) ? 11 : sameConf(a, b) ? occ.find(([r]) => r >= 3)?.[0] : occ.find(([r]) => r < 3)?.[0];
      for (const [r, i] of occ) { if (r === keepR) continue; const g = rounds[r], met = metCount(); let best = null;
        for (let j = 0; j < g.length; j++) { if (j === i) continue; const [x, y] = g[j];
          if (RV.isRival(x, y)) continue;
          for (const cand of [[[a, x], [b, y]], [[a, y], [b, x]]]) {
            if (cand.some(([u, v]) => u === v || RV.isRival(u, v) || earlySEC(u, v, r))) continue;
            const pen = cand.reduce((n, [u, v]) => n + ((met.get(key(u.i, v.i)) || 0) > 0 ? 500 : 0) + (r >= 3 && !sameConf(u, v) ? 1000 : 0), 0) + R();
            if (!best || pen < best.pen) best = { j, cand, pen };
          } }
        if (best) { g[i] = best.cand[0]; g[best.j] = best.cand[1]; }
        else { // three-game rotation fallback: a-b, x-y, p-q -> a-x, b-p, y-q (and permutations)
          outer: for (let j = 0; j < g.length; j++) { if (j === i || RV.isRival(g[j][0], g[j][1])) continue;
            for (let k2 = 0; k2 < g.length; k2++) { if (k2 === i || k2 === j || RV.isRival(g[k2][0], g[k2][1])) continue;
              const [x, y] = g[j], [p, q] = g[k2];
              for (const cand of [[[a, x], [b, p], [y, q]], [[a, x], [b, q], [y, p]], [[a, y], [b, p], [x, q]], [[a, y], [b, q], [x, p]]]) {
                if (cand.some(([u, v]) => u === v || RV.isRival(u, v) || earlySEC(u, v, r))) continue;
                const pen = cand.reduce((n, [u, v]) => n + ((met.get(key(u.i, v.i)) || 0) > 0 ? 500 : 0), 0);
                if (!best || pen < best.pen) best = { j, k2, cand, pen };
                if (!pen) break outer;
              } } }
          if (best) { g[i] = best.cand[0]; g[best.j] = best.cand[1]; g[best.k2] = best.cand[2]; }
        }
      }
    }
  }
  // Notre Dame (owner, Dec 16, 2026): independent, no conference, a schedule of rivals
  // like real life. Force the classic slate every season by swapping opponents.
  { const nd = T.find(t => t.name === 'Notre Dame');
    if (nd && nd.conference === 'Independent') {   // Dec 23, 2026: Notre Dame is in the Big Ten now; the independent slate only applies if it ever is again const CORE = ['USC', 'Navy', 'Stanford'];   // every year, like real life
      const ROTATE = shuffle(['Michigan', 'Michigan State', 'Purdue', 'Boston College', 'Pittsburgh', 'Army', 'Georgia Tech', 'Miami', 'Florida State']);
      const RIVALS = [...CORE, ...ROTATE.slice(0, 4)];   // 7 rivals a year, the rest of the slate rotates
      const has = (a, b) => rounds.some(g => g.some(([x, y]) => (x === a && y === b) || (x === b && y === a)));
      const ndRounds = new Set(); rounds.forEach((g, r) => g.forEach(([a, b]) => { const o = a === nd ? b : b === nd ? a : null; if (o && RIVALS.includes(o.name)) ndRounds.add(r); })); for (const rn of RIVALS) { const rv = T.find(t => t.name === rn); if (!rv || has(nd, rv)) continue;
        let done = false;
        for (let r = 0; r < rounds.length && !done; r++) { if (ndRounds.has(r)) continue; const g = rounds[r];
          const ni = g.findIndex(([x, y]) => x === nd || y === nd), ri = g.findIndex(([x, y]) => x === rv || y === rv);
          if (ni < 0 || ri < 0 || ni === ri) continue;
          const nOpp = g[ni][0] === nd ? g[ni][1] : g[ni][0], rOpp = g[ri][0] === rv ? g[ri][1] : g[ri][0];
          if (has(nd, rv)) continue;
          if (RV.isRival(nd, nOpp) || RV.isRival(rv, rOpp) || earlySEC(nOpp, rOpp, r) || (r >= 3 && nOpp.division !== rOpp.division)) continue;   // never break a protected rivalry for the rotating slate
          g[ni] = R() < .5 ? [nd, rv] : [rv, nd]; g[ri] = R() < .5 ? [nOpp, rOpp] : [rOpp, nOpp]; ndRounds.add(r); done = true; }
      } } }
  // rematch repair: if any pairing repeats, swap opponents inside that round
  for (let pass = 0; pass < 60; pass++) {
    const seen = new Set(); let fixed = false;
    // which occurrence of each protected pair is the keeper (round 3 for
    // Red River, conference rounds for same-conference, else non-conference)
    const keep = new Set(), occ = new Map();
    rounds.forEach((g, r) => g.forEach(game => { if (!RV.isRival(game[0], game[1])) return;
      const k = key(game[0].i, game[1].i); if (!occ.has(k)) occ.set(k, []); occ.get(k).push([r, game]); }));
    for (const list of occ.values()) { const [r0, g0] = list[0];
      const sameC = g0[0].division === g0[1].division && g0[0].conference === g0[1].conference && g0[0].conference !== 'Independent';
      const ou = [g0[0].name, g0[1].name].sort().join('|') === 'Oklahoma|Texas';
      const pick = RV.isMajor(g0[0], g0[1]) ? list.find(([r]) => r === 11) : sameC ? list.find(([r]) => r >= 3) : list.find(([r]) => r < 3);
      keep.add((pick || list[0])[1]); }
    for (const [r, g] of rounds.entries()) for (let i = 0; i < g.length; i++) {
      const [h, a] = g[i], k = key(h.i, a.i);
      if (!seen.has(k) && !(RV.isRival(h, a) && !keep.has(g[i]))) { seen.add(k); continue; }
      if (RV.isRival(h, a) && keep.has(g[i])) continue;   // protected keeper stays; duplicate elsewhere gets repaired
      for (let j = 0; j < g.length && !fixed; j++) { if (j === i) continue; const [x, y] = g[j];
        if (RV.isRival(x, y)) continue;   // don't break a protected pair to fix a rematch
        for (const cand of [[[h, x], [a, y]], [[h, y], [a, x]]]) {
          if (cand.some(([u, v]) => u === v || RV.isRival(u, v) || earlySEC(u, v, r) || (r >= 3 && u.division !== v.division) || seen.has(key(u.i, v.i)))) continue;
          g[i] = cand[0]; g[j] = cand[1]; fixed = true; break;
        } }
      if (fixed) break;
    }
    if (!fixed) break;
  }
  repairSchedule(rounds, T, { iters: opts.repairIters != null ? opts.repairIters : 14000 });   // conference counts / rematches / home counts, rivalries protected
  balanceHome(rounds, T);
  if (!byes) return rounds;
  // bye weeks (owner, Dec 12, 2026: "bye week for injury reasons... check it up and make it correct"): like real FBS,
  // 12 games in 14 weeks, so every team gets two byes, spread through the middle of the season by conference.
  const PAIRS = [[3, 7], [4, 8], [5, 9], [6, 10]], grp = new Map();
  { const cs = shuffle(Object.keys(conf).sort()); cs.forEach((c, k) => { for (const x of conf[c]) grp.set(x, PAIRS[k % 4]); }); }
  // Red River (owner, Dec 23, 2026): Oklahoma and Texas take both byes in
  // weeks 4-5, so their round-3 meeting (first conference round, forced
  // above) lands in week 6 as both schools' Big 12 opener, every year --
  // with 3 non-conference games in weeks 1-3, both byes have to come before
  // week 6. Their bye weeks are reserved so no shifted game fills them, and
  // no other Oklahoma/Texas game may shift into week 6.
  const redRiver = T.filter(t => t.name === 'Oklahoma' || t.name === 'Texas');
  for (const t of redRiver) grp.set(t, [3, 8]);   // Dec 24: byes weeks 4 and 10 (spread, never stacked); round 11 Red River -> week 14, last
  const at = (x, r) => { const [b1, b2] = grp.get(x); return r + (r >= b1) + (r >= b2); };
  // Assign weeks with Oklahoma/Texas games locked first (their only free weeks
  // are the two byes, so a shifted opponent game would double-book them);
  // retry shuffled orders and keep the assignment with no double-booked week.
  const allGames = []; rounds.forEach((g, r) => g.forEach(([a, b]) => allGames.push({ a, b, r })));
  let bestOut = null, bestBad = 1e9;
  for (let attempt = 0; attempt < 24 && bestBad > 0; attempt++) {
    const out = Array.from({ length: 14 }, () => []), busy = new Map(T.map(x => [x, new Set()]));
    for (const t of redRiver) { busy.get(t).add(3); busy.get(t).add(9); }   // reserved bye weeks 4 and 10 (indices)
    const ordered = [...allGames.filter(g => RV.isMajor(g.a, g.b)),
                     ...allGames.filter(g => !RV.isMajor(g.a, g.b) && (redRiver.includes(g.a) || redRiver.includes(g.b))),
                     ...allGames.filter(g => !RV.isMajor(g.a, g.b) && !redRiver.includes(g.a) && !redRiver.includes(g.b))];   // major rivalries locked into week 14 first, then OU/Texas, then the rest
    let bad = 0;
    for (const { a, b, r } of ordered) { let w = Math.max(at(a, r), at(b, r));
      if (busy.get(a).has(w) || busy.get(b).has(w)) { let best = -1; for (let k = r; k < 14; k++) { if (busy.get(a).has(k) || busy.get(b).has(k)) continue;   // shifted games stay in/after their round window
          if (RV.isMajor(a, b) && k !== 13) continue;   // major rivalries stay in the final week
          if (best < 0 || Math.abs(k - w) < Math.abs(best - w)) best = k; } if (best >= 0) w = best; else bad++; }
      busy.get(a).add(w); busy.get(b).add(w); out[w].push([a, b]); }
    if (bad < bestBad) { bestBad = bad; bestOut = out; }
  }
  return bestOut;
}

// Perfection 2.0 (owner Dec 24, 2026): every FBS conference is even-sized
// now (10-18), so 9 conference games for EVERYBODY is mathematically on --
// no odd-league 8-game team. One draw's repair can still strand a pair at 8
// (cross-conference major rivalries in the final week steal a conference
// slot), so draw a few slates and keep the best-scoring one; a perfect
// slate exits immediately. Runs in the GitHub runner / Day 6 setup only.
function schedule(T, byes, opts = {}) {
  const tries = opts.tries || 6;
  let best = null, bestScore = 1e18;
  for (let k = 0; k < tries; k++) {
    const rounds = scheduleOnce(T, byes, opts);
    const byName = new Map(T.map(t => [t.name, t])), key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
    const seen = new Map(), conf = new Map(T.map(t => [t, 0])), home = new Map(T.map(t => [t, 0]));
    const isConf = (h, a) => h.division === a.division && h.conference === a.conference && h.conference !== 'Independent';
    for (const g of rounds) for (const [h, a] of g) {
      seen.set(key(h.i, a.i), (seen.get(key(h.i, a.i)) || 0) + 1); home.set(h, home.get(h) + 1);
      if (isConf(h, a)) { conf.set(h, conf.get(h) + 1); conf.set(a, conf.get(a) + 1); } }
    let score = 0;
    for (const t of T) if (t.division === 'FBS') score += Math.abs(conf.get(t) - 9) * 400;
    for (const v of seen.values()) if (v > 1) score += (v - 1) * 5000;
    for (const [a, b] of RV.RIVALS) { const A = byName.get(a), B = byName.get(b);
      if (A && B && !seen.has(key(A.i, B.i))) score += 5000; }
    const finalWk = rounds.length - 1;
    for (const [a, b] of RV.MAJOR_RIVALS) { const A = byName.get(a), B = byName.get(b); if (!A || !B) continue;
      const w = rounds.findIndex(g => g.some(([h, x]) => (h === A && x === B) || (h === B && x === A)));
      if (w !== finalWk) score += 20000; }
    for (const t of T) { let prev = false;
      for (const g of rounds) { const bye = !g.some(([h, a]) => h === t || a === t);
        if (bye && prev) score += 20000; prev = bye; }
      const n = home.get(t); if (n < 5 || n > 7) score += 100; }
    if (score < bestScore) { bestScore = score; best = rounds; }
    if (!bestScore) break;
  }
  return best;
}

// ---------- rankings: record + strength of schedule + margin, iterated ----------
function rank(T) {
  let pw = new Map(T.map(t => [t, 0]));
  for (let it = 0; it < 30; it++) {
    const n = new Map();
    for (const t of T) { let s = 0; for (const g of t.games) { const opp = pw.get(g.opp) || 0, m = Math.max(-21, Math.min(21, g.us - g.them)); s += (g.us > g.them ? 1 : -1) * 6 + m * .25 + opp; } n.set(t, t.games.length ? s / t.games.length + (t.division === 'FBS' ? 0 : -8) : 0); }
    const avg = [...n.values()].reduce((a, b) => a + b, 0) / T.length; for (const t of T) n.set(t, n.get(t) - avg); pw = n;
  }
  for (const t of T) t.power = pw.get(t);
  return T.slice().sort((a, b) => b.power - a.power);
}

function play(home, away, opts = {}) {
  for (const t of [home, away]) { t.bonus = P.staffBonus(t.staff);
    if (t.install) { for (const side of ['off', 'def']) if (t.install[side] > 0) { t.bonus[side] -= 1.5 * t.install[side] / 8; t.install[side]--; } }   // installing a new system costs early in the year
  }
  const att = opts.neutral ? 0 : P.gameAttendance(home, { w: home.w, l: home.l }, away);
  const g = SIM.playGame(home, away, { ...opts, att, seats: home.seats }), [a, b] = g.score;   // crowd feeds home field (Dec 30)
  // broadcast tier (owner, Dec 16, 2026): national / regional / local / streaming,
  // by the matchup. Exposure is recruiting currency: kids see you on TV.
  const confTv = t => Math.min(2, ((t.tvAvg || t.tv) || 0) / 40e6);   // strong conferences live on bigger windows -- pool average, not the school's own brand share (no double-count)
  const tvScore = home.stars + away.stars + (home.w + away.w) * .35 + (home.division === 'FBS' && away.division === 'FBS' ? 1.5 : 0) + (opts.neutral ? 1 : 0) + confTv(home) + confTv(away);
  const tv = tvScore >= 12.5 ? 'National' : tvScore >= 9.5 ? 'Regional' : tvScore >= 6.5 ? 'Local' : 'Streaming';
  const tvPts = { National: 10, Regional: 5, Local: 2, Streaming: .5 }[tv];
  home.tvExp = (home.tvExp || 0) * .82 + tvPts * (a > b ? 1.25 : 1);
  away.tvExp = (away.tvExp || 0) * .82 + tvPts * (b > a ? 1.25 : 1);
  // networks, legally distinct (owner, Dec 16, 2026): ESPNN, ESPNN2, Box, ABZ, conference TV
  const confNet = c => ({ 'Dixie Conference': 'Dixie TV', 'Midwest Conference': 'Midwest TV', 'Old Atlantic Conference': 'Old Atlantic TV', 'Heartland Conference': 'Heartland TV', 'Great Lakes Conference': 'Great Lakes TV', 'Liberty Conference': 'Liberty TV', 'Gulf South Conference': 'Gulf South TV', 'Rocky Mountain Conference': 'Rocky Mountain TV', 'Atlantic South Conference': 'Atlantic South TV', 'Pacific Coast Conference': 'Pacific Coast TV' })[c] || 'Local TV';   // Perfection 2.0 names (owner Dec 24)
  const pickNet = (arr) => arr[Math.abs([...(home.name + away.name)].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7)) % arr.length];
  const net = tv === 'National' ? pickNet(['ESPNN', 'ABZ', 'Box'])
    : tv === 'Regional' ? pickNet(['ESPNN2', confNet(home.conference), 'Box Sports'])
    : tv === 'Local' ? confNet(home.conference) : 'Stream+';
  home.tvLast = away.tvLast = tv + ' · ' + net;
  const rec = (t, us, them, opp, h) => { t.games.push({ opp, us, them, h, att, tv, net, oplan: t.oplan || 'Balanced', dplan: t.dplan || 'Balanced' }); if (us > them) t.w++; else t.l++; };
  rec(home, a, b, away, !opts.neutral); rec(away, b, a, home, false);
  if (!opts.neutral) { home.att.push(att); const pr = P.PR(home); home.ticketRev = (home.ticketRev || 0) + att * pr.ticket; home.concRev = (home.concRev || 0) + att * (pr.conc + pr.park); }
  // season stats: team totals, player lines, head coach records
  const ST = g.st;
  [home, away].forEach((t, i) => {
    const s = t.ts = t.ts || { g: 0, pf: 0, pa: 0, yds: 0, ya: 0, py: 0, ry: 0, pya: 0, rya: 0, to: 0, tk: 0, sk: 0 }, o = ST[1 - i], m = ST[i];
    s.g++; s.pf += m.pts; s.pa += o.pts; s.yds += m.yds; s.ya += o.yds; s.py += m.passY; s.ry += m.rushY; s.pya += o.passY; s.rya += o.rushY; s.to += m.int + m.fumL; s.tk += o.int + o.fumL; s.sk += o.sacks;
    const hc = t.staff && t.staff.HC; if (hc) { const won = i === 0 ? a > b : b > a; hc.sw = (hc.sw || 0) + (won ? 1 : 0); hc.sl = (hc.sl || 0) + (won ? 0 : 1); hc.cw = (hc.cw || 0) + (won ? 1 : 0); hc.cl = (hc.cl || 0) + (won ? 0 : 1); }
  });
  if (g.players) for (const [p, x] of g.players) { if (!p || !x) continue; const s = p.ss = p.ss || {}; for (const k in x) if (typeof x[k] === 'number') s[k] = ['fgLong','passLong','rushLong','recLong'].includes(k) ? Math.max(s[k] || 0, x[k]) : (s[k] || 0) + x[k]; s.gp = (s.gp || 0) + 1; }
  // play well, get a little better; play badly, get a little worse (owner, Dec 12, 2026)
  if (g.players) for (const [p, x] of g.players) { if (!p || !x) continue;
    let good = false, bad = false;
    if (p.pos === 'QB' && (x.att || 0) >= 10) { const v = (x.py || 0) / 25 + (x.ptd || 0) * 4 - (x.int || 0) * 4 + (x.ry || 0) / 10 + (x.rtd || 0) * 6; good = v >= 22; bad = v < 5 || (x.int || 0) >= 3; }
    else if (p.pos === 'RB' && (x.car || 0) >= 8) { const y = (x.ry || 0) + (x.recy || 0), td = (x.rtd || 0) + (x.rectd || 0); good = y >= 130 || td >= 2; bad = (x.ry || 0) / x.car < 2.8 && td === 0; }
    else if ((p.pos === 'WR' || p.pos === 'TE') && (x.rec || 0) >= 1) { good = (x.recy || 0) >= (p.pos === 'TE' ? 100 : 120) || (x.rectd || 0) >= 2; }
    else if (['DE', 'DT', 'LB', 'CB', 'S'].includes(p.pos)) { good = (x.sk || 0) >= 2 || ((x.sk || 0) >= 1 && (x.tfl || 0) >= 1) || (x.defint || 0) >= 1 || (x.tk || 0) >= 14 || (x.tfl || 0) >= 3 || (x.pbu || 0) >= 3;
      // Dec 22 progression audit: DL/DB starters were losing ~0.5 ovr a season just for quiet
      // box scores (a DT can play well with 1 tackle). Only a true no-show counts against them.
      bad = (p.pos === 'LB' ? (x.tk || 0) <= 1 : !(x.tk || 0)) && !(x.sk || x.defint || x.tfl || x.pbu); }
    else if (p.pos === 'OL') { good = (x.pan || 0) >= 5 && !(x.ska || 0); bad = (x.ska || 0) >= 2; }
    else if (p.pos === 'K' && (x.fga || 0) >= 3) { good = x.fgm === x.fga; bad = (x.fga - x.fgm) >= 2; }
    const ceil = p.sb ? 99 : p.hg ? 96 : { 5: 99, 4: 96, 3: 92, 2: 88, 1: 84 }[p.stars] || 88;   // in-season growth respects the same talent ceiling as the offseason (hidden gems: Bradford 99, the other four 96)
    if (good && p.ovr < ceil && (p.devSeason || 0) < 2 && R() < (p.sb ? .35 : p.hg ? .3 : .2)) { p.ovr++; p.devSeason = (p.devSeason || 0) + 1; p.hot = (p.hot || 0) + 1; }
    else if (bad && p.ovr > 40 && (p.devSeason || 0) > -2 && R() < (p.yr === 'SR' ? .18 : .12)) { p.ovr--; p.devSeason = (p.devSeason || 0) - 1; p.hot = (p.hot || 0) - 1; } }
  for (const t of [home, away]) for (const p of t.roster) if (p.inj > 0 && !g.injuries.some(s => s.startsWith(p.name))) p.inj--; // a week passes
  return { home, away, score: g.score, att, g };
}

// ---------- playoff: 24 teams, seeds 1-8 get a bye; day 1 9-24, day 2 R16, day 4 QF, day 6 SF, day 7 final ----------
function playoff(ranked, label, log) {
  const seeds = ranked.slice(0, 24); seeds.forEach((t, i) => { t.seed = i + 1; t.inPlayoff = 1; t.playoffWins = 0; });
  const win = (a, b, day, round, neutral) => { const r = play(a, b, { neutral }); const w = r.score[0] > r.score[1] ? a : b; w.playoffWins++; log.push(`${label} ${round} (day ${day}): #${a.seed} ${a.name} ${r.score[0]}, #${b.seed} ${b.name} ${r.score[1]}${neutral ? '' : ` (${r.att.toLocaleString()} at ${a.stadium})`}`); return w; };
  const r1 = []; for (let s = 9; s <= 16; s++) r1.push(win(seeds[s - 1], seeds[32 - s], 1, 'First round', false));
  const r16 = []; for (let s = 1; s <= 8; s++) r16.push(win(seeds[s - 1], r1[8 - s], 2, 'Round of 16', false));
  const qf = []; for (let i = 0; i < 4; i++) qf.push(win(r16[i], r16[7 - i], 4, 'Quarterfinal', true));
  const sf = [win(qf[0], qf[3], 6, 'Semifinal', true), win(qf[1], qf[2], 6, 'Semifinal', true)];
  return win(sf[0], sf[1], 7, 'NATIONAL CHAMPIONSHIP', true);
}
const BOWLS = ['Rosewood', 'Sugarcane', 'Tangerine', 'Cotton Gin', 'Peachtree', 'Sombrero', 'Orange Grove', 'Swamp', 'Riverwalk', 'Mistletoe', 'Sunburst', 'Freedom Bell', 'Neon Jackpot', 'Honky Tonk', 'Big Apple', 'Lone Star', 'Mayo Jar', 'Stars and Stripes', 'Iron City', 'Bayou Bash', 'Anchors Aweigh', 'Magnolia', 'Seashell', 'Green Chile', 'Aloha', 'Spud', 'Prairie Dog', 'Hollywood', 'Boardwalk', 'Hope', 'Gridiron Grits', 'Bluegrass', 'Desert Mirage', 'Snowcap', 'Crab Pot', 'Pinstripe Pines', 'Motor City', 'Cactus Flower', 'Liberty Bell', 'Independence Day', 'Gaslight', 'Birmingham Steel', 'Camellia Bloom', 'Bison Stampede', 'Sooner Schooner', 'Bayou Lantern', 'High Plains', 'Golden Grain'];
// Bowl pairing (owner Dec 19): avoid same-conference matchups and rematches as much as possible,
// keep matchups close in rank. Greedy + swap repair; penalty dominates rank distance.
function pairBowls(eligIn) {
  const elig = eligIn.slice(0, BOWLS.length * 2 - (eligIn.length % 2));
  const played = t => new Set((t.games || []).map(g => g.opp && (g.opp.i != null ? g.opp.i : g.opp.id)));
  const seen = new Map(elig.map(t => [t, played(t)]));
  const pen = (a, b) => (a.conference && a.conference === b.conference ? 1000 : 0) + (seen.get(a).has(b.i != null ? b.i : b.id) ? 1000 : 0);
  const pool = elig.slice(), pairs = [];
  while (pool.length > 1) { const a = pool.shift(); let bi = 0, bc = 1e18;
    pool.forEach((b, i) => { const c = pen(a, b) + i; if (c < bc) { bc = c; bi = i; } });
    pairs.push([a, pool.splice(bi, 1)[0]]); }
  for (let pass = 0; pass < 3; pass++) { let better = false;
    for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++) {
      const cur = pen(pairs[i][0], pairs[i][1]) + pen(pairs[j][0], pairs[j][1]); if (!cur) continue;
      for (const swap of [[pairs[i][0], pairs[j][0]], [pairs[i][1], pairs[j][1]]]) {
        const alt = pen(swap[0], pairs[j][1]) + pen(swap[1], pairs[i][1]);
        const alt2 = pen(pairs[i][0], pairs[j][1]) + pen(pairs[j][0], pairs[i][1]);
        if (Math.min(alt, alt2) < cur) { const x = pairs[i][1]; pairs[i][1] = pairs[j][1]; pairs[j][1] = x; better = true; break; } } }
    if (!better) break; }
  return pairs.flat();
}
function bowls(ranked, log) {
  const elig = pairBowls(ranked.filter(t => !t.inPlayoff && t.w >= 6).concat(ranked.filter(t => !t.inPlayoff && t.w === 5)));
  for (let i = 0; i + 1 < elig.length && i / 2 < BOWLS.length; i += 2) { const a = elig[i], b = elig[i + 1]; a.bowl = b.bowl = 1; const r = play(a, b, { neutral: 1 }); log.push(`${BOWLS[i / 2]} Bowl: ${a.name} ${r.score[0]}, ${b.name} ${r.score[1]}`); }
}

function runSeason(T, { log = [], human = null } = {}) {
  for (const t of T) { t.w = 0; t.l = 0; t.games = []; t.att = []; t.inPlayoff = 0; t.playoffWins = 0; t.bowl = 0; t.seed = 0; }
  const rounds = schedule(T), cls = RC.makeClass(T);
  rounds.forEach((games, r) => { for (const [h, a] of games) play(h, a); RC.recruitDay(T, cls, r, human, log); if (r % 3 === 2) log.push(`-- end of week ${(r + 1) / 3}`); });
  const all = rank(T), fbs = all.filter(t => t.division === 'FBS'), fcs = all.filter(t => t.division === 'FCS');
  const poll = fbs.slice(0, 25).map((t, i) => `${i + 1}. ${t.name} ${t.w}-${t.l}`);
  const champ = playoff(fbs, 'FBS', log), fcsChamp = playoff(fcs, 'FCS', log);
  bowls(fbs, log);
  RC.signingDay(T, cls, log);
  const classes = RC.classRank(T);
  // money and program growth
  { const pe = T.map(t => ({ t, s: { inPlayoff: t.inPlayoff, playoffWins: t.playoffWins, bowl: t.bowl, season: 1 } })); P.postPool(pe); const pp = new Map(pe.map(e => [e.t, e.pay]));
    for (const t of T) { const s = { home: t.att.length, att: t.att, wins: t.w, losses: t.l, inPlayoff: t.inPlayoff, playoffWins: t.playoffWins, bowl: t.bowl, postPay: pp.get(t) }; t.books = P.seasonBooks(t, s); t.growth = P.endSeason(t, s, t.books); } }
  return { poll, champ, fcsChamp, log, fbs, fcs, cls, classes };
}
// ---------- offseason: seniors leave, everyone else gets better, a new class signs (until real recruiting is built) ----------
const MIXR = { 1: [.35, .45, .2, 0, 0], 2: [.15, .45, .35, .05, 0], 3: [.03, .3, .5, .16, .01], 4: [0, .12, .5, .33, .05], 5: [0, .04, .36, .48, .12], 6: [0, .01, .2, .54, .25] };
const YRS = ['FR', 'SO', 'JR', 'SR'];
function offseason(T, skipPortal) {
  for (const t of T) {
    // Dec 22 progression audit: coaching still matters, but the old curve let elite staffs add
    // ~2.5 ovr/yr more than weak ones, widening the blue-blood gap every offseason. Compressed.
    const devB = Math.max(-1, Math.min(1.2, (t.staff.HC.develop - 65) / 30 + (t.staff.SC ? (t.staff.SC.ovr - 65) / 22 : 0)));
    t.roster = t.roster.filter(p => p.yr !== 'SR' || p.rs);   // SR redshirt (Bobby FR-SR rule) returns for his extra year
    for (const p of t.roster) { const wasRs = p.rs; if (p.rs) { p.rs = 0; p.redshirted = 1; p.ovr += 1; } else p.yr = YRS[YRS.indexOf(p.yr) + 1];
      // offseason development varies like real life: most gain a little, a few break out, some stall;
      // younger players gain more, and every player has a ceiling tied to his talent (stars).
      // Audit: the old roll gave 15% of freshmen +7 or more (some +12). Same average (~+3.2),
      // far fewer absurd jumps: a true breakout is now ~2-4% of a class, not one in seven.
      const mind = RS.traits(p).mind;
      const ceil = p.sb ? 99 : p.hg ? 96 : ({ 5: 99, 4: 96, 3: 92, 2: 88, 1: 84 }[p.stars] || 88) + (mind === 'Raw' ? 2 : 0);   // hidden gems: low-star label, star ceiling (Bradford 99, the other four 96)
      let ageF = { SO: 1.15, JR: 1, SR: .7 }[p.yr] || 1;
      if (p.pos === 'RB' && p.yr === 'SR') ageF = .45;                       // backs peak early
      if ((p.pos === 'OL' || p.pos === 'DT') && p.yr === 'SO') ageF = 1.25; // linemen take longer, then jump
      const roll = R();
      let gain = (roll < .04 ? 6 + R() * 2 : roll < .24 ? 4 + R() * 1.5 : roll < .72 ? 2.2 + R() * 1.8 : roll < .92 ? .5 + R() * 1.5 : -R() * 1.5) * ageF + devB * .7;
      // playing time teaches: starters gain a little extra, kids who never saw the field gain less
      // (redshirts exempt -- practice year is the point). Before, bench players out-gained starters.
      const gp = (p.ss && p.ss.gp) || 0;
      if (!wasRs) gain += gp >= 8 ? .45 : gp >= 4 ? .2 : gp === 0 ? -.55 : 0;
      // diminishing returns near the top: a 90 ovr junior does not gain like a 65 ovr freshman
      gain *= p.ovr >= 88 ? .6 : p.ovr >= 84 ? .75 : p.ovr >= 80 ? .88 : p.ovr >= 75 ? .95 : p.ovr < 60 ? 1.08 : 1;
      gain += Math.min(5, (t.grit && t.grit.lvl) || 0) * (p.ovr < 80 ? .12 : .06);   // Boise Blueprint: development program (max +.6/yr, less near the top)
      if (p.sb) gain += wasRs || p.yr === 'SO' ? 5 : p.yr === 'JR' ? 4 : 2;   // Sam Bradford arc: redshirt/bench year, then he explodes -- 3-star to Heisman race by junior year if he plays
      else if (p.hg) gain += wasRs || p.yr === 'SO' ? 3 : p.yr === 'JR' ? 3 : 1;   // the other four gems: same story, gentler arc -- overlooked kid becomes a star by junior/senior year, not a superstar overnight
      if (mind === 'Gym rat') gain += .8; else if (mind === 'Raw') gain += .6; else if (mind === 'Polished') gain -= .4;
      else if (mind === 'Inconsistent') gain += (R() - .5) * 2;
      else if (mind === 'Late bloomer') gain += (p.yr === 'JR' || p.yr === 'SR') ? .6 : -.3;
      p.noPost = 0; p.ovr = Math.max(40, Math.min(ceil, Math.round(p.ovr + gain))); if (p.run) p.run = Math.min(ceil, p.run + 1); p.inj = 0; }
    for (const r of t.signed || []) t.roster.push(RC.toPlayer(r, t));
    t.signed = [];
  }
  offseason.portal = skipPortal ? 0 : RC.portal(T, offseason.log = []);
  for (const t of T) {
    for (const pos in RS.POS) while (t.roster.filter(p => p.pos === pos).length < RS.POS[pos][0]) { const f = RS.makePlayer(R, pos, R() < .85 ? 1 : 2, 0); f.walkon = 1; t.roster.push(f); } // walk-ons fill any hole: true freshmen, no class-year overall bonus
  }
  RC.trimRoster(T, 85, offseason.log);   // Dec 22 audit: hard cap 85, weakest excess cut to portal pool
}
module.exports = { BOWLS, play, playoff, bowls, pairBowls, offseason, setup, schedule, balanceHome, repairSchedule, rescheduleRemaining, runSeason, rank, seed };
