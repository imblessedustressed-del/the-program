// League runner: load state, apply the ADs' decisions, play one step, publish results. db = supabase-js client (service role).
'use strict';
const RS = require('../roster'), PO = require('../polls'), LG = require('../league'), AD = require('../ad'), P = require('../program');
const SCHOOLS = require('../data/schools.json');

const teamRow = (t, L) => ({
  id: t.i, name: t.name, nickname: t.nickname, division: t.division, conference: t.conference, stars: t.stars, colors: t.colors,
  city: t.city, state: t.state, stadium: t.stadium, seats: t.seats, w: t.w, l: t.l, cw: t.cw || 0, cl: t.cl || 0, rank: t.rank || null,
  detail: {
    kr: (RS.returner(t.roster, t.kr) || {}).name || null, pr: (RS.returner(t.roster, t.pr) || {}).name || null, krSet: !!t.kr, prSet: !!t.pr,
    proj: (() => { const g = t.w + t.l, w = g ? Math.round(12 * t.w / g) : 6, b = P.seasonBooks(t, { home: 6, wins: w, losses: 12 - w, playoffWins: 0 });   // this season's books at the current pace
      return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : v])); })(),
    // what the program is worth: about 3.5 years of revenue, plus its name, its buildings and its stadium (real valuations put Ohio State, Texas near $1B+)
    value: Math.round((P.seasonBooks(t, { home: 6, wins: 6, losses: 6, playoffWins: 0 }).income * 3.5 + t.prestige * 1.2e6 + t.facilities * 6e5 + t.seats * 250) / 1e5) * 1e5,
    off: t.off, def: t.def, oplan: t.oplan || 'Balanced', dplan: t.dplan || 'Balanced', hype: Math.round(t.hype), prestige: Math.round(t.prestige),
    facilities: Math.round(t.facilities), nil: Math.round(t.nil), cash: Math.round(t.cash), ticket: Math.round(t.ticket), brand: t.brand,
    staff: Object.fromEntries(Object.entries(t.staff).map(([k, c]) => [k, c && { id: c.id, name: c.name, ovr: c.ovr, age: c.age, recruit: c.recruit, develop: c.develop, calls: c.calls, off: c.off, def: c.def, salary: c.salary, years: c.years }])),
    roster: t.roster.map(p => [p.name, p.pos, p.yr, p.stars, p.ovr, p.inj || 0, (a => RS.ATTR.map(k => a[k]))(RS.attrs(p)), p.ds ?? null]),
    books: t.books ? Object.fromEntries(Object.entries(t.books).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : v])) : null,
    history: t.history, signed: (t.signed || []).map(r => r.id), board: t.human ? t.recruitActs || [] : undefined,
    seed: t.seed || null, inPlayoff: t.inPlayoff || 0, playoffWins: t.playoffWins || 0, bowl: t.bowl || 0, att: t.att,
  },
});

// season stats: player leaders, team stats, head coach records
function stats(L) {
  const P = []; for (const t of L.teams) for (const p of t.roster) if (p.ss) P.push([p, t]);
  const top = (f, n = 50, min = () => true) => P.filter(([p]) => min(p.ss) && f(p.ss) > 0).sort((a, b) => f(b[0].ss) - f(a[0].ss)).slice(0, n)
    .map(([p, t]) => ({ n: p.name, pos: p.pos, yr: p.yr, t: t.i, d: t.division, s: p.ss }));
  const lead = {
    pass: top(s => s.py, 50), passTD: top(s => s.ptd, 30), rate: top(s => s.att ? (s.py + 20 * s.ptd - 45 * s.int) / s.att : 0, 30, s => s.att >= 15 * (s.gp || 1)),
    rush: top(s => s.ry, 50), rushTD: top(s => s.rtd, 30), rec: top(s => s.recy, 50), recN: top(s => s.rec, 30), recTD: top(s => s.rectd, 30),
    sack: top(s => s.sk, 40), int: top(s => s.defint, 40),
  };
  const teams = L.teams.filter(t => t.ts).map(t => ({ t: t.i, d: t.division, ...t.ts }));
  const coaches = L.teams.map(t => { const c = t.staff.HC; return c && { t: t.i, d: t.division, n: c.name, ovr: c.ovr, off: c.off, def: c.def, sw: c.sw || 0, sl: c.sl || 0, cw: c.cw || 0, cl: c.cl || 0, ti: c.titles || 0 }; }).filter(Boolean);
  return { season: L.season, lead, teams, coaches, watch: require('../awards').watch(L) };
}
async function chunked(db, table, rows, n = 500, opts) {
  for (let i = 0; i < rows.length; i += n) { const { error } = await db.from(table).upsert(rows.slice(i, i + n), opts); if (error) throw new Error(table + ': ' + error.message); }
}

