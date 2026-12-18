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
  // money: keep a reserve of a quarter-season's spending, then split the rest between facilities and the NIL collective
  const reserve = t.books.spend * .25, spare = t.cash - reserve;
  if (spare > 0) {
    const fac = Math.min(spare * .4, (100 - t.facilities) * 1.2e6); t.facilities = clamp(t.facilities + fac / 1.2e6, 0, 100); t.cash -= fac;
    t.nil = clamp(t.nil * .5 + (spare - fac) * .35, 0, 30e6);
  } else t.nil = Math.max(0, t.nil * .6);
  t.facilities = Math.max(0, t.facilities - 2); // buildings age
  learnPlans(t);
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
  ad.heat = clamp(ad.heat * .5 + (over < -.15 ? 35 : over < 0 ? 12 : -10) + (last.net < 0 ? 15 : 0) + (t.cash < 0 ? 20 : 0), 0, 100);
  const fired = ad.seasons > 3 && ad.heat >= 60; // immunity first 3 years (Bobby Dec 18)
  ad.history.push({ school: t.name, w: last.w, l: last.l, rep: Math.round(ad.rep), heat: Math.round(ad.heat), fired });
  if (fired) { t.human = 0; ad.school = null; ad.rep = Math.max(0, ad.rep - 15); }
  return fired;
}
// job offers after the season (like the console college football game's coaching carousel): better reputation, better schools
function offers(ad, T, cur) {
  const last = cur && cur.history && cur.history[cur.history.length - 1];
  const wins = last ? last.w : 0, champ = !!(last && (last.cc || last.nc)), undef = !!(last && last.l === 0 && last.w >= 10);
  // 5+ wins earns a step up; blue bloods (5-6 star) need a resume: title or undefeated season
  const maxStars = !cur ? 3 : wins >= 5 ? Math.min(6, cur.stars + 1 + (champ || undef ? 1 : 0)) : cur.stars;
  const ok = T.filter(t => !t.human && t !== cur && (t.division === 'FCS' || (ad.rep >= JOB_REP[t.stars] && t.stars <= maxStars && (t.stars < 5 || champ || undef || ad.rep >= 80))));
  if (!ok.length) return [];
  const top = Math.max(...ok.map(t => t.division === 'FBS' ? t.stars : 0)), out = [], take = (list, why) => { list = list.filter(t => !out.some(o => o.t === t)); if (list.length) out.push({ t: list[Math.floor(R() * list.length)], why }); };
  take(ok.filter(t => t.division === 'FBS' && t.stars === top), 'Dream job: the best program that will talk to you');
  take(ok.filter(t => t.division === 'FBS' && cur && t.stars >= cur.stars), 'A lateral move or a step up');
  take(ok.filter(t => (t.division === 'FBS' ? t.stars : 1) >= top - 2), 'They like what you have built');
  return out.map(o => ({ team: o.t.i, name: o.t.name, stars: o.t.stars, div: o.t.division, conf: o.t.conference, why: o.why }));
}
// in-season computer AD (owner, Dec 16, 2026): strategically trying to get better and beat the humans
function aiGameDay(t) {
  learnPlans(t);   // game plans adapt to what's working
  const g = t.w + t.l, fill0 = .42 + t.hype / 200 + (g ? (t.w / g - .5) * .55 * Math.min(1, g / 3) : 0);
  t.prices = P.recPrices(t, Math.min(1.2, fill0)).rec;   // prices chase the money-making point
  if (t.cash > 8e6 && t.nil < P.nilMax(t, 1)) t.nil = Math.min(P.nilMax(t, 1), t.nil + t.cash * .02);   // rich ADs feed NIL up to the cap
  if (t.cash > 15e6 && t.facilities < 95) { const spend = Math.min(t.cash * .03, (100 - t.facilities) * 1.2e6); t.facilities += spend / 1.2e6; t.cash -= spend; }
}
module.exports = { aiGameDay, offers, setSeed: v => { x = v % 2147483646 + 1; }, aiOffseason, agePool, newAD, jobOpenings, takeJob, adSeason, EXPECT, JOB_REP };
