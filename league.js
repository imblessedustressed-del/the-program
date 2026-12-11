// The league as a saveable state machine: one step = one game day (or the postseason / offseason).
// State is plain JSON so the runner can load it, step it and save it.
'use strict';
const AW = require('./awards'), PO = require('./polls'), SE = require('./season'), RC = require('./recruit'), P = require('./program'), AD = require('./ad'), RS = require('./roster');

// ---------- save / load ----------
function save(L) {
  const T = L.teams, ti = t => t ? t.i : null;
  const coachId = c => c ? c.id : null;
  return {
    season: L.season, phase: L.phase, round: L.round, seed: L.seed, day: L.day,
    schedule: L.schedule.map(r => r.map(([h, a]) => [ti(h), ti(a)])),
    pool: L.pool.map(c => ({ ...c })),
    teams: T.map(t => ({
      ...strip(t), games: t.games.map(g => ({ ...g, opp: ti(g.opp) })), signed: (t.signed || []).map(r => r.id),
      staff: Object.fromEntries(Object.entries(t.staff).map(([k, c]) => [k, coachId(c)])),
    })),
    cls: L.cls.map(r => ({ ...r, interest: [...r.interest].map(([t, v]) => [t.i, Math.round(v)]), visited: [...r.visited].map(ti), committed: ti(r.committed) })),
    news: L.news.slice(-200), last: L.last, polls: L.polls, cfpOrder: L.cfpOrder, awards: L.awards, preAwards: L.preAwards,
  };
}
const SKIP = new Set(['board', 'bonus', 'staff', 'games', 'signed']);
const strip = t => Object.fromEntries(Object.entries(t).filter(([k]) => !SKIP.has(k)));
function load(S) {
  const pool = S.pool, byId = new Map(pool.map(c => [c.id, c]));
  const T = S.teams.map(t => ({ ...t }));
  T.forEach((t, i) => { t.i = i; t.staff = Object.fromEntries(Object.entries(S.teams[i].staff).map(([k, id]) => [k, byId.get(id)])); });
  T.forEach((t, i) => { t.games = S.teams[i].games.map(g => ({ ...g, opp: T[g.opp] })); });
  const cls = S.cls.map(r => ({ ...r, interest: new Map(r.interest.map(([i, v]) => [T[i], v])), visited: new Set(r.visited.map(i => T[i])), committed: r.committed == null ? null : T[r.committed] }));
  T.forEach((t, i) => { t.signed = S.teams[i].signed.map(id => cls[id]); });
  for (const t of T) if (!t.staff.SC) { let c = pool.find(c => c.role === 'SC' && !c.taken && Math.abs(c.ovr - (40 + t.stars * 9)) < 10); if (!c) { c = P.makeCoach('SC', 40 + t.stars * 9); c.id = Math.max(...pool.map(x => x.id || 0)) + 1; pool.push(c); } c.taken = 1; P.hire(t, c); }
  for (const t of T) for (const [old, a, b, na] of [['DL', 'DE', 'DT', 6], ['DB', 'CB', 'S', 7]]) {
    const g = t.roster.filter(p => p.pos === old).sort((x, y) => y.ovr - x.ovr); g.forEach((p, k) => { p.pos = k % 2 === 0 && g.filter(q => q.pos === a).length < na ? a : (g.filter(q => q.pos === b).length < 13 - na ? b : a); });
  }
  for (const r of cls) if (r.pos === 'DL') r.pos = r.id % 2 ? 'DE' : 'DT'; else if (r.pos === 'DB') r.pos = r.id % 13 < 7 ? 'CB' : 'S';
  if (S.season === 1 && S.day === 0 && T.every(t => !t.cash)) for (const t of T) { t.nil = P.startNil(t); t.cash = P.startCash(t); }
  if (pool.filter(c => c.role === 'SC' && !c.taken).length < 30) for (let k = 0; k < 60; k++) { const c = P.makeCoach('SC'); c.id = Math.max(...pool.map(x => x.id || 0)) + 1; pool.push(c); }
  return { ...S, pool, teams: T, cls, schedule: S.schedule.map(r => r.map(([h, a]) => [T[h], T[a]])) };
}

