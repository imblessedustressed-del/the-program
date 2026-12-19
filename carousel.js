// The coaching carousel: runs each postseason night (owner, Dec 12, 2026).
// Night 1: firings ("Black Monday"). Every night: the NFL raids a few coaches, schools fill openings
// from coordinators, FCS head coaches and smaller-school head coaches (dominoes), else the coach pool.
// Coaches of teams still playing (playoff, or a bowl on night 1-2) stay put until their season ends.
// The human AD's coaches can be hired away too: he gets an interim coach and hires his own (Coaches page);
// any interim left at the offseason is replaced automatically.
'use strict';
const P = require('./program'), AD = require('./ad');
let x = 4242; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const ROLES = ['HC', 'OC', 'DC', 'SC', 'RC', 'ST'], NAME = { HC: 'head coach', OC: 'offensive coordinator', DC: 'defensive coordinator', SC: 'strength coach', RC: 'recruiting coordinator', ST: 'special teams coach' };
const inc = t => (t.books && t.books.income) || (t.division === 'FCS' ? 8e6 : 10e6 + t.stars * 25e6);
const pct = t => t.w + t.l ? t.w / (t.w + t.l) : .5;
const busy = (t, night) => (t.inPlayoff && !t.out) || (t.bowl === 'pending' && night <= 2);
const pick = a => a[Math.floor(R() * a.length)];
const NFL = ['Kansas City', 'Philadelphia', 'Detroit', 'Baltimore', 'Buffalo', 'Green Bay', 'Houston', 'Pittsburgh', 'Chicago', 'Dallas', 'Denver', 'Seattle', 'Miami', 'Atlanta', 'Tennessee', 'Las Vegas', 'New York', 'Los Angeles', 'Jacksonville', 'Cleveland', 'Carolina', 'Arizona'];

