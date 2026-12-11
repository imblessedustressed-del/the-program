// Recruiting (easy setup) and the transfer portal.
// Every school gets recruiting points each game day. Points go to recruits on its board; a recruit's interest in a
// school = points spent x how much he likes the school (program stars, home state, NIL, facilities, playing time).
// He commits once one school is well ahead; everyone left signs on signing day. The human AD only picks targets and
// uses three buttons: Offer (normal), Official Visit (one big boost per recruit), NIL Pitch (spends NIL money).
'use strict';
const RS = require('./roster');
let x = 99; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STAR_OVR = { 1: [45, 55], 2: [52, 61], 3: [58, 67], 4: [64, 73], 5: [70, 79] };
const FIRST = ['Jaylen','Marcus','Tyler','Devin','Caleb','Jalen','Isaiah','Trey','Cole','Mason','Elijah','Darius','Logan','Xavier','Bryce','Malik','Zion','Hunter','Jordan','Kendrick','Drew','Jace','Dante','Andre','Micah','Josiah','Kobe','Landon','Amari','Ashton','Braxton','Cade','Chase','DeAndre','Easton','Jabari','Jaxon','Kyler','Lamar','Mateo','Quincy','Tavion','Tristan','Tyree','Zeke'];
const LAST = ['Williams','Johnson','Carter','Mitchell','Brooks','Hayes','Reed','Coleman','Bryant','Harris','Sanders','Foster','Walker','Price','Jenkins','Barnes','Simmons','Bell','Wallace','Parker','Turner','Ellis','Graham','McCoy','Dawson','Shaw','Tatum','Odom','Banks','Battle','Bolden','Branch','Cobb','Daniels','Fields','Gaines','Glover','Hardy','Lyons','Newton','Ramsey','Stokes','Vaughn','Webb','Wiggins'];
const pick = a => a[Math.floor(R() * a.length)];
const STAR_SHARE = [.25, .35, .28, .10, .02];   // 1-5 star share of a recruiting class nationwide (about 30 five-stars a year)

// ---------- the class ----------
function makeClass(T) {
  const need = {}; for (const t of T) for (const pos in RS.POS) need[pos] = (need[pos] || 0) + Math.max(0, RS.POS[pos][0] - t.roster.filter(p => p.pos === pos && p.yr !== 'SR').length);
  const states = T.map(t => t.state), list = [];
  for (const pos in need) for (let i = 0; i < Math.round(need[pos] * 1.25); i++) {
    let r = R(), s = 1; for (let k = 0; k < 5; k++) { if (r < STAR_SHARE[k]) { s = k + 1; break; } r -= STAR_SHARE[k]; }
    const [lo, hi] = STAR_OVR[s];
    list.push({ id: list.length, name: pick(FIRST) + ' ' + pick(LAST), pos, stars: s, ovr: Math.round(lo + R() * (hi - lo)), state: pick(states), interest: new Map(), visited: new Set(), committed: null });
  }
  return list.sort((a, b) => b.stars - a.stars || b.ovr - a.ovr);
}
// how much a recruit likes a school (about 0.5 - 2.5)
function likes(r, t) {
  const fit = 1 - Math.abs(r.stars - Math.min(5, t.stars)) * .12 + (r.stars <= t.stars ? .1 : 0);   // aims for his level
  const home = r.state === t.state ? .35 : 0;
  const nil = Math.min(.5, t.nil / 30e6) * (r.stars / 3);                                         // stars care about NIL
  const fac = (t.facilities - 50) / 200;
  const room = t.roster.filter(p => p.pos === r.pos && p.yr !== 'SR').length < RS.POS[r.pos][0] ? .2 : -.15; // playing time
  return clamp(fit + home + nil + fac + room + t.stars * .12, .3, 3);
}
const points = t => 60 + t.stars * 15 + (t.staff.RC.recruit - 60) * 1.2;   // per game day
const slots = t => { const n = {}; for (const pos in RS.POS) n[pos] = Math.max(0, RS.POS[pos][0] - t.roster.filter(p => p.pos === pos && p.yr !== 'SR').length); return n; };