// ---------- new league ----------
function create(schools, seed = 1) {
  SE.seed(seed);
  const T = SE.setup(schools), pool = SE.setup.pool;
  for (const r of ['HC', 'OC', 'DC', 'RC', 'SC']) for (let k = 0; k < 60; k++) pool.push(P.makeCoach(r)); // coaches out of work, ready to hire
  let id = 1; for (const c of pool) c.id = id++; for (const t of T) for (const k in t.staff) if (!t.staff[k].id) { t.staff[k].id = id++; pool.push(t.staff[k]); }
  T.forEach((t, i) => { t.i = i; t.id = i; t.games = []; t.att = []; t.w = 0; t.l = 0; t.signed = []; t.cash = P.startCash(t); });
  const L = { season: 1, phase: 'regular', round: 0, day: 0, seed, pool, teams: T, news: [], last: null };
  newSeason(L);
  return L;
}
function newSeason(L) {
  const T = L.teams;
  for (const t of T) { t.ts = null; for (const p of t.roster) delete p.ss; for (const k in t.staff) if (t.staff[k]) { t.staff[k].sw = 0; t.staff[k].sl = 0; }
    t.w = 0; t.l = 0; t.cw = 0; t.cl = 0; t.games = []; t.att = []; t.inPlayoff = 0; t.playoffWins = 0; t.bowl = 0; t.seed = 0; t.recruitActs = t.human ? [] : undefined; }
  T.forEach((t, i) => t.i = i);
  L.schedule = SE.schedule(T); L.cls = RC.makeClass(T); L.cls.forEach((r, i) => r.id = i);
  L.round = 0; L.phase = 'regular';
  for (const t of T) t.power = 0; L.polls = null; rankAll(L); PO.update(L);
}

// ---------- human decisions (from the website), applied before each step ----------
function apply(L, acts) {
  const out = [];
  for (const a of acts) {
    const t = L.teams[a.team]; if (!t || !t.human) { out.push([a.id, 'not your team']); continue; }
    if (a.kind === 'plans') { if (a.oplan) t.oplan = a.oplan; if (a.dplan) t.dplan = a.dplan; }
    else if (a.kind === 'recruit') t.recruitActs = (a.list || []).slice(0, 25).filter(x => ['offer', 'visit', 'nil'].includes(x.how));
    else if (a.kind === 'nil') t.nil = Math.max(0, Math.min(30e6, +a.amount || 0));
    else if (a.kind === 'facilities') { const amt = Math.max(0, Math.min(t.cash, +a.amount || 0)); t.cash -= amt; t.facilities = Math.min(100, t.facilities + amt / 1.2e6); }
    else if (a.kind === 'depth' && (a.pos === 'KR' || a.pos === 'PR')) { const k = a.pos.toLowerCase(); if (a.auto) delete t[k]; else t[k] = (a.order || [])[0]; }
    else if (a.kind === 'depth') {   // the AD sets his own depth chart at a position, or hands it back to the staff
      const pl = t.roster.filter(p => p.pos === a.pos); for (const p of pl) delete p.ds;
      if (!a.auto) (a.order || []).forEach((n, k) => { const p = pl.find(p => p.name === n && !p._u); if (p) { p.ds = k; p._u = 1; } });
      for (const p of pl) delete p._u;
    }
    else if (a.kind === 'hire') {
      const c = L.pool.find(c => c.id === a.coach && !c.taken); if (!c) { out.push([a.id, 'coach not available']); continue; }
      const old = t.staff[c.role]; if (old) old.taken = 0; c.taken = 1; P.hire(t, c);
      t.install = t.install || {};
      if (c.role === 'OC') { if (t.off !== c.off) t.install.off = 8; t.off = c.off; } if (c.role === 'DC') { if (t.def !== c.def) t.install.def = 8; t.def = c.def; }
      if (c.role === 'HC') { t.churn = (t.churn || 0) + 1; }   // head coach churn unsettles the roster
      if (old && old.years > 1) { const buy = Math.round(old.salary * (old.years - 1) * .5); t.cash -= buy; L.news.push({ s: L.season, txt: `${t.name} pays ${old.name} a $${(buy / 1e6).toFixed(1)}M buyout` }); }
      L.news.push({ s: L.season, txt: `${t.name} hires ${c.name} as ${P.ROLES[c.role]}` });
    }
    out.push([a.id, 'ok']);
  }
  return out;
}

