// The coaching carousel: runs each postseason night (owner, Dec 12, 2026).
// Real-life yardstick (Dec 22, 2026 audit): FBS turns over ~30 of 134 HC jobs a year (22-24%:
// ~17 fired, ~10 hired away, ~3 retire/resign); OC/DC churn ~40% each; the NFL takes ~0-1 HC a year.
// Flow: a school judges its coach the first night its season is over (not only Black Monday --
// bowl/playoff teams used to skip the firing check entirely), openings fill over the 4 nights
// (dominoes wait a night, fired coaches sit a night so human ADs can hire them), and a coach who
// says no to a school is not re-asked every pass until he caves (personality has to mean something).
// Coaches of teams still playing stay put until their season ends. The human AD's coaches can be
// hired away too (loyalty to a human AD counts extra): he gets an interim and hires his own.
'use strict';
const P = require('./program'), AD = require('./ad');
let x = 4242; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ROLES = ['HC', 'OC', 'DC', 'SC', 'RC', 'ST'], NAME = { HC: 'head coach', OC: 'offensive coordinator', DC: 'defensive coordinator', SC: 'strength coach', RC: 'recruiting coordinator', ST: 'special teams coach' };
const inc = t => (t.books && t.books.income) || (t.division === 'FCS' ? 8e6 : 10e6 + t.stars * 25e6);
const pct = t => t.w + t.l ? t.w / (t.w + t.l) : .5;
const busy = (t, night) => (t.inPlayoff && !t.out) || (t.bowl === 'pending' && night <= 2);
const pick = a => a[Math.floor(R() * a.length)];
const NFL = ['Kansas City', 'Philadelphia', 'Detroit', 'Baltimore', 'Buffalo', 'Green Bay', 'Houston', 'Pittsburgh', 'Chicago', 'Dallas', 'Denver', 'Seattle', 'Miami', 'Atlanta', 'Tennessee', 'Las Vegas', 'New York', 'Los Angeles', 'Jacksonville', 'Cleveland', 'Carolina', 'Arizona'];
// what a school at this level actually pays: a coach takes less to run a smaller program
const payCap = (t, role) => { const hc = t.division === 'FCS' ? .7e6 : ({ 1: 1.2e6, 2: 2e6, 3: 3.5e6, 4: 6e6, 5: 9e6, 6: 13e6 })[t.stars] || 3e6; return role === 'HC' ? hc : hc * .25; };
const tenure = (c, season) => c.since ? Math.max(1, season - c.since + 1) : 4;   // initial staffs are established