async function run(db, { init = false, publish = false } = {}) {
  const t0 = Date.now(), note = [];
  let { data: st, error } = await db.rpc('runner_state_get'); if (error) throw error;
  let L;
  if (!st || init) { L = LG.create(SCHOOLS, 20261211); note.push('new league'); }
  else L = LG.load(JSON.parse(st));
  // who runs which school
  const { data: mgrs } = await db.from('managers').select('*');
  const byTeam = new Map((mgrs || []).filter(m => m.team != null).map(m => [m.team, m]));
  for (const t of L.teams) t.human = byTeam.has(t.i) ? 1 : 0;
  const n0 = L.news.length;
  // decisions
  const { data: acts } = await db.from('actions').select('*').eq('status', 'pending').order('id');
  const res = LG.apply(L, (acts || []).map(a => ({ id: a.id, team: a.team, kind: a.kind, ...a.payload, user: a.user_id })).filter(a => byTeam.get(a.team) && byTeam.get(a.team).user_id === a.user));
  for (const [id, r] of res) await db.from('actions').update({ status: 'done', result: r }).eq('id', id);
  const phaseBefore = L.phase, seasonBefore = L.season;
  const games = init || publish ? [] : LG.step(L);
  if (init || (publish && L.round === 0)) { LG.rankAll(L); L.polls = null; }
  if (!L.polls) PO.update(L);
  // human ADs after the season: reputation and the hot seat
  if (phaseBefore === 'post') for (const m of mgrs || []) {
    const t = m.team != null && L.teams[m.team]; if (!t || !t.history || !t.history.length) continue;
    const ad = { rep: m.rep, heat: m.heat, seasons: (m.history || []).length, history: m.history || [], school: t };
    const fired = AD.adSeason(ad);
    await db.from('managers').update({ rep: Math.round(ad.rep), heat: Math.round(ad.heat), history: ad.history, team: fired ? null : m.team }).eq('user_id', m.user_id);
    if (fired) { await db.from('teams').update({ manager: null }).eq('id', t.i); t.human = 0; L.news.push({ s: L.season, txt: `${m.name} is fired as athletic director at ${t.name}` }); }
  }
  // publish
  const S = LG.save(L);
  if ((error = (await db.rpc('runner_state_put', { body: JSON.stringify(S) })).error)) throw error;
  await db.from('league').upsert({ id: 1, season: L.season, phase: L.phase, round: L.round, day: L.day, last_run: new Date().toISOString(), champ: L.champ ?? null, fcs_champ: L.fcsChamp ?? null, classes: L.classes || null, post: L.post || null, polls: L.polls || null, stats: stats(L), awards: L.awards || null });
  await chunked(db, 'teams', L.teams.map(t => ({ ...teamRow(t, L), manager: byTeam.get(t.i) ? byTeam.get(t.i).user_id : null })), 100);
  if (games.length) { const { error: e } = await db.from('games').insert(games.map(g => ({ season: g.season, round: g.round, home: g.home, away: g.away, hs: g.hs, aws: g.as, att: g.att, conf: g.conf, ot: g.ot, box: g.box }))); if (e) throw e; }
  if (init) await db.from('recruits').delete().gte('season', 0);
  else if (L.season !== seasonBefore) await db.from('recruits').delete().lt('season', L.season - 1);
  await chunked(db, 'recruits', L.cls.map(r => {
    const top = [...r.interest].sort((a, b) => b[1] - a[1]).slice(0, 5); const sum = top.reduce((a, x) => a + x[1], 0) || 1;
    return { season: L.season, id: r.id, name: r.name, pos: r.pos, stars: r.stars, ovr: r.ovr, state: r.state, committed: r.committed ? r.committed.i : null, top: top.map(([t, v]) => [t.i, Math.round(100 * v / sum)]) };
  }), 1000);
  await db.from('coaches').delete().gte('id', 0);
  await chunked(db, 'coaches', L.pool.map(c => ({ id: c.id, taken: !!c.taken, data: { name: c.name, role: c.role, ovr: c.ovr, age: c.age, recruit: c.recruit, develop: c.develop, calls: c.calls, off: c.off, def: c.def, ask: c.ask } })), 1000);
  const fresh = L.news.slice(n0);
  if (fresh.length) await db.from('news').insert(fresh.map(n => ({ season: n.s, txt: n.txt })));
  return { ok: true, phase: L.phase, season: L.season, round: L.round, games: games.length, actions: res.length, ms: Date.now() - t0, note };
}
module.exports = { run };