// ---------- one step ----------
function step(L) {
  SE.seed((L.seed || 1) + (L.day + 1) * 7919 + L.season * 104729); // fresh random numbers every game day
  const T = L.teams, results = [];
  if (L.phase === 'regular') {
    for (const [h, a] of L.schedule[L.round]) {
      const r = SE.play(h, a), conf = h.division === a.division && h.conference === a.conference && h.conference !== 'Independent';
      if (conf) { (r.score[0] > r.score[1] ? (h.cw++, a.cl++) : (a.cw++, h.cl++)); }
      results.push(gameRow(L, r, h, a, conf));
    }
    // players get better during the season: young players most, a good strength coach adds a lot
    for (const t of T) { const sc = t.staff.SC ? t.staff.SC.ovr : 55, base = .02 + (sc - 50) / 900;
      for (const p of t.roster) if (p.ovr < 99 && Math.random() < base * ({ FR: 1.6, SO: 1.3, JR: 1, SR: .7 }[p.yr] || 1)) p.ovr++; }
    RC.recruitDay(T, L.cls, L.round, null, []);
    L.round++; L.day++;
    if (L.round >= 12) L.phase = 'post';
    rankAll(L); PO.update(L);
  } else if (L.phase === 'post') {
    const log = [];
    const all = rankAll(L), fcs = all.filter(t => t.division === 'FCS');
    const aw = AW.award(L); L.awards = (L.awards || []).filter(a => a.season !== L.season).concat([aw]).slice(-30);   // awards on the regular season, before the playoff
    if (aw.heisman[0]) L.news.push({ s: L.season, txt: `${aw.heisman[0].n} (${T[aw.heisman[0].t].name} ${aw.heisman[0].pos}) wins the Heisman Trophy` });
    const com = PO.committee(L).order, fbs = com;                       // the committee seeds the FBS playoff
    const champ = SE.playoff(fbs, 'FBS', log), fcsChamp = SE.playoff(fcs, 'FCS', log);
    SE.bowls(fbs, log);
    RC.signingDay(T, L.cls, log);
    for (const t of T) { const s = { home: t.att.length, att: t.att, wins: t.w, losses: t.l, inPlayoff: t.inPlayoff, playoffWins: t.playoffWins, bowl: t.bowl }; t.books = P.seasonBooks(t, s); t.growth = P.endSeason(t, s, t.books); }
    L.news.push({ s: L.season, txt: `${champ.name} win the national championship` }, { s: L.season, txt: `${fcsChamp.name} win the FCS championship` });
    if (champ.staff.HC) champ.staff.HC.titles = (champ.staff.HC.titles || 0) + 1;
    L.post = log; L.champ = champ.i; L.fcsChamp = fcsChamp.i; L.classes = RC.classRank(T).slice(0, 25).map(c => c.t.i);
    L.phase = 'off'; L.day++;
  } else { // offseason: AD moves, portal, aging, new season
    const log = [];
    for (const t of T) if (!t.human) AD.aiOffseason(t, L.pool, log);
    AD.agePool(L.pool); let id = Math.max(...L.pool.map(c => c.id || 0)) + 1; for (const c of L.pool) if (!c.id) c.id = id++;
    for (const t of T) if (t.human) for (const k in t.staff) t.staff[k].years--;
    SE.offseason(T); L.news.push(...log.slice(0, 60).map(txt => ({ s: L.season, txt })));
    L.season++; L.day++; newSeason(L);
  }
  L.last = new Date().toISOString();
  return results;
}
// projected strength before anyone has played: the roster's starters, the staff, the program
function projected(t) { const r = RS.ratings(t.roster), b = P.staffBonus(t.staff); return (r.qb * 1.5 + r.rb * .7 + r.wr + r.ol * 1.3 + r.dl * 1.2 + r.lb * .8 + r.db * 1.2) / 7.7 + (b.off + b.def) / 2 + t.stars * .6; }
function rankAll(L) {
  if (L.teams.every(t => !t.games.length)) {   // preseason: rank on paper
    const all = L.teams.slice().sort((a, b) => (b.division === 'FBS') - (a.division === 'FBS') || projected(b) - projected(a));
    for (const d of ['FBS', 'FCS']) all.filter(t => t.division === d).forEach((t, i) => { t.proj = projected(t); });
    const top = L.teams.map(t => t.proj).sort((a, b) => b - a)[0];
    for (const t of L.teams) t.power = (t.proj - top) * 2 + 120 - (t.division === 'FCS' ? 8 : 0);
    const ord = L.teams.slice().sort((a, b) => b.power - a.power); ord.forEach((t, i) => t.rank = i + 1); return ord;
  }
  const all = SE.rank(L.teams); all.forEach((t, i) => t.rank = i + 1); return all;
}
function gameRow(L, r, h, a, conf) {
  const g = r.g, top = (i) => [...g.players].filter(([p]) => L.teams[[h, a][i].i].roster.includes(p)).map(([p, s]) => ({ n: p.name, pos: p.pos, ...s }))
    .filter(x => x.att || x.car >= 3 || x.rec >= 2 || x.sk || x.defint).sort((x, y) => (y.py || 0) + (y.ry || 0) + (y.recy || 0) - (x.py || 0) - (x.ry || 0) - (x.recy || 0)).slice(0, 8);
  return { season: L.season, round: L.round + 1, home: h.i, away: a.i, hs: r.score[0], as: r.score[1], att: r.att, conf, ot: g.ot,
    box: { st: g.st, players: [top(0), top(1)], injuries: g.injuries } };
}
module.exports = { create, save, load, step, apply, rankAll };