function interim(t, role, old) {   // a staff member steps up for now
  const c = P.makeCoach(role, Math.max(40, (old ? old.ovr : 60) - 8 - R() * 6)); c.interim = 1; c.taken = 1;
  if (role === 'HC') { c.off = t.off; c.def = t.def; } if (role === 'OC') c.off = t.off; if (role === 'DC') c.def = t.def;
  P.hire(t, c, 1); c.salary = Math.min(c.salary, payCap(t, role)); return c;
}
const stamp = (c, t, season, how) => { c.lastTeam = t.i; c.lastDiv = t.division; c.lastSeason = season; c.how = how; };   // Dec 30 coach archive: departed HCs keep last school/record on Coach records
function move(c, to, role, season) {   // a coach changes jobs (maybe a promotion: OC/DC -> HC)
  const displaced = to.staff[role];
  if (displaced && displaced !== c && displaced.interim) { displaced.taken = 0; delete displaced.interim; displaced.firedFrom = to.name; displaced.firedSeason = season; stamp(displaced, to, season, 'Interim'); }   // interim goes to market, not orphaned taken=1
  if (c.role !== role) { if (role === 'HC') { c.off = c.off || to.off; c.def = c.def || to.def; } c.role = role; }
  c.ask = Math.min(Math.round(P.askingSalary(c) * 1.1), payCap(to, role)); c.taken = 1; delete c.firedFrom; delete c.firedSeason; delete c.firedNight; delete c.how; delete c.gone;
  if (season) { c.since = season + 1; c.hired = season; }
  P.hire(to, c, role === 'HC' ? 5 : 4);
  to.install = to.install || {};
  if (role === 'OC' || role === 'HC') { if (c.off && to.off !== c.off && role === 'OC') { to.install.off = 8; to.off = c.off; } }
  if (role === 'DC') { if (to.def !== c.def) to.install.def = 8; to.def = c.def; }
  if (role === 'HC') to.churn = (to.churn || 0) + 1;
}
function fire(t, role, L, n, say, why) {
  const old = t.staff[role]; if (!old || old.interim) return null;
  old.taken = 0; old.firedFrom = t.name; old.firedSeason = L.season; old.firedNight = n; stamp(old, t, L.season, 'Fired');
  if (old.years > 1) t.cash -= Math.round(old.salary * (old.years - 1) * .5);   // buyout: half the remaining deal
  interim(t, role, old); t.carousel = L.season;
  if (why) say(why(old));
  return old;
}
function night(L, n) {
  const T = L.teams, news = [], say = txt => news.push({ s: L.season, txt });
  const free = t => !busy(t, n);
  // 0. Computer ADs protect winners before the carousel: extend a coach down to his last year
  //    who is meeting expectations, so nobody poaches him (ADs trying to win, not just react).
  if (n === 1) for (const t of T) { if (t.human) continue; const exp = AD.EXPECT[t.stars];
    for (const role of ['HC', 'OC', 'DC']) { const c = t.staff[role]; if (!c || c.interim || (c.years || 0) > 1 || c.ext === L.season) continue;
      if (pct(t) >= exp - .05 && R() < .8) { c.years = (c.years || 0) + 3; c.salary = Math.round(Math.min(c.salary * 1.15, payCap(t, role))); c.ext = L.season; } } }
  // 1. Firings: judged the first night a team's season is over, once a year. Patience by tenure
  //    (year 1 almost never, year 3+ the hot seat is real -- like the modern game), expectations
  //    by program stars, last year counts too, a huge buyout slows the trigger, a playoff/bowl
  //    win protects. When the HC goes, his coordinators usually go with him.
  for (const t of T) {
    if (t.human || busy(t, n) || t.fireCheck === L.season) continue;
    t.fireCheck = L.season;
    const exp = AD.EXPECT[t.stars], h = t.history || [], prev = h[h.length - 1], hc = t.staff.HC, yrs = tenure(hc, L.season);
    const miss = exp - pct(t), prevMiss = yrs >= 2 && prev ? exp - (prev.w || 0) / Math.max(1, (prev.w || 0) + (prev.l || 0)) : 0;   // Dec 28: history is {w,l} -- prev.wins was NaN, two-straight-misses never fired
    const buyout = hc.years > 1 ? hc.salary * (hc.years - 1) * .5 : 0;
    let odds = clamp((miss - .04) * 2.1, 0, .92) * (yrs === 1 ? .06 : yrs === 2 ? .45 : yrs === 3 ? .85 : 1);
    if (prevMiss > .12 && miss > .05) odds += .2;                       // two straight misses: patience gone
    if (t.w <= 2 && yrs >= 3) odds += .2;                                // rock bottom, even at a small school
    if (buyout > inc(t) * .18) odds *= .55;                              // the check is too big to write lightly
    if ((t.playoffWins || 0) > 0 || t.bowlWin) odds *= .25;              // January win buys another year
    if (!hc.interim && R() < odds) {
      fire(t, 'HC', L, n, say, old => `🔥 ${t.name} fires head coach ${old.name} after a ${t.w}-${t.l} season`);
      for (const role of ['OC', 'DC']) if (R() < .65) fire(t, role, L, n, say, old => `${t.name} parts ways with ${NAME[role]} ${old.name} too`);
      continue;
    }
    const g = t.games.length || 1, pf = t.games.reduce((a, x) => a + x.us, 0) / g, pa = t.games.reduce((a, x) => a + x.them, 0) / g;
    for (const [role, bad] of [['OC', pf < 20], ['DC', pa > 33]]) if (bad && R() < (pct(t) < exp ? .55 : .25))
      fire(t, role, L, n, say, old => `${t.name} parts ways with ${NAME[role]} ${old.name}`);
  }
  // 2. The NFL comes calling -- rarely, like real life (~0-1 HC and a few coordinators a year,
  //    capped so one wild winter can't strip the sport).
  if (!L.nfl || L.nfl.s !== L.season) L.nfl = { s: L.season, hc: 0, co: 0 };
  for (const t of T) { if (!free(t) || t.division !== 'FBS') continue;
    for (const role of ['HC', 'OC', 'DC']) { const c = t.staff[role]; if (!c || c.interim || c.hired === L.season || c.ext === L.season) continue;
      if (role === 'HC' ? L.nfl.hc >= 1 : L.nfl.co >= 4) continue;
      const odds = (role === 'HC' ? .0022 : .004) * Math.max(0, c.ovr - 80) * (pct(t) >= .67 ? 1.6 : .5) * (t.inPlayoff ? 1.5 : 1);
      if (R() < odds) { interim(t, role, c); c.gone = 1; stamp(c, t, L.season, 'NFL'); if (role === 'HC' && ((c.cw || 0) + (c.cl || 0))) c.taken = 1;   // archived HC: record stays, unhireable t.carousel = L.season; if (role === 'HC') L.nfl.hc++; else L.nfl.co++;
        say(role === 'HC' ? `🏈 NFL: ${t.name} head coach ${c.name} leaves to become head coach in ${pick(NFL)}` : `🏈 NFL: ${t.name} ${NAME[role]} ${c.name} takes the same job in ${pick(NFL)}`); } } }
  for (let i = L.pool.length - 1; i >= 0; i--) { const c = L.pool[i]; if (c.gone && !(c.role === 'HC' && ((c.cw || 0) + (c.cl || 0)))) L.pool.splice(i, 1); }   // NFL HCs with a record stay archived in pool
  // 3. Openings get filled (computer schools; best openings first), spread over the 5 nights so
  //    the carousel flows instead of finishing on night 1. Domino openings wait until tomorrow.
  const fillOdds = [.55, .75, .9, 1][n - 1] || 1;   // 4 postseason nights (Bobby Dec 29), night 4 fills
  const openNow = new Set(T.filter(t => !t.human && free(t) && ROLES.some(r => t.staff[r] && t.staff[r].interim)));
  const open = [...openNow].sort((a, b) => b.stars - a.stars || pct(b) - pct(a));
  for (const t of open) for (const role of ROLES) { const cur = t.staff[role]; if (!cur || !cur.interim) continue;
    if (R() >= fillOdds) continue;   // the search takes another day
    const cap = inc(t) * (role === 'HC' ? .08 : role === 'RC' || role === 'SC' || role === 'ST' ? .008 : .02);
    const afford = c => Math.min(c.ask * 1.1, payCap(t, role)) <= Math.max(cap, cur.salary * 2);   // Dec 24 audit: was always true (payCap on both sides)
    let best = null, from = null, score = -1;
    // (a) poach from other schools: HC from a smaller FBS/FCS program (or a lateral jumper at the
    //     top), coordinators promoted from good programs, same-role from smaller schools
    for (const o of T) { if (o === t || !free(o)) continue;
      const lateral = t.stars >= 5 && o.stars === t.stars && pct(o) >= .6;
      const cand = role === 'HC' ? [['HC', o.staff.HC, o.division === 'FCS' ? t.division === 'FBS' : (o.stars < t.stars || lateral)], ['OC', o.staff.OC, o.stars >= t.stars - 1], ['DC', o.staff.DC, o.stars >= t.stars - 1]] : [[role, o.staff[role], o.stars < t.stars]];
      for (const [r, c, ok] of cand) { if (!ok || !c || c.interim || c.hired === L.season || c.ext === L.season) continue;
        if ((c.noGo || []).includes(L.season + ':' + t.name)) continue;   // he already said no to this school
        let sc = c.ovr + (r === 'HC' ? pct(o) * 6 : pct(o) * 4) + (r !== role ? 1 : 0);
        sc += role === 'HC' ? ((c.recruit || 65) + (c.develop || 65) - 130) / 10 : ((c.calls || 65) - 65) / 8;   // ADs hire for the job, not just the ovr
        if (c.age > 62) sc -= (c.age - 62) * .4;
        if (sc > score && c.ovr > cur.ovr && afford(c) && c.ovr >= 52 + t.stars * 3) { score = sc; best = c; from = [o, r]; } } }
    // (b) or the open market: fired retreads and pool coaches (not the night they were fired --
    //     human ADs get their shot at them in the Carousel tab first)
    for (const c of L.pool) { if (c.role !== role || c.taken || !afford(c)) continue;
      if (c.ovr > 62 + t.stars * 5 + (t.division === 'FBS' ? 6 : 0)) continue;   // Dec 24 audit: no 93-ovr HC landing at a small FCS school for capped pay
      if (c.firedSeason === L.season && n <= (c.firedNight || 1)) continue;
      let sc = c.ovr + 9 + (role === 'HC' ? ((c.recruit || 65) + (c.develop || 65) - 130) / 10 : ((c.calls || 65) - 65) / 8);
      if (c.age > 62) sc -= (c.age - 62) * .4;
      if (sc > score && c.ovr > cur.ovr) { score = sc; best = c; from = null; } }
    if (!best) continue;
    if (from) { const pers = best.pers || 'Ambitious';   // personalities: loyal coaches stay, jumpers jump -- asked once
      let noOdds = pers.startsWith('Nick Saban') || pers.startsWith('Bob Stoops') ? .9 : pers.startsWith('Dabo Swinney') ? .85 : pers === 'Loyal' ? .75 : pers === 'Homebody' ? .65 : pers === 'Program builder' ? .55 : pers.startsWith('Lane Kiffin') ? 0 : pers === 'Jumper' ? .05 : pers === 'Money talks' ? .15 : .25;
      if (from[0].human) noOdds = Math.min(.97, noOdds + .35);   // he works for a human AD: harder to pry loose
      if (from[1] === 'HC' && from[0].stars === t.stars) noOdds = Math.min(.97, noOdds + .3);   // lateral move needs a real reason
      if (R() < noOdds) { (best.noGo = best.noGo || []).push(L.season + ':' + t.name); continue; } }
    if (from) { const [o, r] = from; interim(o, r, best); o.carousel = L.season; }
    move(best, t, role, L.season);
    say(role === 'HC' ? (from ? `✍️ ${t.name} hires ${best.name} as head coach from ${from[0].name}${from[1] !== 'HC' ? ` (was ${NAME[from[1]]})` : ''}` : `✍️ ${t.name} hires ${best.name} as head coach`)
      : `${t.name} hires ${NAME[role]} ${best.name}${from ? ` from ${from[0].name}` : ''}`);
    // a new head coach often brings his own coordinators
    if (role === 'HC' && from) for (const r2 of ['OC', 'DC']) { const c2 = t.staff[r2];
      if (c2 && !c2.interim && c2.hired !== L.season && c2.ext !== L.season && R() < .5)
        fire(t, r2, L, n, say, old => `${t.name} parts ways with ${NAME[r2]} ${old.name} as the new staff takes shape`); }
  }
  // tell the human AD when his staff changes
  for (const t of T) if (t.human) for (const role of ROLES) { const c = t.staff[role]; if (c && c.interim && !c.told) { c.told = 1; say(`📣 ${t.name} needs a new ${NAME[role]}: an interim fills in until the athletic director hires one`); } }
  return news;
}
// offseason: any interim still in place gets replaced (human schools too, so nobody starts a season shorthanded)
function settle(L, log) {
  for (const t of L.teams) for (const role of ROLES) { const cur = t.staff[role]; if (!cur || !cur.interim) continue;
    let best = null; const cap = Math.max(inc(t) * (role === 'HC' ? .08 : role === 'RC' || role === 'SC' || role === 'ST' ? .008 : .02), payCap(t, role), cur.salary * 2);
    for (const c of L.pool) if (c.role === role && !c.taken && c.ovr <= 62 + t.stars * 5 + (t.division === 'FBS' ? 6 : 0) && Math.min(c.ask, payCap(t, role)) <= cap && (!best || c.ovr > best.ovr)) best = c;
    if (best && best.ovr > cur.ovr) { move(best, t, role, L.season); log.push(`${t.name} hires ${NAME[role]} ${best.name}`); } else { delete cur.interim; cur.years = 3; cur.since = L.season + 1; } }
}
module.exports = { interim, night, settle, payCap, setSeed: v => { x = v % 2147483646 + 1; } };
