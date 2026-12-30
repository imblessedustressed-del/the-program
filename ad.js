// Athletic directors: computer ADs that always try to get better, and the human AD's career.
'use strict';
const P = require('./program'), SIM = require('./sim');
let x = 77; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const OP = Object.keys(SIM.OPLANS), DP = Object.keys(SIM.DPLANS);
// what the fan base expects: win share by program stars
const EXPECT = { 1: .35, 2: .45, 3: .55, 4: .62, 5: .70, 6: .78 };
const pct = h => h.w / (h.w + h.l);

// ---------- game plans learn from results (like the boxing bots' genes) ----------
function learnPlans(t) {
  // Dec 22 audit: count each game ONCE (this used to re-add the whole season every
  // game day), judge plans by margin (raw points just rewards fast tempo), shrink
  // small samples toward a scheme-fit prior, and explore only occasionally.
  t.planLog = t.planLog || { o: {}, d: {} };
  const seen = t.planLog.seen || 0;
  for (const g of t.games.slice(seen)) {
    const o = t.planLog.o[SIM.planName(g.oplan)] = t.planLog.o[SIM.planName(g.oplan)] || { n: 0, m: 0 };
    const d = t.planLog.d[SIM.planName(g.dplan)] = t.planLog.d[SIM.planName(g.dplan)] || { n: 0, m: 0 };
    o.n++; o.m += g.us - g.them; d.n++; d.m += g.us - g.them;
  }
  t.planLog.seen = t.games.length;
  const best = (log, list, plans, scheme, fitFn) => {
    if (R() < .08) return list[Math.floor(R() * list.length)];   // keep trying new things, rarely
    let b = 'Balanced', bv = -1e9;
    for (const k of list) { const e = log[k] || { n: 0, m: 0 };
      const prior = (fitFn(plans[k].fit, scheme) - 1) * 4;        // matched plan starts ahead
      const v = (e.m + prior * 3) / (e.n + 3) + (k === 'Balanced' ? .15 : 0);
      if (v > bv) { bv = v; b = k; } }
    return b; };
  t.oplan = best(t.planLog.o, OP, SIM.OPLANS, SIM.OFF[t.off], SIM.fitOf);
  t.dplan = best(t.planLog.d, DP, SIM.DPLANS, SIM.DEF[t.def], SIM.dfitOf);
  // Computer tempo follows the OC's scheme (humans used to be the only ones with a tempo pick)
  const st = SIM.OFF[t.off] ? SIM.OFF[t.off].tempo : 27;
  t.tempo = st <= 22 ? 'Blistering (no huddle)' : st <= 24 ? 'Fast' : st >= 32 ? 'Slow (eat the clock)' : 'Traditional huddle';
}

// ---------- computer AD offseason ----------
function aiOffseason(t, pool, log, carouselDone) {
  // HC/OC/DC firings belong to the carousel (carousel.js judges every school the night its
  // season ends); here the AD upgrades the support staff and invests. (Dec 22, 2026 audit:
  // this used to double-judge with a stale tenure counter that new hires inherited.)
  for (const [role, label] of [['SC', 'strength coach'], ['RC', 'recruiting coordinator'], ['ST', 'special teams coach']])
    if (t.staff[role] && t.staff[role].ovr < 50 + t.stars * 6 && R() < .6) replace(t, role, pool, log, `${t.name} hires a new ${label}`);
  invest(t, log);
  t.facilities = Math.max(0, t.facilities - 2); // buildings age
  learnPlans(t);
}