// ---------- computer recruiting: aim at recruits he can win at the spots he needs ----------
function aiBoard(t, cls, day) {
  const open = slots(t), board = [], lvl = Math.min(5, t.stars), reach = day >= 6 ? 2 : 1;   // later in the season he looks a level lower
  const mine = new Map(); for (const r of t.signed) mine.set(r.pos, (mine.get(r.pos) || 0) + 1);
  for (const pos in open) {
    const need = open[pos] - (mine.get(pos) || 0); if (need <= 0) continue;
    const score = r => { const me = r.interest.get(t) || 0; let rivals = 0; for (const [s, v] of r.interest) if (s !== t && v > me) rivals++; return likes(r, t) * r.ovr / (1 + rivals * .5); };
    const c = cls.filter(r => r.pos === pos && !r.committed && r.stars <= lvl + (R() < .2 ? 1 : 0) && r.stars >= lvl - reach).sort((a, b) => score(b) - score(a));
    board.push(...c.slice(0, need * 3));
  }
  return board.sort((a, b) => b.stars - a.stars || R() - .5).slice(0, 45);
}
function spend(t, r, pts, how) {
  let v = pts * likes(r, t);
  if (how === 'visit' && !r.visited.has(t)) { v *= 4; r.visited.add(t); }
  if (how === 'nil') { const cost = 25e3 * r.stars * r.stars; if (t.nilLeft >= cost) { t.nilLeft -= cost; v *= 2.5; } }
  r.interest.set(t, (r.interest.get(t) || 0) + v);
}
// one game day of recruiting. human = { team, actions: [{id, how}] } (how: offer | visit | nil)
function recruitDay(T, cls, day, human, log) {
  for (const t of T) {
    if (day === 0) { t.board = null; t.nilLeft = t.nil * .5; t.signed = []; }   // half the collective is for recruits
    if (human && t === human.team) {
      if (human.plan) human.actions = human.plan(cls, day, t) || [];
      const acts = human.actions.filter(a => !cls[a.id].committed);
      for (const a of acts) spend(t, cls[a.id], points(t) / Math.max(1, acts.length) * 1.1, a.how);
      continue;
    }
    if (!t.board || day % 2 === 0 || t.board.filter(r => !r.committed).length < 10) t.board = aiBoard(t, cls, day);
    // give up on recruits where he is well behind, keep the ones he can win; spread over up to 20
    const lead = r => Math.max(0, ...[...r.interest].filter(([s]) => s !== t).map(([, v]) => v));
    const live = t.board.filter(r => !r.committed && !(day >= 3 && (r.interest.get(t) || 0) < lead(r) * .6)); if (!live.length) continue;
    const top = live.slice(0, 20);
    for (const r of top) spend(t, r, points(t) / top.length, !r.visited.has(t) && R() < .15 ? 'visit' : r.stars >= 4 && R() < .3 ? 'nil' : 'offer');
  }
  // commitments: a clear leader, enough interest, and a school with a spot left
  for (const r of cls) {
    if (r.committed) continue;
    const top = [...r.interest].sort((a, b) => b[1] - a[1]); if (!top.length) continue;
    const [t, v] = top[0], second = top[1] ? top[1][1] : 0;
    if (v > 120 + r.stars * 40 && v > second * 1.25 && t.signed.filter(p => p.pos === r.pos).length < slots(t)[r.pos]) commit(r, t, log);
  }
}
function commit(r, t, log) { r.committed = t; t.signed.push(r); if (log && r.stars >= 5) log.push(`5★ ${r.pos} ${r.name} commits to ${t.name}`); }
// signing day: the rest pick the best school that still has room; leftover spots are walk-ons
function signingDay(T, cls, log) {
  for (const r of cls) {
    if (r.committed) continue;
    const ord = [...r.interest].sort((a, b) => b[1] - a[1]);
    for (const [t] of ord) if (t.signed.filter(p => p.pos === r.pos).length < slots(t)[r.pos]) { commit(r, t, log); break; }
  }
  for (const r of cls) if (!r.committed) { // nobody recruited him: lands with a school that needs his spot
    const t = T.filter(t => t.signed.filter(p => p.pos === r.pos).length < slots(t)[r.pos]).sort((a, b) => Math.abs(a.stars - r.stars) - Math.abs(b.stars - r.stars))[0];
    if (t) commit(r, t, null);
  }
}
const toPlayer = r => ({ name: r.name, pos: r.pos, yr: 'FR', stars: r.stars, ovr: r.ovr, run: r.pos === 'QB' ? Math.round(r.ovr - 15 + R() * 25) : undefined, inj: 0 });
function classRank(T) { // 247-style points: the best 20 commits
  return T.map(t => ({ t, pts: t.signed.map(r => r.ovr + r.stars * 10).sort((a, b) => b - a).slice(0, 20).reduce((a, b) => a + b, 0) })).sort((a, b) => b.pts - a.pts);
}

// ---------- transfer portal (2-day window after the season) ----------
// Players who aren't starting and are good enough to start elsewhere may leave; schools with open spots and NIL money win them.
function portal(T, log) {
  const pool = [];
  for (const t of T) {
    const d = RS.depth(t.roster);
    for (const pos in d) d[pos].forEach((p, i) => {
      if (p.yr === 'SR' || i < RS.POS[pos][1]) return;                       // starters and seniors stay
      const chance = .06 + (p.stars > t.stars ? .1 : 0) + (i >= RS.POS[pos][1] + 2 ? .06 : 0);
      if (R() < chance) { t.roster.splice(t.roster.indexOf(p), 1); p.from = t.name; pool.push(p); }
    });
  }
  pool.sort((a, b) => b.ovr - a.ovr);
  for (const p of pool) {
    const best = T.filter(t => { const d = RS.depth(t.roster)[p.pos]; return d.length < RS.POS[p.pos][0] + 1 && (d.length < RS.POS[p.pos][1] || d[RS.POS[p.pos][1] - 1].ovr < p.ovr); })
      .map(t => ({ t, v: t.stars + Math.min(2, t.nil / 10e6) + R() })).sort((a, b) => b.v - a.v)[0];
    if (best) { best.t.roster.push(p); if (log && p.ovr >= 80) log.push(`Portal: ${p.pos} ${p.name} (${p.ovr}) ${p.from} -> ${best.t.name}`); }
  }
  return pool.length;
}
module.exports = { makeClass, recruitDay, signingDay, toPlayer, classRank, portal, likes, points };
