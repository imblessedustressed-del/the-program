// A full season: staffs, schedule (12 games, 3 a week), rankings, 24-team playoffs (FBS and FCS), bowls, money.
'use strict';
const SIM = require('./sim'), RS = require('./roster'), P = require('./program');
let x = 1; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const seed = v => { x = v; SIM.setSeed(v); P.setSeed(v + 7); };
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
    for (const r of ['HC', 'OC', 'DC', 'RC']) P.hire(p, take(r, lvl));
    p.off = p.staff.OC.off; p.def = p.staff.DC.def;
    p.oplan = R() < .5 ? 'Balanced' : OP[Math.floor(R() * OP.length)]; p.dplan = R() < .5 ? 'Balanced' : DP[Math.floor(R() * DP.length)];
    p.roster = RS.makeRoster(R, s.stars); p.abbr = s.school; p.name = s.school;
    return p;
  });
}

// ---------- schedule: 3 non-conference games, then 9 conference games (fewer in small leagues) ----------
function schedule(T) {
  const rounds = [], met = new Set(), key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  const pairUp = (list, ok) => { // greedy pairing of a shuffled list
    const g = [], left = shuffle(list.slice());
    while (left.length > 1) { const a = left.shift(); let j = left.findIndex(b => ok(a, b) && !met.has(key(a.i, b.i))); if (j < 0) j = left.findIndex(b => !met.has(key(a.i, b.i))); if (j < 0) j = 0; const b = left.splice(j, 1)[0]; met.add(key(a.i, b.i)); g.push(R() < .5 ? [a, b] : [b, a]); }
    return { g, bye: left };
  };
  T.forEach((t, i) => t.i = i);
  const conf = {}; for (const t of T) (conf[t.division + t.conference] = conf[t.division + t.conference] || []).push(t);
  for (let r = 0; r < 12; r++) {
    let games = [], spare = [];
    if (r < 3) { // non-conference: mostly your own division, FBS sometimes buys an FCS game
      for (const d of ['FBS', 'FCS']) { const res = pairUp(T.filter(t => t.division === d), (a, b) => a.conference !== b.conference); games.push(...res.g); spare.push(...res.bye); }
    } else for (const c in conf) { const ind = conf[c][0].conference === 'Independent'; const res = ind ? { g: [], bye: conf[c] } : pairUp(conf[c], () => true); games.push(...res.g); spare.push(...res.bye); }
    games.push(...pairUp(spare, (a, b) => a.division === b.division).g);
    rounds.push(games);
  }
  return rounds;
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
  for (const t of [home, away]) t.bonus = P.staffBonus(t.staff);
  const att = opts.neutral ? 0 : P.gameAttendance(home, { w: home.w, l: home.l }, away);
  const g = SIM.playGame(home, away, opts), [a, b] = g.score;
  const rec = (t, us, them, opp, h) => { t.games.push({ opp, us, them, h, att, oplan: t.oplan || 'Balanced', dplan: t.dplan || 'Balanced' }); if (us > them) t.w++; else t.l++; };
  rec(home, a, b, away, !opts.neutral); rec(away, b, a, home, false);
  if (!opts.neutral) home.att.push(att);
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
const BOWLS = ['Rose', 'Sugar', 'Orange', 'Cotton', 'Peach', 'Fiesta', 'Citrus', 'Gator', 'Alamo', 'Holiday', 'Sun', 'Liberty', 'Las Vegas', 'Music City', 'Pinstripe', 'Texas', 'Duke\'s Mayo', 'Armed Forces', 'Birmingham', 'Independence', 'Military', 'Camellia', 'Boca Raton', 'New Mexico', 'Hawaii', 'Famous Idaho Potato', 'Frisco', 'LA', 'Myrtle Beach', 'Cure'];
function bowls(ranked, log) {
  const elig = ranked.filter(t => !t.inPlayoff && t.w >= 6);
  for (let i = 0; i + 1 < elig.length && i / 2 < BOWLS.length; i += 2) { const a = elig[i], b = elig[i + 1]; a.bowl = b.bowl = 1; const r = play(a, b, { neutral: 1 }); log.push(`${BOWLS[i / 2]} Bowl: ${a.name} ${r.score[0]}, ${b.name} ${r.score[1]}`); }
}

function runSeason(T, { log = [] } = {}) {
  for (const t of T) { t.w = 0; t.l = 0; t.games = []; t.att = []; t.inPlayoff = 0; t.playoffWins = 0; t.bowl = 0; t.seed = 0; }
  const rounds = schedule(T);
  rounds.forEach((games, r) => { for (const [h, a] of games) play(h, a); if (r % 3 === 2) log.push(`-- end of week ${(r + 1) / 3}`); });
  const all = rank(T), fbs = all.filter(t => t.division === 'FBS'), fcs = all.filter(t => t.division === 'FCS');
  const poll = fbs.slice(0, 25).map((t, i) => `${i + 1}. ${t.name} ${t.w}-${t.l}`);
  const champ = playoff(fbs, 'FBS', log), fcsChamp = playoff(fcs, 'FCS', log);
  bowls(fbs, log);
  // money and program growth
  for (const t of T) { const s = { home: t.att.length, att: t.att, wins: t.w, losses: t.l, inPlayoff: t.inPlayoff, playoffWins: t.playoffWins, bowl: t.bowl }; t.books = P.seasonBooks(t, s); t.growth = P.endSeason(t, s, t.books); }
  return { poll, champ, fcsChamp, log, fbs, fcs };
}
// ---------- offseason: seniors leave, everyone else gets better, a new class signs (until real recruiting is built) ----------
const MIXR = { 1: [.35, .45, .2, 0, 0], 2: [.15, .45, .35, .05, 0], 3: [.03, .3, .5, .16, .01], 4: [0, .12, .5, .33, .05], 5: [0, .04, .36, .48, .12], 6: [0, .01, .2, .54, .25] };
const YRS = ['FR', 'SO', 'JR', 'SR'];
function offseason(T) {
  for (const t of T) {
    const devB = (t.staff.HC.develop - 65) / 20; // a developer HC adds up to ~1.5 a year
    t.roster = t.roster.filter(p => p.yr !== 'SR');
    for (const p of t.roster) { p.yr = YRS[YRS.indexOf(p.yr) + 1]; p.ovr = Math.min(99, Math.round(p.ovr + 3 + R() * 2 + devB)); if (p.run) p.run = Math.min(99, p.run + 2); p.inj = 0; }
    // recruiting pull: program stars + recruiting coordinator + NIL collective + facilities (placeholder until real recruiting)
    const pull = clamp(t.stars + (t.staff.RC.recruit - 65) / 30 + Math.min(1, t.nil / 16e6) + (t.facilities - 60) / 80, 1, 6);
    const lvl = Math.floor(pull) + (R() < pull - Math.floor(pull) ? 1 : 0);
    const fresh = RS.makeRoster(R, Math.min(6, lvl)).filter(p => p.yr === 'FR' || R() < .1); // a class from this year's program level
    for (const pos in RS.POS) { let have = t.roster.filter(p => p.pos === pos).length; for (const f of fresh.filter(p => p.pos === pos)) { if (have >= RS.POS[pos][0]) break; f.yr = 'FR'; t.roster.push(f); have++; } }
    for (const pos in RS.POS) while (t.roster.filter(p => p.pos === pos).length < RS.POS[pos][0]) { const f = RS.makeRoster(R, Math.max(1, t.stars - 1)).find(p => p.pos === pos); f.yr = 'FR'; t.roster.push(f); }
  }
}
module.exports = { offseason, setup, schedule, runSeason, rank, seed };