// Wise capital spending (Bobby Dec 19): keep a real reserve first, then stadium only
// when crowds justify it, facilities toward a level the program can sustain, NIL
// only what the books can carry under the cap. Never spend the reserve.
function invest(t, log) {
  const b = t.books || { income: 0, spend: 0, fill: 0, nil: t.nil || 0, tax: 0 };
  const reserve = Math.max(b.spend * .22, b.income * .12, t.division === 'FCS' ? 1.5e6 : 4e6 + t.stars * 1e6);
  let spare = t.cash - reserve;
  // NIL: funded from annual headroom, not by raiding cash; stay under cap (no luxury tax)
  const headroom = b.income - (b.spend - (b.nil || 0) - (b.tax || 0));
  const nilTierCap = t.division === 'FCS' ? Math.min(P.nilMax(t, t.seasonNum || 1), .7e6 + t.stars * .3e6)
    : P.nilMax(t, t.seasonNum || 1);   // one FBS cap for everyone (owner Dec 23, 2026); affordability (headroom below) is the real limit
  const nilTarget = Math.min(nilTierCap, Math.max(0, headroom * .85));
  t.nil = clamp(nilTarget < t.nil * .7 ? nilTarget : t.nil * .4 + nilTarget * .6, 0, nilTierCap);
  if (spare <= 0) return;
  // Stadium (Dec 30, Bobby: AI ADs must know bigger packed crowds now mean home-field
  // points): expand on sustained near-sellouts, sized to latent demand, and value the
  // projected home-edge gain alongside gate payback. Guardrails so a small school
  // cannot bankrupt itself chasing points: the reserve above is never touched, one
  // build takes at most 35% (FCS) / 45% (1-2 star) / 55% (bigger) of spare cash and
  // roughly one year's income at small schools, and a money-losing year cuts the
  // share further. A half-empty big stadium never qualifies -- fill gates everything.
  const fill = b.fill || 0;
  t.fillHist = [...(t.fillHist || []).slice(-2), fill];
  const fillAvg = t.fillHist.reduce((a, v) => a + v, 0) / t.fillHist.length;
  const sustained = fill >= .95 || (fill >= .90 && fillAvg >= .88) || (fill >= .88 && fillAvg >= .90 && (t.hype || 0) >= 80);
  if (sustained && !t.build && t.seats < 130000) {
    const per = t.division === 'FCS' ? 5000 : 5000 + t.stars * 700;
    const pr = P.PR(t), annual = (pr.ticket + pr.conc + pr.park) * 6 * .9 * Math.sqrt(Math.min(1, (t.capacity || t.seats) / t.seats));   // per new seat per year, diminishing returns
    // latent demand: a sellout hides how many were turned away, so size to bring
    // fill back toward ~90%, 5-16% of current seats, AI cap 6k FCS / 12k FBS a year
    const step = 250;   // build in small bites -- cash, not demand, is usually the binding cap
    let seats = Math.round(Math.min(t.division === 'FCS' ? 6000 : 12000, 130000 - t.seats,
      t.seats * clamp((Math.max(fill, fillAvg) - .86) * 1.1, .05, .16)) / step) * step;
    let share = t.division === 'FCS' ? .35 : t.stars <= 2 ? .45 : .55;
    if ((b.net || 0) < 0) share *= .6;   // losing money: build smaller or not at all
    const incomeCap = (b.income || 0) * (t.division === 'FCS' ? .9 : t.stars <= 2 ? 1.0 : 1.6);
    seats = Math.min(seats, Math.floor(Math.min(spare * share, incomeCap || spare * share) / per / step) * step);
    if (seats >= step) {
      // projected crowd in the bigger building (new seats fill only when buzz is
      // real, same extraRate as program.gameAttendance) and the home-edge gain
      // under sim.js hfPts -- this is the points value the AD is buying
      const att = fill * t.seats, extraRate = clamp(((t.hype || 50) - 25) / 75, 0, 1);
      const projAtt = Math.min(t.seats + seats, att + seats * extraRate * clamp(fill, 0, 1));
      const hf = (a, s) => clamp(3.5 + .65 * Math.log2(Math.max(1, a) / 20000) + .6 * (a / s - .75), 1.8, 5.0);
      const gain = Math.max(0, hf(projAtt, t.seats + seats) - hf(att, t.seats));
      // gate payback, relaxed by the points bought: a packed small school with
      // cheap tickets (payback ~36y on gate alone) can still justify building
      // when the crowd gain is real; a no-gain build must pay back on gate alone
      const payback = per / Math.max(1, annual * 1.25 * clamp(extraRate * fill / .9, .35, 1));   // +25%: merch/sponsors/hype a bigger crowd drags along
      const maxPayback = Math.min(40, 24 + clamp(gain * 90, 0, 12) + (fill >= .97 ? 4 : 0));
      if (payback < maxPayback) {
        const cost = seats * per; t.cash -= cost; spare -= cost;
        t.build = { seats, done: (t.seasonNum || 1) + 1, cost };
        if (log) log.push(`🏟️ ${t.name} building ${seats.toLocaleString()} seats ($${(cost/1e6).toFixed(0)}M, ${(fill*100).toFixed(0)}% full, home edge +${gain.toFixed(2)} pts)`);
      }
    }
  }
  // Facilities: toward a sustainable target for the program's level, capped per year.
  const target = 45 + t.stars * 8;
  if (t.facilities < target && spare > 0) {
    const facCost = t.division === 'FCS' ? .35e6 : .7e6 + t.stars * .1e6;
    const spend = Math.min(spare * .35, (target - t.facilities) * facCost, Math.max(t.division === 'FCS' ? .6e6 : 2e6, b.income * .08));
    t.facilities = clamp(t.facilities + spend / facCost, 0, 100); t.cash -= spend; spare -= spend;
  }
  // Academics with a little of what's left, if behind.
  if ((t.acad ?? 70) < 75 && spare > 2e6) { const amt = Math.min(spare * .05, (75 - (t.acad ?? 70)) * 1e5); t.cash -= amt; t.acad = clamp((t.acad ?? 70) + amt / 1e5, 0, 100); }
}
// hire the best coach he can afford: up to ~8% of income for a HC, ~2% for a coordinator
function replace(t, role, pool, log, why) {
  const cap = t.books.income * (role === 'HC' ? .08 : role === 'RC' || role === 'SC' || role === 'ST' ? .008 : .02), cur = t.staff[role];
  const payCap = t.division === 'FCS' ? (role === 'HC' ? .7e6 : .18e6) : ({ 1: 1.2e6, 2: 2e6, 3: 3.5e6, 4: 6e6, 5: 9e6, 6: 13e6 })[t.stars] * (role === 'HC' ? 1 : .25);
  let best = null; for (const c of pool) if (c.role === role && !c.taken && Math.min(c.ask, payCap) <= Math.max(cap, payCap, cur.salary) && c.ovr >= cur.ovr + 3 && (!best || c.ovr > best.ovr)) best = c;
  if (!best) return;
  cur.taken = 0; cur.firedFrom = t.name; cur.lastTeam = t.i; cur.lastDiv = t.division; cur.how = 'Fired'; best.taken = 1; delete best.firedFrom; delete best.firedSeason; delete best.how;
  best.ask = Math.min(best.ask, payCap); best.since = (t.history ? t.history.length : 0) + 1; P.hire(t, best);
  t.install = t.install || {};
  if (role === 'OC') { if (t.off !== best.off) t.install.off = 8; t.off = best.off; } if (role === 'DC') { if (t.def !== best.def) t.install.def = 8; t.def = best.def; }
  if (role === 'HC') t.churn = (t.churn || 0) + 1;
  if (cur.years > 1) t.cash -= Math.round(cur.salary * (cur.years - 1) * .5);   // buyout
  log.push(`${why}; hires ${best.name} (${best.ovr})`);
}
// the coaching pool refreshes: old coaches retire, new ones come up, everyone a year older
function agePool(pool, T) {
  // coaches change a little every year (owner, Dec 12, 2026): young ones learn, old ones slip, winning sharpens, losing dulls
  const team = new Map(); for (const t of T || []) for (const k in t.staff) if (t.staff[k]) team.set(t.staff[k], t);
  for (const c of pool) { if (c.how === 'NFL' || c.how === 'Retired') continue;   // archived departed HC: frozen record
    const t = team.get(c); let d = c.age < 40 ? 1.5 : c.age < 52 ? .5 : c.age < 60 ? -.3 : -1.5;
    if (t && t.history && t.history.length) { const h = t.history[t.history.length - 1]; d += (pct(h) - (EXPECT[t.stars] || .5)) * 6; }
    d += (R() - .5) * 3; if (d > 0) d *= Math.max(.15, (97 - c.ovr) / 40);   // elite coaches have less room to grow
    const o = c.ovr; c.ovr = Math.round(Math.max(35, Math.min(97, c.ovr + d)));
    for (const k of ['recruit', 'develop', 'calls']) if (c[k]) c[k] = Math.round(Math.max(30, Math.min(99, c[k] + (c.ovr - o) + (R() - .5) * 2)));
    if (!c.taken) c.ask = P.askingSalary(c); }
  // retirement (owner, Dec 12, 2026): everyone retires at 70; from 60 it becomes a real chance, less for winners still chasing titles
  const gone = [];
  for (let i = pool.length - 1; i >= 0; i--) { const c = pool[i]; if (c.how === 'NFL' || c.how === 'Retired') continue; c.age++;
    let go = c.age >= 70;
    if (!go && c.age >= 60) { const t = team.get(c), h = t && t.history && t.history[t.history.length - 1], won = h ? pct(h) - (EXPECT[t.stars] || .5) : -.1;
      go = R() < clamp(.035 + (c.age - 60) * .04 - won * .25 - Math.min(3, c.titles || 0) * .02, .015, .5); }   // Dec 22 audit: was ~12 HC retirements/yr, real life ~3 in FBS
    if (!go && !c.taken && R() < .07) go = true;   // free agents drift out of coaching
    if (go) { const t = team.get(c);
      if (c.role === 'HC' && ((c.cw || 0) + (c.cl || 0))) {   // archive, don't destroy the record
        if (t) { c.lastTeam = t.i; c.lastDiv = t.division; }
        c.how = 'Retired'; c.taken = 1; if (t) gone.push({ c, t }); }
      else { pool.splice(i, 1); if (c.taken && t) gone.push({ c, t }); } } }
  for (const r of ['HC', 'OC', 'DC', 'RC', 'SC', 'ST']) for (let k = 0; k < 12; k++) pool.push(P.makeCoach(r));
  return gone;
}

