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
  t.planLog = t.planLog || { o: {}, d: {} };
  for (const g of t.games) {
    const o = t.planLog.o[g.oplan] = t.planLog.o[g.oplan] || { n: 0, m: 0 }, d = t.planLog.d[g.dplan] = t.planLog.d[g.dplan] || { n: 0, m: 0 };
    o.n++; o.m += g.us; d.n++; d.m -= g.them;           // offense judged by points scored, defense by points allowed
  }
  const best = (log, list) => { if (R() < .2) return list[Math.floor(R() * list.length)];   // keep trying new things
    let b = null, bv = -1e9; for (const k of list) { const e = log[k]; const v = e && e.n >= 4 ? e.m / e.n : (e ? e.m / e.n : 0) + 3; if (v > bv) { bv = v; b = k; } } return b; };
  t.oplan = best(t.planLog.o, OP); t.dplan = best(t.planLog.d, DP);
}

// ---------- computer AD offseason ----------
function aiOffseason(t, pool, log, carouselDone) {
  const h = t.history, last = h[h.length - 1], prev = h[h.length - 2], exp = EXPECT[t.stars];
  t.hcSeasons = (t.hcSeasons || 0) + 1;
  const missed = (s) => s && pct(s) < exp - .15;
  // head coach: fired after two bad years (or one disaster after year 2), never in his first season
  if (!carouselDone && t.hcSeasons >= 2 && ((missed(last) && missed(prev)) || pct(last) < exp - .35)) {
    const old = t.staff.HC; replace(t, 'HC', pool, log, `${t.name} fires head coach ${old.name} (${last.w}-${last.l})`);
    t.hcSeasons = 0;
  }
  // coordinators: replace the weaker side if it is clearly below his level
  const pf = t.games.reduce((a, g) => a + g.us, 0) / t.games.length, pa = t.games.reduce((a, g) => a + g.them, 0) / t.games.length;
  if (!carouselDone && pf < 22 && pct(last) < exp) replace(t, 'OC', pool, log, `${t.name} replaces OC ${t.staff.OC.name}`);
  if (!carouselDone && pa > 31 && pct(last) < exp) replace(t, 'DC', pool, log, `${t.name} replaces DC ${t.staff.DC.name}`);
  if (t.staff.SC && t.staff.SC.ovr < 50 + t.stars * 6 && R() < .5) replace(t, 'SC', pool, log, `${t.name} hires a new strength coach`);
  if (t.staff.RC.ovr < 50 + t.stars * 6 && R() < .5) replace(t, 'RC', pool, log, `${t.name} hires a new recruiting coordinator`);
  invest(t, log);
  t.facilities = Math.max(0, t.facilities - 2); // buildings age
  learnPlans(t);
}