function interim(t, role, old) {   // a staff member steps up for now
  const c = P.makeCoach(role, Math.max(40, (old ? old.ovr : 60) - 8 - R() * 6)); c.interim = 1; c.taken = 1;
  if (role === 'HC') { c.off = t.off; c.def = t.def; } if (role === 'OC') c.off = t.off; if (role === 'DC') c.def = t.def;
  P.hire(t, c, 1); return c;
}
function move(c, to, role) {   // a coach changes jobs (maybe a promotion: OC/DC -> HC)
  if (c.role !== role) { if (role === 'HC') { c.off = c.off || to.off; c.def = c.def || to.def; } c.role = role; }
  c.ask = Math.round(P.askingSalary(c) * 1.1); c.taken = 1; delete c.firedFrom; delete c.firedSeason; P.hire(to, c, 5);
  to.install = to.install || {};
  if (role === 'OC' || role === 'HC') { if (c.off && to.off !== c.off && role === 'OC') { to.install.off = 8; to.off = c.off; } }
  if (role === 'DC') { if (to.def !== c.def) to.install.def = 8; to.def = c.def; }
  if (role === 'HC') to.churn = (to.churn || 0) + 1;
}
function night(L, n) {
  const T = L.teams, news = [], say = txt => news.push({ s: L.season, txt });
  const free = t => !busy(t, n);
  // 1. Black Monday: computer ADs fire head coaches who missed (two years running, or a disaster), and weak coordinators
  if (n === 1) for (const t of T) {
    if (t.human || busy(t, n)) continue;   // still playing (playoff/bowl): Black Monday waits
    const exp = AD.EXPECT[t.stars], h = t.history || [], prev = h[h.length - 1], yrs = t.hcSeasons || 0;
    const missed = pct(t) < exp - .15 && prev && prev.wins / Math.max(1, prev.wins + prev.losses) < exp - .15;
    if (((yrs >= 1 && missed) || pct(t) < exp - .35) && R() < (yrs >= 1 ? .85 : .5)) { const old = t.staff.HC; old.taken = 0; old.firedFrom = t.name; old.firedSeason = L.season; if (old.years > 1) t.cash -= Math.round(old.salary * (old.years - 1) * .5);
      interim(t, 'HC', old); t.hcSeasons = 0; t.carousel = L.season; say(`🔥 ${t.name} fires head coach ${old.name} after a ${t.w}-${t.l} season`); continue; }
    const g = t.games.length || 1, pf = t.games.reduce((a, x) => a + x.us, 0) / g, pa = t.games.reduce((a, x) => a + x.them, 0) / g;
    for (const [role, bad] of [['OC', pf < 21], ['DC', pa > 32]]) if (bad && pct(t) < exp - .1 && R() < .3) { const old = t.staff[role]; old.taken = 0; old.firedFrom = t.name; old.firedSeason = L.season; interim(t, role, old); t.carousel = L.season; say(`${t.name} parts ways with ${NAME[role]} ${old.name}`); }
  }
  // 2. The NFL comes calling (a few a night, best and winning coaches; nights 1-5 ~ 4-7 head coaches, ~10 coordinators a year)
  for (const t of T) { if (!free(t) || t.division !== 'FBS') continue;
    for (const role of ['HC', 'OC', 'DC']) { const c = t.staff[role]; if (!c || c.interim || c.hired === L.season || c.ext === L.season) continue;
      const odds = (role === 'HC' ? .012 : .02) * Math.max(0, c.ovr - 78) / 4 * (pct(t) >= .67 ? 1.6 : .6) * (t.inPlayoff ? 1.5 : 1);
      if (R() < odds) { interim(t, role, c); c.gone = 1; t.carousel = L.season;
        say(role === 'HC' ? `🏈 NFL: ${t.name} head coach ${c.name} leaves to become head coach in ${pick(NFL)}` : `🏈 NFL: ${t.name} ${NAME[role]} ${c.name} takes the same job in ${pick(NFL)}`); } } }
  for (let i = L.pool.length - 1; i >= 0; i--) if (L.pool[i].gone) L.pool.splice(i, 1);
  // 3. Openings get filled (computer schools; best openings first). Dominoes: a hired coach leaves an opening behind.
  for (let pass = 0; pass < 3; pass++) {
    const open = T.filter(t => !t.human && free(t) && ROLES.some(r => t.staff[r] && t.staff[r].interim)).sort((a, b) => b.stars - a.stars || pct(b) - pct(a));
    if (!open.length) break;
    for (const t of open) for (const role of ROLES) { const cur = t.staff[role]; if (!cur || !cur.interim) continue;
      const cap = inc(t) * (role === 'HC' ? .08 : role === 'RC' || role === 'SC' || role === 'ST' ? .008 : .02);
      let best = null, from = null, score = -1;
      // (a) poach from other schools: HC from smaller FBS or FCS head coaches who won, or coordinators of good programs
      for (const o of T) { if (o === t || !free(o) || o.human && R() < .5) continue;
        const cand = role === 'HC' ? [['HC', o.staff.HC, o.stars < t.stars - 0 && (o.division === 'FCS' || o.stars <= t.stars - 1)], ['OC', o.staff.OC, o.stars >= t.stars], ['DC', o.staff.DC, o.stars >= t.stars]] : [[role, o.staff[role], o.stars < t.stars]];
        for (const [r, c, ok] of cand) { if (!ok || !c || c.interim || c.hired === L.season || c.ext === L.season) continue; const sc = c.ovr + (r === 'HC' ? pct(o) * 12 + (o.division === 'FCS' ? 3 : 0) : pct(o) * 6) + (r !== role ? 1 : 0);
          if (sc > score && c.ovr > cur.ovr && c.ask * 1.1 <= Math.max(cap, cur.ask * 2) && c.ovr >= 55 + t.stars * 3) { score = sc; best = c; from = [o, r]; } } }
      // (b) or the open market
      for (const c of L.pool) if (c.role === role && !c.taken && c.ask <= Math.max(cap, cur.ask * 2) && c.ovr + 4 > score) { score = c.ovr + 4; best = c; from = null; }
      if (!best) continue;
      if (from) { const pers = best.pers || 'Ambitious';   // personalities: loyal coaches stay, jumpers jump
        const noOdds = pers.startsWith('Nick Saban') || pers.startsWith('Bob Stoops') ? .9 : pers.startsWith('Dabo Swinney') ? .85 : pers === 'Loyal' ? .75 : pers === 'Homebody' ? .65 : pers === 'Program builder' ? .55 : pers.startsWith('Lane Kiffin') ? 0 : pers === 'Jumper' ? .05 : pers === 'Money talks' ? .15 : .25;
        if (R() < noOdds) continue; }
      if (from) { const [o, r] = from; interim(o, r, best); o.carousel = L.season; }
      move(best, t, role); best.hired = L.season;
      say(role === 'HC' ? (from ? `✍️ ${t.name} hires ${best.name} as head coach from ${from[0].name}${from[1] !== 'HC' ? ` (was ${NAME[from[1]]})` : ''}` : `✍️ ${t.name} hires ${best.name} as head coach`)
        : `${t.name} hires ${NAME[role]} ${best.name}${from ? ` from ${from[0].name}` : ''}`);
    }
  }
  // tell the human AD when his staff changes
  for (const t of T) if (t.human) for (const role of ROLES) { const c = t.staff[role]; if (c && c.interim && !c.told) { c.told = 1; say(`📣 ${t.name} needs a new ${NAME[role]}: an interim fills in until the athletic director hires one`); } }
  return news;
}
// offseason: any interim still in place gets replaced (human schools too, so nobody starts a season shorthanded)
function settle(L, log) {
  for (const t of L.teams) for (const role of ROLES) { const cur = t.staff[role]; if (!cur || !cur.interim) continue;
    let best = null; const cap = Math.max(inc(t) * (role === 'HC' ? .08 : role === 'RC' || role === 'SC' || role === 'ST' ? .008 : .02), cur.ask * 2);
    for (const c of L.pool) if (c.role === role && !c.taken && c.ask <= cap && (!best || c.ovr > best.ovr)) best = c;
    if (best && best.ovr > cur.ovr) { move(best, t, role); log.push(`${t.name} hires ${NAME[role]} ${best.name}`); } else { delete cur.interim; cur.years = 3; } }
}
module.exports = { interim, night, settle, setSeed: v => { x = v % 2147483646 + 1; } };
