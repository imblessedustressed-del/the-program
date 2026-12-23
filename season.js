// A full season: staffs, schedule (12 games, 3 a week), rankings, 24-team playoffs (FBS and FCS), bowls, money.
'use strict';
const SIM = require('./sim'), RS = require('./roster'), P = require('./program'), RC = require('./recruit');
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
    const p = P.newProgram(s), lvl = 38 + s.stars * 9 + (R() - .5) * 10;
    for (const r of ['HC', 'OC', 'DC', 'RC', 'SC', 'ST']) P.hire(p, take(r, lvl));
    p.off = p.staff.OC.off; p.def = p.staff.DC.def;
    p.oplan = R() < .5 ? 'Balanced' : OP[Math.floor(R() * OP.length)]; p.dplan = R() < .5 ? 'Balanced' : DP[Math.floor(R() * DP.length)];
    const stp = SIM.OFF[p.off].tempo; p.tempo = stp <= 22 ? 'Blistering (no huddle)' : stp <= 24 ? 'Fast' : stp >= 32 ? 'Slow (eat the clock)' : 'Traditional huddle';
    p.roster = RS.makeRoster(R, s.stars); p.abbr = s.school; p.name = s.school;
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
// ---------- schedule: 4 non-conference games, then 8 conference games max (owner, Dec 17, 2026) (fewer in small leagues) ----------
function schedule(T, byes) {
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
    if (r < 4) { // non-conference: mostly your own division, plus real guarantee games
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
      const rr = CIR[c] || (CIR[c] = circle(conf[c])), slot = rr[r - 4];
      if (!slot) { spare.push(...conf[c]); continue; }   // small league: played everyone, fill with a non-conference game
      const ok = slot && slot.g.every(([a, b]) => !met.has(key(a.i, b.i)));
      const res = ok ? (slot.g.forEach(([a, b]) => met.add(key(a.i, b.i))), { g: slot.g.map(([a, b]) => R() < .5 ? [a, b] : [b, a]), bye: slot.bye }) : pairUp(conf[c], () => true);
      games.push(...res.g); spare.push(...res.bye); }
    games.push(...pairUp(spare, (a, b) => a.division === b.division && a.conference !== b.conference).g);
    rounds.push(games);
  }
  // Notre Dame (owner, Dec 16, 2026): independent, no conference, a schedule of rivals
  // like real life. Force the classic slate every season by swapping opponents.
  { const nd = T.find(t => t.name === 'Notre Dame');
    if (nd) { const CORE = ['USC', 'Navy', 'Stanford'];   // every year, like real life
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
          g[ni] = R() < .5 ? [nd, rv] : [rv, nd]; g[ri] = R() < .5 ? [nOpp, rOpp] : [rOpp, nOpp]; ndRounds.add(r); done = true; }
      } } }
  // rematch repair: if any pairing repeats, swap opponents inside that round
  for (let pass = 0; pass < 60; pass++) {
    const seen = new Set(); let fixed = false;
    for (const g of rounds) for (let i = 0; i < g.length; i++) {
      const [h, a] = g[i], k = key(h.i, a.i);
      if (!seen.has(k)) { seen.add(k); continue; }
      for (let j = 0; j < g.length && !fixed; j++) { if (j === i) continue; const [x, y] = g[j];
        for (const cand of [[[h, x], [a, y]], [[h, y], [a, x]]]) {
          if (cand.some(([u, v]) => u === v || seen.has(key(u.i, v.i)))) continue;
          g[i] = cand[0]; g[j] = cand[1]; fixed = true; break;
        } }
      if (fixed) break;
    }
    if (!fixed) break;
  }
  balanceHome(rounds, T);
  if (!byes) return rounds;
  // bye weeks (owner, Dec 12, 2026: "bye week for injury reasons... check it up and make it correct"): like real FBS,
  // 12 games in 14 weeks, so every team gets two byes, spread through the middle of the season by conference.
  const PAIRS = [[3, 7], [4, 8], [5, 9], [6, 10]], grp = new Map();
  { const cs = shuffle(Object.keys(conf).sort()); cs.forEach((c, k) => { for (const x of conf[c]) grp.set(x, PAIRS[k % 4]); }); }
  const out = Array.from({ length: 14 }, () => []), busy = new Map(T.map(x => [x, new Set()])), at = (x, r) => { const [b1, b2] = grp.get(x); return r + (r >= b1) + (r >= b2); };
  rounds.forEach((g, r) => g.forEach(([a, b]) => { let w = Math.max(at(a, r), at(b, r));
    if (busy.get(a).has(w) || busy.get(b).has(w)) { let best = -1; for (let k = 0; k < 14; k++) if (!busy.get(a).has(k) && !busy.get(b).has(k) && (best < 0 || Math.abs(k - w) < Math.abs(best - w))) best = k; if (best >= 0) w = best; }
    busy.get(a).add(w); busy.get(b).add(w); out[w].push([a, b]); }));
  return out;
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
  const g = SIM.playGame(home, away, opts), [a, b] = g.score;
  // broadcast tier (owner, Dec 16, 2026): national / regional / local / streaming,
  // by the matchup. Exposure is recruiting currency: kids see you on TV.
  const confTv = t => Math.min(2, (t.tv || 0) / 40e6);   // strong conferences live on bigger windows
  const tvScore = home.stars + away.stars + (home.w + away.w) * .35 + (home.division === 'FBS' && away.division === 'FBS' ? 1.5 : 0) + (opts.neutral ? 1 : 0) + confTv(home) + confTv(away);
  const tv = tvScore >= 12.5 ? 'National' : tvScore >= 9.5 ? 'Regional' : tvScore >= 6.5 ? 'Local' : 'Streaming';
  const tvPts = { National: 10, Regional: 5, Local: 2, Streaming: .5 }[tv];
  home.tvExp = (home.tvExp || 0) * .82 + tvPts * (a > b ? 1.25 : 1);
  away.tvExp = (away.tvExp || 0) * .82 + tvPts * (b > a ? 1.25 : 1);
  // networks, legally distinct (owner, Dec 16, 2026): ESPNN, ESPNN2, Box, ABZ, conference TV
  const confNet = c => ({ 'Big Ten': 'Big 10 TV', 'SEC': 'SEC TV', 'ACC': 'ACC TV', 'Big 12': 'Big 12 TV', 'Pac-12': 'Pac TV', 'American': 'American TV', 'Mountain West': 'Mountain TV', 'Sun Belt': 'Sun Belt TV', 'MAC': 'MAC TV', 'CUSA': 'CUSA TV' })[c] || 'Local TV';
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
  for (const t of T) { const s = { home: t.att.length, att: t.att, wins: t.w, losses: t.l, inPlayoff: t.inPlayoff, playoffWins: t.playoffWins, bowl: t.bowl }; t.books = P.seasonBooks(t, s); t.growth = P.endSeason(t, s, t.books); }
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
    for (const r of t.signed || []) t.roster.push(RC.toPlayer(r));
    t.signed = [];
  }
  offseason.portal = skipPortal ? 0 : RC.portal(T, offseason.log = []);
  for (const t of T) {
    for (const pos in RS.POS) while (t.roster.filter(p => p.pos === pos).length < RS.POS[pos][0]) { const f = RS.makePlayer(R, pos, R() < .85 ? 1 : 2, 0); f.walkon = 1; t.roster.push(f); } // walk-ons fill any hole: true freshmen, no class-year overall bonus
  }
  RC.trimRoster(T, 85, offseason.log);   // Dec 22 audit: hard cap 85, weakest excess cut to portal pool
}
module.exports = { BOWLS, play, playoff, bowls, pairBowls, offseason, setup, schedule, balanceHome, runSeason, rank, seed };