// Wise capital spending (Bobby Dec 19): keep a real reserve first, then stadium only
// when crowds justify it, facilities toward a level the program can sustain, NIL
// only what the books can carry under the cap. Never spend the reserve.
function invest(t, log) {
  const b = t.books || { income: 0, spend: 0, fill: 0, nil: t.nil || 0, tax: 0 };
  const reserve = Math.max(b.spend * .35, b.income * .15, t.division === 'FCS' ? 1.5e6 : 4e6);
  let spare = t.cash - reserve;
  // NIL: funded from annual headroom, not by raiding cash; stay under cap (no luxury tax)
  const headroom = b.income - (b.spend - (b.nil || 0) - (b.tax || 0));
  const nilTarget = Math.min(P.nilMax(t, t.seasonNum || 1), Math.max(0, headroom * .85));
  t.nil = clamp(nilTarget < t.nil * .7 ? nilTarget : t.nil * .4 + nilTarget * .6, 0, P.nilMax(t, t.seasonNum || 1));
  if (spare <= 0) return;
  // Stadium: expand only on sustained sellouts, sized to demand, capped 130k / 15k a year,
  // and only when ticket+concession payback is sane. At most 55% of spare in one year.
  const fill = b.fill || 0;
  if (fill >= .92 && !t.build && t.seats < 130000) {
    const per = ['SEC','Big Ten','ACC','Big 12'].includes(t.conference) ? 9000 : t.division === 'FCS' ? 5000 : 6500;
    const pr = P.PR(t), annual = (pr.ticket + pr.conc + pr.park) * 6 * .9;   // per new seat per year
    let seats = Math.round(Math.min(15000, 130000 - t.seats, t.seats * (fill - .87)) / 500) * 500;
    seats = Math.min(seats, Math.floor(spare * .55 / per / 500) * 500);
    if (seats >= 1000 && per / Math.max(1, annual) < 25) {
      const cost = seats * per; t.cash -= cost; spare -= cost;
      t.build = { seats, done: (t.seasonNum || 1) + 1, cost };
      if (log) log.push(`🏟️ ${t.name} building ${seats.toLocaleString()} seats ($${(cost/1e6).toFixed(0)}M, ${(fill*100).toFixed(0)}% full)`);
    }
  }
  // Facilities: toward a sustainable target for the program's level, capped per year.
  const target = 45 + t.stars * 8;
  if (t.facilities < target && spare > 0) {
    const spend = Math.min(spare * .35, (target - t.facilities) * 1.2e6, Math.max(2e6, b.income * .08));
    t.facilities = clamp(t.facilities + spend / 1.2e6, 0, 100); t.cash -= spend; spare -= spend;
  }
  // Academics with a little of what's left, if behind.
  if ((t.acad ?? 70) < 75 && spare > 2e6) { const amt = Math.min(spare * .05, (75 - (t.acad ?? 70)) * 1e5); t.cash -= amt; t.acad = clamp((t.acad ?? 70) + amt / 1e5, 0, 100); }
}
// hire the best coach he can afford: up to ~8% of income for a HC, ~2% for a coordinator
function replace(t, role, pool, log, why) {
  const cap = t.books.income * (role === 'HC' ? .08 : role === 'RC' ? .008 : .02), cur = t.staff[role];
  let best = null; for (const c of pool) if (c.role === role && !c.taken && c.ask <= Math.max(cap, cur.salary) && c.ovr > cur.ovr && (!best || c.ovr > best.ovr)) best = c;
  if (!best) return;
  cur.taken = 0; best.taken = 1; P.hire(t, best);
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
  for (const c of pool) { const t = team.get(c); let d = c.age < 40 ? 1.5 : c.age < 52 ? .5 : c.age < 60 ? -.3 : -1.5;
    if (t && t.history && t.history.length) { const h = t.history[t.history.length - 1]; d += (pct(h) - (EXPECT[t.stars] || .5)) * 6; }
    d += (R() - .5) * 3; if (d > 0) d *= Math.max(.15, (97 - c.ovr) / 40);   // elite coaches have less room to grow
    const o = c.ovr; c.ovr = Math.round(Math.max(35, Math.min(97, c.ovr + d)));
    for (const k of ['recruit', 'develop', 'calls']) if (c[k]) c[k] = Math.round(Math.max(30, Math.min(99, c[k] + (c.ovr - o) + (R() - .5) * 2)));
    if (!c.taken) c.ask = P.askingSalary(c); }
  // retirement (owner, Dec 12, 2026): everyone retires at 70; from 60 it becomes a real chance, less for winners still chasing titles
  const gone = [];
  for (let i = pool.length - 1; i >= 0; i--) { const c = pool[i]; c.age++;
    let go = c.age >= 70;
    if (!go && c.age >= 60) { const t = team.get(c), h = t && t.history && t.history[t.history.length - 1], won = h ? pct(h) - (EXPECT[t.stars] || .5) : -.1;
      go = R() < clamp(.08 + (c.age - 60) * .06 - won * .3 - Math.min(3, c.titles || 0) * .02, .03, .7); }
    if (!go && !c.taken && R() < .05) go = true;   // free agents drift out of coaching
    if (go) { pool.splice(i, 1); if (c.taken && team.get(c)) gone.push({ c, t: team.get(c) }); } }
  for (const r of ['HC', 'OC', 'DC', 'RC', 'SC', 'ST']) for (let k = 0; k < 25; k++) pool.push(P.makeCoach(r));
  return gone;
}

// ---------- the human AD ----------
// Starts with no reputation: only 1-3 star FBS programs or any FCS school will hire him.
const JOB_REP = { 1: 0, 2: 0, 3: 0, 4: 35, 5: 60, 6: 80 };
function newAD(name) { return { name, rep: 0, school: null, seasons: 0, heat: 0, history: [] }; }
function jobOpenings(ad, T) { return T.filter(t => !t.human && (t.division === 'FCS' || ad.rep >= JOB_REP[t.stars])); }
function takeJob(ad, t) { if (ad.school) ad.school.human = 0; t.human = 1; ad.school = t; ad.heat = 0; ad.seasons = 0; }
// after each season: reputation grows with winning above expectations, making money and climbing stars; hot seat if not
function adSeason(ad) {
  const t = ad.school, last = t.history[t.history.length - 1], over = pct(last) - EXPECT[t.stars];
  ad.seasons++;
  const gain = over * 40 + (last.po ? 6 : 0) + (last.pw || 0) * 3 + (last.net > 0 ? 2 : -3) + (t.stars - (t.startStars || t.stars)) * 0;
  ad.rep = clamp(ad.rep + gain + (t.division === 'FBS' ? 1 : 0), 0, 100);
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
module.exports = { aiGameDay, offers, setSeed: v => { x = v % 2147483646 + 1; }, aiOffseason, agePool, newAD, jobOpenings, takeJob, adSeason, EXPECT, JOB_REP };