// ---------- the human AD ----------
// Owner Dec 23, 2026: new ADs can select ANY team they want (except one a human already runs).
const JOB_REP = { 1: 0, 2: 0, 3: 0, 4: 35, 5: 60, 6: 80 };
function newAD(name) { return { name, rep: 0, school: null, seasons: 0, heat: 0, history: [] }; }
function jobOpenings(ad, T) { return T.filter(t => !t.human); }
function takeJob(ad, t) { if (ad.school) ad.school.human = 0; t.human = 1; ad.school = t; ad.heat = 0; ad.seasons = 0; }
// Dec 30, 2026 (Bobby: reputation still F after two years): reputation is
// STANDING on the same 0-100 grade scale the site displays, not XP banked
// from zero. Each credited season scores on its own (win share, beating the
// program's expectation, playoff/title/rank, books, program size); standing
// moves toward that score, so sustained winning climbs fast, one bad year
// dents rather than erases, and repeated losing sinks. No credited season
// yet = unproven (rep 0 internally, displayed as such, never an F).
function seasonScore(last, t) {
  const over = pct(last) - EXPECT[t.stars];
  return clamp(25 + pct(last) * 45 + over * 40 + (last.po ? 6 : 0) + (last.pw || 0) * 3
    + (last.nc ? 8 : 0) + (last.cc ? 4 : 0) + (last.rank && last.rank <= 5 ? 5 : 0)
    + (last.net > 0 ? 3 : last.net < 0 ? -4 : 0) + t.stars * 2, 5, 98);
}
function repStanding(prevRep, creditedSeasons, last, t) {
  const score = seasonScore(last, t);
  return creditedSeasons > 0 ? clamp(prevRep * .45 + score * .55, 0, 100) : score;
}
// Recompute standing from an AD's credited history entries (retroactive fix
// for the old XP scale). Each entry is matched to that school's own season
// history for playoff/books/rank detail when available.
function repRecompute(history, teams) {
  let rep = 0;
  (history || []).forEach((h, i) => {
    const t = (teams || []).find(x => x.name === h.school) || { name: h.school, stars: 3, division: 'FBS', history: [] };
    const th = (t.history || []).filter(x => x.w === h.w && x.l === h.l);
    const last = th[Math.min(i, th.length - 1)] || { w: h.w, l: h.l, nc: h.nc || 0 };
    rep = repStanding(rep, i, last, t);
    h.rep = Math.round(rep);
  });
  return Math.round(rep);
}
// after each season: reputation standing + hot seat. opts.credit=false when
// the AD took the team too late in the season to own its record (tenure
// guard in the runner): no rep/history credit, no firing for that season.
function adSeason(ad, opts = {}) {
  const t = ad.school, last = t.history[t.history.length - 1], over = pct(last) - EXPECT[t.stars];
  if (opts.credit === false) return false;
  ad.seasons++;
  ad.rep = repStanding(ad.rep, (ad.history || []).length, last, t);
  ad.heat = clamp(ad.heat * .5 + (over < -.15 ? 35 : over < 0 ? 12 : -10) + (last.net < 0 ? 15 : 0) + (t.cash < 0 ? 20 : 0) + ((last.taxRate || 1) > 1 ? (last.taxRate - 1) * 20 : 0), 0, 100);   // repeat over-cap heats the seat
  let tenure = 1; for (let i = ad.history.length - 1; i >= 0 && ad.history[i].school === t.name; i--) tenure++;
  const fired = tenure > 3 && ad.heat >= 60; // immunity first 3 years at a school (Bobby Dec 18)
  ad.history.push({ school: t.name, w: last.w, l: last.l, nc: last.nc ? 1 : 0, rep: Math.round(ad.rep), heat: Math.round(ad.heat), fired });
  if (fired) { t.human = 0; ad.school = null; ad.rep = Math.max(0, ad.rep - 15); }
  return fired;
}
// job offers after the season (like the console college football game's coaching carousel): better reputation, better schools
function offers(ad, T, cur) {
  const last = cur && cur.history && cur.history[cur.history.length - 1];
  // blue-blood resume: a national title or an undefeated season, this year or earlier in his career
  const resume = (ad.history || []).some(h => h.nc || (h.l === 0 && h.w >= 10)) || !!(last && (last.nc || (last.l === 0 && last.w >= 10)));
  const out = [], take = (list, why) => { list = list.filter(t => !out.some(o => o.t === t)); if (list.length) out.push({ t: list[Math.floor(R() * list.length)], why }); };
  const done = () => out.map(o => ({ team: o.t.i, name: o.t.name, stars: o.t.stars, div: o.t.division, conf: o.t.conference, why: o.why }));
  if (!cur) {   // fired / job hunting: a fresh start a step down, never a blue blood
    const ok = T.filter(t => !t.human && (t.division === 'FCS' || t.stars <= 3));
    take(ok.filter(t => t.division === 'FBS' && t.stars === 3), 'A fresh start: prove it again');
    take(ok.filter(t => t.division === 'FBS'), 'A fresh start: prove it again');
    take(ok.filter(t => t.division === 'FCS'), 'A fresh start: prove it again');
    return done();
  }
  // worthy season (Bobby Dec 18-19): 5+ wins and at/above what his program expects earns a step up.
  // One star up, two with a title/undefeated resume; 5-6 star blue bloods only with that resume.
  // A losing or under-expectation season earns no offers; an FBS AD is never offered an FCS downgrade.
  const wins = last ? last.w : 0;
  if (!last || wins < 5 || pct(last) < EXPECT[cur.stars]) return [];
  const level = cur.division === 'FCS' ? 2 : cur.stars;
  let maxStars = Math.min(6, level + 1 + (resume ? 1 : 0));
  if (maxStars >= 5 && !resume) maxStars = 4;
  if (maxStars < level) return [];   // already at a blue blood without the resume: nowhere to step up to
  const ok = T.filter(t => !t.human && t !== cur && ((t.division === 'FBS' && t.stars <= maxStars && t.stars >= Math.min(level, maxStars)) || (cur.division === 'FCS' && t.division === 'FCS' && t.stars > cur.stars)));
  if (!ok.length) return [];
  const top = Math.max(...ok.map(t => t.division === 'FBS' ? t.stars : 0));
  take(ok.filter(t => t.division === 'FBS' && t.stars === top), top > level ? 'A step up: you earned a bigger program' : 'A lateral move at your level');
  take(ok.filter(t => t.division === 'FBS' && t.stars === top), top > level ? 'A step up: you earned a bigger program' : 'A lateral move at your level');
  take(ok.filter(t => t.division === 'FBS' && t.stars === top - 1), 'They like what you have built');
  take(ok.filter(t => t.division === 'FCS'), 'A bigger FCS program wants you');
  return done();
}
// in-season computer AD (owner, Dec 16, 2026): strategically trying to get better and beat the humans
function aiGameDay(t) {
  learnPlans(t);   // game plans adapt to what's working
  const g = t.w + t.l, fill0 = .42 + t.hype / 200 + (g ? (t.w / g - .5) * .55 * Math.min(1, g / 3) : 0);
  t.prices = P.recPrices(t, Math.min(1.2, fill0)).rec;   // prices chase the money-making point
  // capital/NIL decisions happen once in the offseason (invest), not dripped every game day
}
module.exports = { aiGameDay, offers, setSeed: v => { x = v % 2147483646 + 1; }, aiOffseason, invest, agePool, newAD, jobOpenings, takeJob, adSeason, seasonScore, repStanding, repRecompute, EXPECT, JOB_REP };
