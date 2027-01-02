// The league as a saveable state machine: one step = one game day (or the postseason / offseason).
// State is plain JSON so the runner can load it, step it and save it.
'use strict';
const AW = require('./awards'), PO = require('./polls'), SE = require('./season'), RC = require('./recruit'), P = require('./program'), AD = require('./ad'), RS = require('./roster'), CA = require('./carousel'), EV = require('./events');

// ---------- save / load ----------
function save(L) {
  const T = L.teams, ti = t => t ? t.i : null;
  { let id = Math.max(0, ...L.pool.map(c => c.id || 0)) + 1; const inPool = new Set(L.pool);   // interims and promoted coaches must be in the pool to be saved
    for (const t of T) for (const k in t.staff) { const c = t.staff[k]; if (!c) continue; if (!c.id) c.id = id++; if (!inPool.has(c)) { L.pool.push(c); inPool.add(c); } } }
  const coachId = c => c ? c.id : null;
  return {
    season: L.season, phase: L.phase, round: L.round, seed: L.seed, day: L.day, wkKey: L.wkKey || null, wkN: L.wkN || 0, night: L.night || null,
    schedule: L.schedule.map(r => r.map(([h, a]) => [ti(h), ti(a)])),
    pool: L.pool.map(c => ({ ...c })),
    teams: T.map(t => ({
      ...strip(t), roster: t.roster.map(pl => ({ ...pl, ss: pl.ss ? zstrip(pl.ss) : pl.ss, car: pl.car ? pl.car.map(zstrip) : pl.car })),   // Dec 30 state diet: ss/car are mostly zero keys, ~1.5-2.5MB
      games: t.games.map(g => ({ ...g, opp: ti(g.opp) })), signed: (t.signed || []).map(r => r.id),
      staff: Object.fromEntries(Object.entries(t.staff).map(([k, c]) => [k, coachId(c)])),
    })),
    cls: L.cls.map(r => ({ ...r, interest: [...r.interest].sort((a, b) => b[1] - a[1]).filter(([t], i) => i < 12 || t === r.committed || t.human).map(([t, v]) => [t.i, Math.round(v)]), visited: [...r.visited].map(ti), committed: ti(r.committed) })),   // top-12 interest only (Dec 30 cleanup): state is ~7MB and runner_store times out (#68/#109); human/committed always kept
    news: L.news.slice(-5),   // owner Dec 23: league news keeps only the last five, everything else cleaned out
    last: L.last, pday: L.pday, bracket: L.bracket, post: L.post, polls: L.polls, cfpOrder: L.cfpOrder, awards: L.awards, preAwards: L.preAwards,
    pendingGames: L.pendingGames || null, pendingMore: L.pendingMore || null, pendingAt: L.pendingAt || null, publishPending: L.publishPending || null, gamesHealOk: L.gamesHealOk || null, seasonEndSeason: L.seasonEndSeason || null, healDec24: L.healDec24 || null, healDec26Games: L.healDec26Games || null, schedFixDec24: L.schedFixDec24 || null, recOvrFixDec22: L.recOvrFixDec22 || null, realignDec23: L.realignDec23 || null, byeFixDec24: L.byeFixDec24 || null, perfectionDec24: L.perfectionDec24 || null, purgeInactiveDec24: L.purgeInactiveDec24 || null, deleteCoachPenisJan2: L.deleteCoachPenisJan2 || null, deleteCoachPenisJan2Heal: L.deleteCoachPenisJan2Heal || null, realignNewsPending: L.realignNewsPending || null, neutralGames: L.neutralGames || [], challenges: L.challenges || [], series: L.series || [], lastSeen: L.lastSeen || {}, firstSeen: L.firstSeen || {}, welcomePkg: L.welcomePkg || {}, welcomeSeen: L.welcomeSeen || null, repFixDec30: L.repFixDec30 || null, ccSeason: L.ccSeason || null, teamSince: L.teamSince || {}, repLift: L.repLift || {}, portalSeason: L.portalSeason || null, nfl: L.nfl || null, champ: L.champ ?? null, fcsChamp: L.fcsChamp ?? null, classes: L.classes || null, draftBoard: L.draftBoard || null, kiperFinal: L.kiperFinal || null, draftHistory: L.draftHistory || [], bugs: L.bugs || [], heisVotes: L.heisVotes || {}, preFcsCache: L.preFcsCache || null,
  };
}
const SKIP = new Set(['board', 'bonus', 'staff', 'games', 'signed', 'conference', 'nickname', 'stadium', '_confStates']);   // load() re-derives these every time; _confStates is a runtime Set (JSON would save it as {})
const strip = t => Object.fromEntries(Object.entries(t).filter(([k]) => !SKIP.has(k)));
const SS_KEYS = ['cmp','att','py','ptd','int','car','ry','rtd','rec','recy','rectd','sk','defint','tk','solo','tfl','pbu','fga','fgm','fgLong','xpa','xpm','punts','puntY','in20','pan','ska','pen','passLong','rushLong','recLong','gp'];
const zstrip = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== 0 && v != null));
const zfill = o => { if (!o) return o; for (const k of SS_KEYS) if (o[k] == null) o[k] = 0; return o; };
function load(S, opts = {}) {
  const pool = S.pool, byId = new Map(pool.map(c => [c.id, c]));
  const T = S.teams.map(t => ({ ...t }));
  T.forEach((t, i) => { t.i = i; t.staff = Object.fromEntries(Object.entries(S.teams[i].staff).map(([k, id]) => [k, byId.get(id)])); });
  T.forEach((t, i) => { t.games = S.teams[i].games.map(g => ({ ...g, opp: T[g.opp] })); });
  const cls = S.cls.map(r => ({ ...r, interest: new Map(r.interest.map(([i, v]) => [T[i], v])), visited: new Set(r.visited.map(i => T[i])), committed: r.committed == null ? null : T[r.committed] }));
  T.forEach((t, i) => { t.signed = S.teams[i].signed.map(id => cls[id]); });
  for (const t of T) for (const pl of t.roster || []) { zfill(pl.ss); if (pl.car) pl.car.forEach(zfill); }   // rehydrate zero-stripped stat lines
  for (const t of T) if (!t.staff.ST) { const avg = Math.round(Object.values(t.staff).filter(Boolean).reduce((a, c) => a + c.ovr, 0) / Math.max(1, Object.values(t.staff).filter(Boolean).length));
    const c = P.makeCoach('ST', avg); c.id = Math.max(...pool.map(x => x.id || 0)) + 1; pool.push(c); c.taken = 1; P.hire(t, c); }   // special teams coach, rated around the staff average
  for (const t of T) if (!t.staff.SC) { let c = pool.find(c => c.role === 'SC' && !c.taken && Math.abs(c.ovr - (40 + t.stars * 9)) < 10); if (!c) { c = P.makeCoach('SC', 40 + t.stars * 9); c.id = Math.max(...pool.map(x => x.id || 0)) + 1; pool.push(c); } c.taken = 1; P.hire(t, c); }
  for (const t of T) for (const [old, a, b, na] of [['DL', 'DE', 'DT', 6], ['DB', 'CB', 'S', 7]]) {
    const g = t.roster.filter(p => p.pos === old).sort((x, y) => y.ovr - x.ovr); g.forEach((p, k) => { p.pos = k % 2 === 0 && g.filter(q => q.pos === a).length < na ? a : (g.filter(q => q.pos === b).length < 13 - na ? b : a); });
  }
  for (const r of cls) if (r.pos === 'DL') r.pos = r.id % 2 ? 'DE' : 'DT'; else if (r.pos === 'DB') r.pos = r.id % 13 < 7 ? 'CB' : 'S';
  if (S.season === 1 && S.day === 0 && T.every(t => !t.cash)) for (const t of T) { t.nil = P.startNil(t); t.cash = P.startCash(t); }
  { const nd = T.find(t => t.name === 'North Dakota State');   // owner, Dec 11 2026: NDSU's defense to a B (one-time, starters +3)
    if (nd && !nd.defBoost) { const RS = require('./roster'), d = RS.depth(nd.roster); for (const [ps, n] of [['DE', 2], ['DT', 2], ['LB', 3], ['CB', 3], ['S', 2]]) (d[ps] || []).slice(0, n).forEach(p => p.ovr = Math.min(99, p.ovr + 3)); nd.defBoost = 1; } }
  { const nd = T.find(t => t.name === 'North Dakota State');   // owner, Dec 11 night: B+ too quick, back to a B (one time, starters -1)
    if (nd && !nd.defTrim) { const RS = require('./roster'), d = RS.depth(nd.roster); for (const [ps, n] of [['DE', 2], ['DT', 2], ['LB', 3], ['CB', 3], ['S', 2]]) (d[ps] || []).slice(0, n).forEach(p => p.ovr -= 1); nd.defTrim = 1; } }
  { const STARFIX = { Baylor: 3, 'Iowa State': 3, 'Oklahoma State': 3, 'Mississippi State': 3, Missouri: 4, 'North Carolina': 3, 'NC State': 3, Minnesota: 3 };
    for (const t of T) if (STARFIX[t.name] && !t.starFix1) { t.stars = STARFIX[t.name]; t.starFix1 = 1; } }   // owner, Dec 16, 2026
  { const SC = new Map(require("./data/schools.json").map(x => [x.school, x])); for (const t of T) { const x = SC.get(t.name); if (x) { t.nickname = x.nickname; t.stadium = x.stadium; t.conference = x.conference; } } }   // TV payout is NOT reset here (owner Dec 24): from Season 3 it is the repriced pool share saved on the team   // geographic conferences (owner Dec 23, 2026): schools.json is the source, enforced every load
  RC.confStates(T);   // restore footprint Sets (saved JSON had {} -- Dec 25 crash in delegated refill)
  { const SC = new Map(require("./data/schools.json").map(x => [x.school, x])); for (const t of T) if (t.division === 'FCS' && !t.fcsStarFix1) { const x = SC.get(t.name); if (x) { t.stars = x.stars; t.prestige = Math.max(t.prestige || 0, x.stars * 15); t.brand = Math.max(t.brand || 0, x.stars); } t.fcsStarFix1 = 1; } } // owner Dec 18: FCS prestige matches real life
  for (const t of T) if (!t.finFixDec22) { t.finFixDec22 = 1;   // Dec 22 audit: live FCS budgets onto FCS scale, once
    if (t.division === 'FCS') { t.boostBase *= .12; t.merchBase *= .15; t.ticket = Math.round(t.ticket * .6);
      if (t.prices && t.prices.ticket) t.prices.ticket = Math.round(t.prices.ticket * .6); } }
  if (!opts.light && pool.filter(c => c.role === 'OC' && !c.taken && c.off === 'Shotgun Spread Option').length < 15) for (let k = 0; k < 15; k++) { const c = P.makeCoach('OC', 78 + k % 13); c.off = 'Shotgun Spread Option'; c.age = 32 + k % 11; c.id = Math.max(...pool.map(x => x.id || 0)) + 1; pool.push(c); }   // owner Dec 18: new scheme needs OCs who run it
  for (const sch of opts.light ? [] : ['Air Coryell','Flexbone','I-Formation','Pistol Option','Pistol Spread Option','Power Gap','Power I','Power Spread','RPO Spread','Run and Gun','Spread','Spread Coast','Spread Option','Triple Option I Formation','Veer and Shoot','Wide Zone','Wishbone']) if (pool.filter(c => c.role === 'OC' && !c.taken && c.off === sch).length < 8) for (let k = 0; k < 8; k++) { const c = P.makeCoach('OC', 74 + (k * 2) % 17); c.off = sch; c.age = 32 + k % 14; c.id = Math.max(...pool.map(x => x.id || 0)) + 1; pool.push(c); }   // owner Dec 19: OCs for every scheme
  if (!opts.light && pool.filter(c => c.role === 'SC' && !c.taken).length < 30) for (let k = 0; k < 60; k++) { const c = P.makeCoach('SC'); c.id = Math.max(...pool.map(x => x.id || 0)) + 1; pool.push(c); }
  let schedule = S.schedule.map(r => r.map(([h, a]) => [T[h], T[a]]));
  if (S.day === 0 && S.round === 0) { const seen = new Set(); let rep = 0; for (const r of S.schedule) for (const [h, a] of r) { const k = Math.min(h, a) + '|' + Math.max(h, a); if (seen.has(k)) rep++; seen.add(k); }
    if (rep) schedule = SE.schedule(T); }   // Dec 11 2026: season 1's schedule had rematches; rebuilt before any game
  { const nd = T.find(t => t.name === 'North Dakota State');   // owner, Dec 11 2026: easier non-conference games (keep Louisville, swap Michigan State and Iowa State), one time
    if (nd && !nd.easySched && S.day === 0 && S.round === 0) { const met = new Set(); for (const r of schedule) for (const [h, a] of r) { if (h === nd) met.add(a); if (a === nd) met.add(h); }
      for (let r = 0; r < 3; r++) { const R = schedule[r], gi = R.findIndex(([h, a]) => h === nd || a === nd); if (gi < 0) continue; const opp = R[gi][0] === nd ? R[gi][1] : R[gi][0]; if (!['Michigan State', 'Iowa State'].includes(opp.name)) continue;
        const cand = R.map((g, j) => [g, j]).filter(([[h, a], j]) => j !== gi && h.division === 'FBS' && a.division === 'FBS' && Math.max(h.stars, a.stars) <= 2 && h.conference !== nd.conference && a.conference !== nd.conference && !met.has(h) && !met.has(a)).sort((x, y) => (x[0][0].stars + x[0][1].stars) - (y[0][0].stars + y[0][1].stars))[0];
        if (!cand) continue; const [[h, a], j] = cand; met.add(h); R[gi] = [nd, h]; R[j] = [a, opp]; }
      nd.easySched = 1; } }
  // mid-season migration: bank the money for games already played at current prices/settings,
  // so the new game-by-game accrual does not undercount the part of the season before it existed
  for (const t of T) if (!t.revInit) { t.revInit = 1; if (t.att && t.att.length && t.ticketRev == null) { const pr = P.PR(t), fans = t.att.reduce((a, b) => a + b, 0), frac = Math.min(1, (S.round || 0) / Math.max(1, schedule.length));
    t.ticketRev = fans * pr.ticket; t.concRev = fans * (pr.conc + pr.park); t.merchRev = t.merchBase * (.5 + t.hype / 100) * pr.merch * frac;
    t.nilSpend = (t.nil || 0) * frac; t.salarySpend = Object.values(t.staff).reduce((a, c) => a + (c ? c.salary || 0 : 0), 0) * frac;
    t.opsSpend = P.opsCost(t, P.otherIncome(t, t.w || 0)) * frac; } }
  for (const t of T) if ((t.name === 'North Texas' || t.name === 'Iowa') && !t.ntStaffFix) { t.ntStaffFix = 1;   // owner, Dec 16 2026: staff is better than 70
    for (const k in t.staff) { const c = t.staff[k]; if (c && c.ovr < 75) { const d = 75 + (k === 'HC' ? 1 : 0) - c.ovr; c.ovr += d; for (const f of ['recruit','develop','calls']) if (c[f]) c[f] = Math.min(99, c[f] + d); } } }
  // repair (Dec 16, 2026): the migration backfilled spending but not TV/booster/sponsor income,
  // which drove small programs millions negative on first settlement. Credit it once.
  for (const t of T) if (!t.revFix2) { t.revFix2 = 1; const frac = Math.min(1, (S.round || 0) / Math.max(1, schedule.length));
    if (frac > 0 && (t.paidSpend || 0) > 0) { const credit = P.otherIncome(t, t.w || 0) * frac - (t.otherRev || 0);
      if (credit > 0) { t.otherRev = (t.otherRev || 0) + credit; t.paidRev = (t.paidRev || 0) + credit; t.cash = (t.cash || 0) + credit; } } }
  { const ok = T.find(t => t.name === 'Oklahoma'); if (ok && !ok.rsFixDec19) { ok.rsFixDec19 = 1; for (const nm of ['Jalen Harris', 'Kobe Jenkins']) { const p = ok.roster.find(q => q.name === nm); if (p && !p.redshirted && ((p.ss && p.ss.gp) || 0) <= 5) p.rs = 1; } } }   // owner Dec 18: retroactive redshirts that missed, if eligible
  { const ok = T.find(t => t.name === 'Oklahoma');   // commissioner edit Dec 22, 2026: Haskins + Ingram to 84, Ingram 10 years younger (one time)
    if (ok && !ok.commishStaffDec22) { ok.commishStaffDec22 = 1;
      const bump = (c, name) => { if (!c || c.name !== name || c.ovr >= 84) return; const d = 84 - c.ovr; c.ovr = 84; for (const f of ['recruit', 'develop', 'calls']) if (c[f]) c[f] = Math.min(99, c[f] + d); c.ask = P.askingSalary(c); };
      bump(ok.staff.RC, 'Dabo Haskins'); bump(ok.staff.DC, 'Sonny Ingram');
      if (ok.staff.DC && ok.staff.DC.name === 'Sonny Ingram') ok.staff.DC.age = 53; } }
  { const jm = T.find(t => t.name === 'James Madison');   // commissioner edit Dec 24, 2026: new AD Coach Weather -- program bumped to B- (4-star tier), staff to 80ish (one time)
    if (!opts.light && jm && !jm.commishBumpDec24) { jm.commishBumpDec24 = 1;
      jm.stars = Math.max(jm.stars || 0, 4); jm.prestige = Math.max(jm.prestige || 0, 55);
      jm.brand = Math.max(jm.brand || 0, 4); jm.hype = Math.max(jm.hype || 0, 60);
      jm.facilities = Math.max(jm.facilities || 0, 70);
      const target = { HC: 82, OC: 80, DC: 80, RC: 80, SC: 80, ST: 80 };
      for (const k in target) { const c = jm.staff[k]; if (!c || c.ovr >= target[k]) continue;
        const d = target[k] - c.ovr; c.ovr = target[k];
        for (const f of ['recruit', 'develop', 'calls']) if (c[f]) c[f] = Math.min(99, c[f] + d);
        c.ask = P.askingSalary(c); } } }
  { const vm = T.find(t => t.name === 'VMI');   // commissioner edit Dec 24, 2026: active AD Jorge Pickens -- VMI bumped D+ to C overall, staff to match (one time)
    if (!opts.light && vm && !vm.commishBumpDec24) { vm.commishBumpDec24 = 1;
      vm.stars = Math.max(vm.stars || 0, 3); vm.prestige = Math.max(vm.prestige || 0, 40);
      vm.brand = Math.max(vm.brand || 0, 3); vm.hype = Math.max(vm.hype || 0, 50);
      vm.facilities = Math.max(vm.facilities || 0, 55);
      const target = { HC: 74, OC: 72, DC: 72, RC: 72, SC: 70, ST: 70 };
      for (const k in target) { const c = vm.staff[k]; if (!c || c.ovr >= target[k]) continue;
        const d = target[k] - c.ovr; c.ovr = target[k];
        for (const f of ['recruit', 'develop', 'calls']) if (c[f]) c[f] = Math.min(99, c[f] + d);
        c.ask = P.askingSalary(c); }
      const teamOvr = () => { const r = RS.ratings(vm.roster, vm), b = P.staffBonus(vm.staff);
        return ((r.qb * 1.5 + r.rb * .7 + r.wr + r.ol * 1.3) / 4.5 + b.off + (r.dl * 1.2 + r.lb * .8 + r.db * 1.2) / 3.2 + b.def) / 2; };
      for (let k = 0; k < 6 && teamOvr() < 70.5; k++) { const d = RS.depth(vm.roster, vm);
        const starters = new Set([...(d.QB || []).slice(0, 1), ...(d.RB || []).slice(0, 2), ...(d.WR || []).slice(0, 3),
          ...(d.TE || []).slice(0, 1), ...((d._line && d._line.five) || []), ...(d.DE || []).slice(0, 2),
          ...(d.DT || []).slice(0, 2), ...(d.LB || []).slice(0, 3), ...(d.CB || []).slice(0, 3), ...(d.S || []).slice(0, 2)].filter(Boolean));
        starters.forEach(p => p.ovr = Math.min(92, p.ovr + 1)); } } }
  { // Dec 24 audit: commissioner bumps lifted stars/staff but not money bases -- JMU/VMI were underfunded for their new tier
    for (const [nm, fl] of [['James Madison', { boost: 6e6, merch: 2.5e6, nil: 4e6 }], ['VMI', { boost: 1.2e6, merch: .5e6, nil: .8e6 }]]) {
      const t = T.find(x => x.name === nm);
      if (!opts.light && t && !t.moneyFixDec24) { t.moneyFixDec24 = 1;
        t.boostBase = Math.max(t.boostBase || 0, fl.boost); t.merchBase = Math.max(t.merchBase || 0, fl.merch);
        t.nil = Math.max(t.nil || 0, fl.nil); } } }
  if (!S.recOvrFixDec22 && S.season === 1 && S.day > 0) { S.recOvrFixDec22 = 1; for (const r of cls) r.ovr += r.stars <= 3 ? 2 : r.stars === 4 ? 1 : 0; } // Dec 22 audit: current class onto new scale before signing; stars/commitments untouched
  if (!opts.light) { RC.markBradford(cls); RC.markHiddenGems(cls); }   // hidden-gem easter eggs: this class hides its gems too, before signing day
  // Offensive line spots + athletes (owner, Dec 24, 2026): every existing
  // lineman gets his spot by body/ratings, balanced 3-deep; every line
  // recruit gets a spot; ~5% of skill recruits and a couple of young skill
  // players per roster are ATHs who can change positions cheaply.
  for (const t of T) { if (!opts.light && !t.spotFixDec24) { t.spotFixDec24 = 1;   // Dec 24 audit: old spot assignment skewed LT/C; reassign every lineman with normalized fit
      for (const p of t.roster) if (p.pos === 'OL') delete p.spot; }
    if (!opts.light) RS.assignSpots(t.roster);
    if (!opts.light && !t.athMarkDec24) { t.athMarkDec24 = 1;
      const cand = t.roster.filter(p => ['QB','RB','WR','TE','LB','CB','S'].includes(p.pos) && p.yr !== 'SR')
        .sort((a, b) => RC.gemHash({ name: a.name, state: t.state, id: 0 }, 'athroster') - RC.gemHash({ name: b.name, state: t.state, id: 0 }, 'athroster'));
      cand.slice(0, 2).forEach(p => { p.ath = 1; p.fits = RC.athFits(p); }); } }
  for (const r of cls) if (r.pos === 'OL' && !r.spot)   // even light: cheap, and recruits publish needs real spots (Dec 24 #68 OL needs read 0) r.spot = RS.OL_SPOTS[Math.floor(RC.gemHash(r, 'olspot') * 5) % 5];
  if (!opts.light) RC.markAthletes(cls);
  // Geographic realignment migration (owner, Dec 23, 2026, mid-season): Season 2
  // is two game days in. Conferences already switched above from schools.json;
  // here the remaining schedule is regenerated (9 conference games, Red River
  // week 6) and conference records recomputed from games already played --
  // a played game against a new conference mate counts as a conference game.
  // Guarded by S.realignDec23 so it runs exactly once, at the Thu 8 AM runner
  // load, before that game day plays. Slot markers are untouched.
  let realignNewsPending = S.realignNewsPending || null;
  // Dec 24, 2026: the reschedule repair is seconds of CPU -- far over the
  // Supabase edge worker's ~2s limit (runs #58-61 died WORKER_RESOURCE_LIMIT
  // in publish, game day 3 never played). Edge publish loads with
  // deferRealign so the migration only runs in the GitHub Actions runner
  // (core.run non-publish), which stores the migrated state; the following
  // edge publish then loads it with the flag set and never re-runs it.
  if (!opts.deferRealign && !S.realignDec23 && S.season === 2 && S.phase === 'regular' && S.round === 2) {
    SE.seed(20261223);
    const remaining = SE.rescheduleRemaining(T, 2);
    if (remaining) {
      schedule = [...schedule.slice(0, 2), ...remaining];
      for (const t of T) { t.cw = 0; t.cl = 0; t.invite = null; t.joining = null;
        for (const g of t.games) if (g.opp && t.division === g.opp.division && t.conference === g.opp.conference && t.conference !== 'Independent')
          (g.us > g.them ? t.cw++ : t.cl++); }
      S.neutralGames = [];
      S.realignDec23 = 1; realignNewsPending = 1;
    }
  }
  // Bye-spread + rivalry-week repair (owner, Dec 24, 2026): Oklahoma/Texas
  // had byes stacked in weeks 4-5 because Red River was pinned week 6 as
  // the conference opener. Bobby: spread the byes, and major rivalries
  // (Red River, Iron Bowl, The Game...) play LAST, final week. Remaining
  // schedule (week 4 on) regenerated in the GitHub runner only -- same
  // deferRealign guard, edge publish never does this work. Played games
  // stand; conference records recomputed. Runs once, Thu 8 PM run load,
  // before game day 4 plays.
  // Perfection 2.0 realignment (owner, Dec 24, 2026 afternoon): Bobby chose
  // the Perfection 2.0 map over the Dec 23 geographic map -- nostalgic
  // conferences (Dixie, Midwest, Old Atlantic, Heartland (owner chose Heartland over Red River for the Oklahoma/Texas group), Great Lakes,
  // Liberty, Gulf South, Rocky Mountain, Atlantic South, Pacific Coast),
  // NO divisions, memberships exactly as schools.json now lists them (138
  // FBS; FCS unchanged). Conferences already switched above from
  // schools.json; here the remaining schedule regenerates (9 conference
  // games -- every league is even-sized now, so nobody gets the 8-game
  // odd-league deal -- byes spread never consecutive, 43 major rivalries
  // pinned final Week 14, protected rivalries annual) and conference
  // records recompute from played games vs new mates. This supersedes the
  // byeFixDec24 repair scheduled for the same Thu 8 PM run (same
  // regeneration, new memberships), so both flags set together. Guarded by
  // S.perfectionDec24, deferRealign-guarded: GitHub runner only, never the
  // edge worker. Played games stand. TV pool (Season 3, by stars) and the
  // playoff/bowl pool read t.conference, so both adapt on their own.
  if (!opts.deferRealign && S.realignDec23 && !S.perfectionDec24 && S.season === 2 && S.phase === 'regular' && S.round >= 3 && S.round <= 6) {
    SE.seed(20261224);
    const remaining = SE.rescheduleRemaining(T, S.round, S.round > 0 && schedule[S.round - 1] ? new Set(T.filter(t => !schedule[S.round - 1].some(([h, a]) => h === t || a === t))) : null);
    if (remaining) {
      schedule = [...schedule.slice(0, S.round), ...remaining];
      for (const t of T) { t.cw = 0; t.cl = 0; t.invite = null; t.joining = null;
        for (const g of t.games) if (g.opp && t.division === g.opp.division && t.conference === g.opp.conference && t.conference !== 'Independent')
          (g.us > g.them ? t.cw++ : t.cl++); }
      S.neutralGames = [];
      S.perfectionDec24 = 1; S.byeFixDec24 = 1; realignNewsPending = 2;
    }
  }
  // Dec 24 #68: a 15-week schedule surfaced (Oklahoma Week 15 vs Baylor) --
  // regular season is 14 weeks / 12 games / 2 byes. If stored schedule is
  // not 14 in Season 2 regular, regenerate remaining once in GitHub runner.
  if (!opts.deferRealign && S.season === 2 && S.phase === 'regular' && schedule.length !== 14 && S.round >= 2 && S.round <= 6 && !S.schedFixDec24) {
    SE.seed(20261225);
    const remaining = SE.rescheduleRemaining(T, S.round, S.round > 0 && schedule[S.round - 1] ? new Set(T.filter(t => !schedule[S.round - 1].some(([h, a]) => h === t || a === t))) : null);
    if (remaining) { schedule = [...schedule.slice(0, S.round), ...remaining].slice(0, 14); S.schedFixDec24 = 1;
      for (const t of T) { t.cw = 0; t.cl = 0;
        for (const g of t.games) if (g.opp && t.division === g.opp.division && t.conference === g.opp.conference && t.conference !== 'Independent')
          (g.us > g.them ? t.cw++ : t.cl++); } } }
  const L = { ...S, pool, teams: T, cls, schedule, realignNewsPending };
  if (L.phase === 'regular') { L.bracket = null; if (!(L.round >= 8)) L.cfpOrder = null; }   // last season's seeded field must not carry into a new regular season / reseed itself
  if (L.preAwards && L.preAwards.season !== L.season) L.preAwards = null;   // preseason picks are this year's only
  if (L.phase === 'regular' && (L.round || 0) < 10) L.heisVotes = {};   // AD ballots open after game day 10; any earlier votes are last season's
  if (L.phase === 'post' && !L.pday) seedPost(L); return L;
}


// ---------- new-AD welcome package (owner, Dec 24, 2026, standing until he says further) ----------
// Every AD who takes a team for the first time: team lifted to a C overall
// (70-71 on the published grade scale) if below it, coaches floored to match
// (the VMI bump targets), and a $10M signing bonus to program cash. Once per
// AD ever -- the runner guards it in L.welcomePkg/L.welcomeSeen, so changing
// jobs or re-running never pays twice. Teams already at/above C keep their
// roster and staff untouched and still get the bonus.
function teamOvr(t) { const r = RS.ratings(t.roster, t), b = P.staffBonus(t.staff);
  return ((r.qb * 1.5 + r.rb * .7 + r.wr + r.ol * 1.3) / 4.5 + b.off + (r.dl * 1.2 + r.lb * .8 + r.db * 1.2) / 3.2 + b.def) / 2; }
function coachFloor(t) { const target = { HC: 74, OC: 72, DC: 72, RC: 72, SC: 70, ST: 70 }; let n = 0;
  for (const k in target) { const c = t.staff[k]; if (!c || c.ovr >= target[k]) continue;
    const d = target[k] - c.ovr; c.ovr = target[k]; n++;
    for (const f of ['recruit', 'develop', 'calls']) if (c[f]) c[f] = Math.min(99, c[f] + d);
    c.ask = P.askingSalary(c); } return n; }
function welcomeLift(t) {   // roster+coach lift to C, NO cash -- reused by the one-time re-lift repair
  const before = teamOvr(t);
  coachFloor(t);
  if (before < 70) {
    for (let k = 0; k < 12 && teamOvr(t) < 70.5; k++) { const d = RS.depth(t.roster, t);
      const starters = new Set([...(d.QB || []).slice(0, 1), ...(d.RB || []).slice(0, 2), ...(d.WR || []).slice(0, 3),
        ...(d.TE || []).slice(0, 1), ...((d._line && d._line.five) || []), ...(d.DE || []).slice(0, 2),
        ...(d.DT || []).slice(0, 2), ...(d.LB || []).slice(0, 3), ...(d.CB || []).slice(0, 3), ...(d.S || []).slice(0, 2)].filter(Boolean));
      if (!starters.size) break;
      starters.forEach(pl => pl.ovr = Math.min(92, pl.ovr + 1)); }
  }
  return { before: Math.round(before), after: Math.round(teamOvr(t)) };
}
function welcomePackage(t) {
  const cashBefore = t.cash || 0, r = welcomeLift(t);   // coaches to match always (Dec 24 audit: New Mexico 74 overall, 63 HC)
  t.cash = cashBefore + 10e6;
  return { ...r, bonus: 10e6 };
}

// ---------- new league ----------
function create(schools, seed = 1) {
  SE.seed(seed);
  const T = SE.setup(schools), pool = SE.setup.pool;
  for (const r of ['HC', 'OC', 'DC', 'RC', 'SC', 'ST']) for (let k = 0; k < 60; k++) pool.push(P.makeCoach(r)); // coaches out of work, ready to hire
  let id = 1; for (const c of pool) c.id = id++; for (const t of T) for (const k in t.staff) if (!t.staff[k].id) { t.staff[k].id = id++; pool.push(t.staff[k]); }
  T.forEach((t, i) => { t.i = i; t.id = i; t.games = []; t.att = []; t.buzz = Math.round((t.buzz || 0) * .5 * 100) / 100; t.w = 0; t.l = 0; t.signed = []; t.cash = P.startCash(t); });
  const L = { season: 1, phase: 'regular', round: 0, day: 0, seed, pool, teams: T, news: [], last: null, recOvrFixDec22: 1 }; // fresh leagues generate on the new scale already
  newSeason(L);
  return L;
}
// non-conference schedule choice for human ADs: hard (any time), easy, cupcake (FCS); never the same non-hard pick twice in a row, and hard at least every third season
const SCHED_LEVELS = ['hard', 'easy', 'cupcake'];
function schedRule(t) { const h = t.schedHist || [], last = h[h.length - 1], mustHard = h.length >= 2 && h.slice(-2).every(x => x !== 'hard');
  return { mustHard, ok: lv => lv === 'hard' || (!mustHard && lv !== last) }; }
function setNonConf(L, t, level) {
  const met = new Set(); for (const r of L.schedule) for (const [h, a] of r) { if (h === t) met.add(a); if (a === t) met.add(h); }
  const fits = x => x !== t && !met.has(x) && x.conference !== t.conference && (level === 'cupcake' ? x.division === 'FCS' : x.division === 'FBS' && (level === 'hard' ? x.stars >= 4 : x.stars <= 2));
  for (let r = 0; r < 3; r++) { const R = L.schedule[r], gi = R.findIndex(([h, a]) => h === t || a === t); if (gi < 0) continue;
    const opp = R[gi][0] === t ? R[gi][1] : R[gi][0]; if (fits(opp)) continue;
    if (EV.isRival(t, opp)) continue;   // protected rivalry (owner, Dec 23, 2026): Easy/Cupcake never swaps it away
    let best = null; R.forEach(([h, a], j) => { if (j === gi) return; if (EV.isRival(h, a)) return;   // ...and never breaks someone else's
      for (const [x, y] of [[h, a], [a, h]]) if (fits(x) && !met.has(y) && y !== opp) { const sc = level === 'hard' ? x.stars : -x.stars; if (!best || sc > best.sc) best = { j, x, y, sc }; } });
    if (!best) continue; met.delete(opp); met.add(best.x); R[gi] = level === 'hard' && R[gi][1] === t ? [best.x, t] : [t, best.x]; R[best.j] = [best.y, opp]; }
}
function newSeason(L) {
  const T = L.teams;
  if (L.season >= 3) {   // TV rights repriced by member stars at Day 6 setup (owner Dec 24, option A: 75% equal + 25% brand)
    const pools = P.repriceTv(T, L.season);
    const top = Object.values(pools).filter(x => x.div === 'FBS').sort((a, b) => b.pool - a.pool)[0];
    (L.news = L.news || []).push({ s: L.season, txt: `📺 Season ${L.season} TV rights are priced by program stars: every conference pool is split 75% equal, 25% by brand. The ${top.conf} pool leads at $${(top.pool / 1e6).toFixed(0)}M — earn a star and your whole conference eats better.` });
  }
  for (const t of T) { t.ts = null; for (const p of t.roster) { if (p.ss) (p.car = p.car || []).push({ s: L.season - 1, t: t.i, ...p.ss }); delete p.ss; } for (const k in t.staff) if (t.staff[k]) { t.staff[k].sw = 0; t.staff[k].sl = 0; t.staff[k].devSeason = 0; t.staff[k].devFrac = 0; }
    t.w = 0; t.l = 0; t.cw = 0; t.cl = 0; t.games = []; t.att = []; t.planManual = null; if (t.planLog) { t.planLog.seen = 0; for (const side of ['o','d']) for (const k in t.planLog[side] || {}) { t.planLog[side][k].n *= .5; t.planLog[side][k].m *= .5; } } t.nilHi = t.nil || 0; t.portalBids = []; t.buzz = Math.round((t.buzz || 0) * .5 * 100) / 100; t.inPlayoff = 0; t.playoffWins = 0; t.bowl = 0; t.bowlWin = 0; t.out = 0; t.seed = 0; t.recruitActs = t.human ? [] : undefined; delete t.eliteOnly;   // direction is per class, re-set by his next board
    for (const p of t.roster) { p.devSeason = 0; delete p.newSignee; } t.ticketRev = 0; t.concRev = 0; t.merchRev = 0; t.nilSpend = 0; t.salarySpend = 0; t.opsSpend = 0; t.paidRev = 0; t.paidSpend = 0; t.otherRev = 0; t.revInit = 1; }
  T.forEach((t, i) => t.i = i);
  L.schedule = SE.schedule(T, true); L.cls = RC.makeClass(T); L.cls.forEach((r, i) => r.id = i);
  for (const t of T) if (t.human || t.schedNext) { const ok = SCHED_LEVELS.filter(schedRule(t).ok), lv = t.schedNext || ok[Math.floor(Math.random() * ok.length)]; if (lv) setNonConf(L, t, lv); (t.schedHist = t.schedHist || []).push(lv || 'normal'); delete t.schedNext; }
  // accepted AD challenges (owner, Dec 16, 2026): home-and-home or neutral-site series between
  // human programs, forced into the early non-conference rounds by swapping opponents
  L.neutralGames = [];
  for (const sr of (L.series || []).filter(x => x.season === L.season)) {
    const A = T[sr.a], B = T[sr.b]; if (!A || !B) continue;
    const home = sr.site === 'neutral' ? A : (sr.leg === 2 ? B : A), away = home === A ? B : A;
    let placed = false;
    for (let r = 0; r < 3 && !placed; r++) {
      const R = L.schedule[r], gi = R.findIndex(([h, a]) => h === home || a === home), gj = R.findIndex(([h, a]) => h === away || a === away);
      if (gi < 0 || gj < 0) continue;
      if (gi === gj) { R[gi] = [home, away]; placed = true; }
      else { const o1 = R[gi][0] === home ? R[gi][1] : R[gi][0], o2 = R[gj][0] === away ? R[gj][1] : R[gj][0];
        if (o1 === o2) continue;
        if (EV.isRival(home, o1) || EV.isRival(away, o2)) continue;   // protected rivalries survive series swaps too
        R[gi] = [home, away]; R[gj] = [o1, o2]; placed = true; }
      if (placed && sr.site === 'neutral') L.neutralGames.push(r + '|' + home.i);
    }
    sr.placed = placed ? 1 : 0;
  }
  SE.balanceHome(L.schedule, T);   // Easy/Cupcake/series swaps above can unbalance home counts; re-balance (future schedules only)
  for (const t of T) t.banNow = t.ban === L.season;
  L.round = 0; L.phase = 'regular'; L.bracket = null; L.cfpOrder = null; L.pday = 0; L.heisVotes = {}; L.preAwards = null;   // awards reset: fresh ballot + preseason picks for the new year
  for (const t of T) t.power = 0; L.polls = null; rankAll(L); PO.update(L);
}

// ---------- human decisions (from the website), applied before each step ----------
function apply(L, acts) {
  const out = [];
  for (let a of acts) {
    const t = L.teams[a.team]; if (!t || !t.human) { out.push([a.id, 'not your team']); continue; }
    { const r = EV.apply(L, t, a); if (r !== null) { out.push([a.id, r]); continue; } }
    if (a.kind === 'plans') { if (a.oplan && !(t.lockO && t.lockO.s === L.season)) t.oplan = a.oplan; if (a.dplan) t.dplan = a.dplan; if (a.tempo) t.tempo = a.tempo; t.planManual = L.round; }
    else if (a.kind === 'recruit') { const seenIds = new Set(); t.recruitActs = (a.list || []).filter(x => ['offer', 'visit', 'nil'].includes(x.how) && L.cls[x.id] && !seenIds.has(x.id) && seenIds.add(x.id)).slice(0, 25);   // dedupe/validate before cap: duplicates double-spent points/NIL
      // Dec 30 audit: elite-only direction must survive one need-fill 3-star
      // (Bobby's Ramsey + Turner board defeated every all-elite guard and the
      // staff refilled 23 three-stars). A small board that is at least half
      // 4/5-stars sets the flag; a big or mostly-non-elite board clears it.
      const el = t.recruitActs.filter(x => ((L.cls || [])[x.id] || {}).stars >= 4).length;
      // Dec 30 cleanup: a FULL all-elite board (Bobby's 25/25, 19x5-star +
      // 6x4-star) is elite direction too -- the old <=12 rule cleared the
      // flag on exactly that board, so staff refill could add 3-stars.
      if (t.recruitActs.length && el >= 1 && t.recruitActs.length - el <= 1) t.eliteOnly = 1;
      else if (t.recruitActs.length - el >= 2) delete t.eliteOnly; }   // empty list keeps prior flag (commit-pruned board)
    else if (a.delegate) { t.delegate = { recruit: !!(a.delegate.recruit), plan: !!(a.delegate.plan), prices: !!(a.delegate.prices), depth: !!(a.delegate.depth) }; }
    else if (a.posChange) {   // move a player (ATHs cheap, anyone allowed) -- learning a new job costs overall
      const p = t.roster.find(q => q.name === a.posChange.name);
      const mv = p && RS.convert(p, a.posChange.to);
      if (!mv) { out.push([a.id, 'cannot move him there']); continue; }
      if (t.oline) t.oline = t.oline.filter(nm => nm !== p.name);
      L.news.push({ s: L.season, txt: `${t.name} moves ${p.ath ? 'athlete ' : ''}${p.name} ${mv.from} -> ${mv.to === 'OL' ? p.spot : mv.to} (${mv.ovr})` }); }
    else if (a.portalBid) { t.portalBids = t.portalBids || []; const k = a.portalBid.from + '|' + a.portalBid.name + (a.portalBid.pos ? '|' + a.portalBid.pos : ''); if (!t.portalBids.includes(k)) t.portalBids.push(k); }
    else if (a.kind === 'sched' && !a.challenge && !a.challengeReply) { if (!SCHED_LEVELS.includes(a.level) || !schedRule(t).ok(a.level)) { out.push([a.id, 'not allowed']); continue; } t.schedNext = a.level; }
    else if (a.kind === 'prices') { const f = P.FAIR(t), pr = {}; for (const k of ['ticket', 'merch', 'conc', 'park']) { const v = +a[k]; if (v > 0) pr[k] = Math.max(f[k] * .3, Math.min(f[k] * 3, v)); } t.prices = { ...(t.prices || {}), ...pr }; }
    else if (a.kind === 'nil') { const old = t.nil || 0; t.nil = Math.max(0, Math.min(t.division === 'FCS' ? 6e6 : 40e6, +a.amount || 0)); /* Dec 28 FCS NIL clamp */; if (t.nilLeft != null && t.nil > (t.nilHi || old)) { t.nilLeft += (t.nil - Math.max(old, t.nilHi || old)) * .5; t.nilHi = t.nil; } }
    else if (a.kind === 'facilities') { const amt = Math.max(0, Math.min(t.cash, +a.amount || 0, Math.max(0, 100 - t.facilities) * 1.2e6)); t.cash -= amt; t.facilities = Math.min(100, t.facilities + amt / 1.2e6); }
    else if (a.kind === 'depth' && (a.pos === 'KR' || a.pos === 'PR')) { const k = a.pos.toLowerCase(); if (a.auto) delete t[k]; else t[k] = (a.order || [])[0]; }
    else if (a.kind === 'depth' && a.pos === 'OL') {   // the AD sets his starting five, LT..RT (first five names), bench order after
      const pl = t.roster.filter(p => p.pos === 'OL'); for (const p of pl) delete p.ds;
      if (a.auto) delete t.oline;
      else { const names = (a.order || []).filter(n => pl.some(p => p.name === n));
        t.oline = names.slice(0, 5);
        names.slice(5).forEach((n, k) => { const p = pl.find(p => p.name === n); if (p) p.ds = k; }); } }
    else if (a.kind === 'depth') {   // the AD sets his own depth chart at a position, or hands it back to the staff
      const pl = t.roster.filter(p => p.pos === a.pos); for (const p of pl) delete p.ds;
      if (!a.auto) (a.order || []).forEach((n, k) => { const p = pl.find(p => p.name === n && !p._u); if (p) { p.ds = k; p._u = 1; } });
      for (const p of pl) delete p._u;
    }
    else if (a.kind === 'challenge' || a.challenge) { a = { ...a, ...(a.challenge || {}) };   // settle it on the field: challenge another human AD
      const to = L.teams[a.to];
      if (!to || to === t || !to.human) { out.push([a.id, 'that school has no human AD']); continue; }
      if (to.conference === t.conference && t.conference !== 'Independent') { out.push([a.id, 'you already play them in conference']); continue; }
      L.challenges = L.challenges || []; L.series = L.series || [];
      if (L.challenges.some(c => c.status === 'open' && ((c.from === t.i && c.to === to.i) || (c.from === to.i && c.to === t.i)))) { out.push([a.id, 'a challenge between you two is already open']); continue; }
      if (L.series.some(x => x.season > L.season && ((x.a === t.i && x.b === to.i) || (x.a === to.i && x.b === t.i)))) { out.push([a.id, 'you already have a series scheduled']); continue; }
      const site = ['home', 'neutral'].includes(a.site) ? a.site : 'home';
      L.challenges.push({ id: Math.max(0, ...L.challenges.map(c => c.id || 0)) + 1, from: t.i, to: to.i, site, season: L.season, status: 'open' });
      L.news.push({ s: L.season, txt: `⚔️ ${t.name} challenges ${to.name} to a ${site === 'neutral' ? 'neutral-site game' : 'home-and-home series'}: settle it on the field` });
    }
    else if (a.kind === 'challengeReply' || a.challengeReply) { a = { ...a, ...(a.challengeReply || {}) };
      const c = (L.challenges || []).find(x => x.id === a.cid && x.status === 'open' && x.to === t.i);
      if (!c) { out.push([a.id, 'no such challenge']); continue; }
      const from = L.teams[c.from];
      if (!a.accept) { c.status = 'declined'; L.news.push({ s: L.season, txt: `🐔 ${t.name} declines ${from.name}'s challenge` }); }
      else { c.status = 'accepted'; L.series = L.series || [];
        if (c.site === 'neutral') L.series.push({ a: c.from, b: c.to, site: 'neutral', season: L.season + 1, leg: 1 });
        else { L.series.push({ a: c.from, b: c.to, site: 'home', season: L.season + 1, leg: 1 });
               L.series.push({ a: c.from, b: c.to, site: 'home', season: L.season + 2, leg: 2 }); }
        L.news.push({ s: L.season, txt: `🤝 ${t.name} accepts: ${from.name} vs ${t.name}, ${c.site === 'neutral' ? 'neutral site next season' : 'home-and-home over the next two seasons'}` }); }
    }
    else if (a.kind === 'hire') {
      const c = L.pool.find(c => c.id === a.coach && !c.taken); if (!c) { out.push([a.id, 'coach not available']); continue; }
      const old = t.staff[c.role]; if (old) { old.taken = 0; old.firedFrom = t.name; old.firedSeason = L.season; } c.taken = 1; delete c.firedFrom; delete c.firedSeason; c.hired = L.season; c.since = L.season + 1; P.hire(t, c);   // just hired: carousel can't poach him this postseason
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

// ---------- delegation (owner, Dec 16, 2026): lazy ADs hand daily ops to their staff ----------
function delegateOps(L) {
  RC.confStates(L.teams);   // staff refill scores with likes() before recruitDay; restore footprint Sets after JSON load
  for (const t of L.teams) { if (!t.human || !t.delegate) continue; const d = t.delegate;
    if (d.prices) { const g = t.w + t.l, fill0 = Math.min(1.2, .42 + t.hype / 200 + (g ? (t.w / g - .5) * .55 * Math.min(1, g / 3) : 0));
      t.prices = { ...P.recPrices(t, fill0).rec }; }
    if (d.plan && t.planManual == null) { const r = require('./roster').ratings(t.roster, t);
      t.oplan = r.qb >= r.rb + 4 ? 'Air It Out' : r.rb >= r.qb + 4 ? 'Ground and Pound' : 'Balanced';
      const stp = (require('./sim').OFF[t.off] || {}).tempo || 27; t.tempo = stp <= 22 ? 'Blistering (no huddle)' : stp <= 24 ? 'Fast' : stp >= 32 ? 'Slow (eat the clock)' : 'Traditional huddle';
      t.dplan = r.db >= r.dl + 4 ? 'Press Man' : r.dl >= r.db + 4 ? 'Bring the Heat' : 'Balanced'; }
    // delegated depth: staff set positions the AD hasn't touched; AD's own order sticks (owner Dec 18)
    if (d.depth) { const setPos = new Set(t.roster.filter(pl => pl.ds != null).map(pl => pl.pos)); for (const pl of t.roster) if (!setPos.has(pl.pos)) delete pl.ds; if (!t.krSet) delete t.kr; if (!t.prSet) delete t.pr; }
    if (d.recruit && L.cls) { const rc = t.staff.RC ? t.staff.RC.recruit : 55;
      const n = rc >= 75 ? 25 : rc >= 60 ? 18 : 12;
      // the AD's own board adds are pinned: the RC recruits those kids first, then fills the rest.
      // Dec 24 night audit: fill used to take the top uncommitted kids by rank -- kids CPU
      // staffs had courted for days, about to commit elsewhere (sim: 19 of 25 lost). Staff
      // now fill like a CPU board: needs, how much the kid likes us, and how far behind we
      // are. Pinned NIL pitches stay NIL (they were being converted to visits), and pitch
      // counts are sane: at most 3 NIL and 7 visits across the whole board.
      const pinned = (t.recruitActs || []).filter(a => L.cls.some(x => x.id === a.id && !x.committed));
      // Dec 28 audit: an all-elite pinned board is the AD's explicit direction
      // (Bobby: 4/5-stars only, intentionally small) -- staff never refill it
      // with 3-stars or pad it back to 25. Board stays exactly as set.
      const elN = pinned.filter(a => (L.cls[a.id] || {}).stars >= 4).length;
      const eliteDir = t.eliteOnly || (pinned.length && elN >= 1 && pinned.length - elN <= 1);
      if (eliteDir && pinned.length <= 12) { t.eliteOnly = 1; t.recruitActs = pinned; continue; }   // intentionally small elite board stays small, need-fill kid stays pinned
      if (eliteDir) t.eliteOnly = 1;   // full elite board: refill below, 4/5-stars only
      const pinIds = new Set(pinned.map(a => a.id));
      const need = {}, onBoard = {};
      for (const pos in RS.POS) need[pos] = Math.max(0, RS.POS[pos][0] - t.roster.filter(p => p.pos === pos && p.yr !== 'SR').length - t.signed.filter(r => r.pos === pos).length);
      for (const a of pinned) { const r = L.cls[a.id]; if (r) onBoard[r.pos] = (onBoard[r.pos] || 0) + 1; }
      const score = r => { const top = [...r.interest].sort((a, b) => b[1] - a[1]);
        const lead = top[0] ? top[0][1] : 0, mine = r.interest.get(t) || 0;
        const needW = (need[r.pos] || 0) > (onBoard[r.pos] || 0) ? 1.25 : .55;
        return RC.likes(r, t) * (r.ovr + r.stars * 8) * needW / (1 + Math.max(0, lead - mine) / 22); };
      const pool = L.cls.filter(x => !x.committed && !pinIds.has(x.id) && x.stars >= (eliteDir ? 4 : 2) && x.stars <= (t.division === 'FCS' ? Math.min(4, t.stars + 1) : Math.min(5, t.stars + 1))) /* Dec 28 level cap */
        .map(x => [x, score(x)]).sort((a, b) => b[1] - a[1]);
      const fill = [];
      for (const [x] of pool) { if (pinned.length + fill.length >= n) break;
        if ((onBoard[x.pos] || 0) >= Math.max(2, (need[x.pos] || 0) + 2)) continue;
        onBoard[x.pos] = (onBoard[x.pos] || 0) + 1; fill.push(x); }
      let nils = pinned.filter(a => a.how === 'nil').length, visits = pinned.filter(a => a.how === 'visit').length;
      const fillActs = fill.map(x => { const how = nils < 3 && x.stars >= 4 ? (nils++, 'nil') : visits < 7 ? (visits++, 'visit') : 'offer';
        return { id: x.id, how, since: L.round }; });
      t.recruitActs = [...pinned, ...fillActs].slice(0, 25); }
  }
}

// Awards show (owner Dec 19, 2026): decided/published on the game-12 morning run, before playoff night 1. Idempotent.
function creditConfTitles(L) {   // Dec 30 cleanup: credit the HC who WON it, before carousel nights can fire/poach him (Day-4 credit went to the replacement -- Callahan)
  if (L.ccSeason === L.season) return; L.ccSeason = L.season;
  const by = {}; for (const t of L.teams) if (t.conference && t.conference !== 'Independent') (by[t.conference] = by[t.conference] || []).push(t);
  const pc = (w, l) => w + l ? w / (w + l) : 0;
  for (const ts of Object.values(by)) { const c = ts.slice().sort((a, b) => pc(b.cw, b.cl) - pc(a.cw, a.cl) || b.cw - a.cw || pc(b.w, b.l) - pc(a.w, a.l) || (a.rank || 999) - (b.rank || 999))[0];
    if (c && c.staff.HC) c.staff.HC.ccTitles = (c.staff.HC.ccTitles || 0) + 1; }
}
function decideAwards(L) {
  if ((L.awards || []).some(a => a.season === L.season)) return null;
  const aw = AW.award(L);
  L.awards = (L.awards || []).filter(a => a.season !== L.season).concat([aw]).slice(-30);
  if (aw.heisman[0]) L.news.push({ s: L.season, txt: `🏆 Awards show: ${aw.heisman[0].n} (${L.teams[aw.heisman[0].t].name} ${aw.heisman[0].pos}) wins the Theismann Trophy` });
  return aw;
}

// ---------- offseason setup (carousel settle, draft, aging, new season) ----------
// Dec 29 (Bobby): postseason+offseason compressed 6 days -> 4, so this now
// runs inside Day 4 right after the title games/books (legacy phase 'off'
// saves still land here on their own step).
function offseasonStep(L) {
  const T = L.teams, log = [];
  for (const t of T) { t.seasonNum = L.season; if (!t.human) AD.aiOffseason(t, L.pool, log, t.carousel === L.season); }
  CA.settle(L, log);
  { const gone = AD.agePool(L.pool, T); for (const { c, t } of gone) { const role = Object.keys(t.staff).find(k => t.staff[k] === c); if (!role) continue;
    CA.interim(t, role, c); L.news.push({ s: L.season, txt: `👋 ${t.name} ${({ HC: 'head coach', OC: 'offensive coordinator', DC: 'defensive coordinator', SC: 'strength coach', RC: 'recruiting coordinator', ST: 'special teams coach' })[role]} ${c.name} retires at ${c.age}${c.titles ? ` with ${c.titles} national title${c.titles > 1 ? 's' : ''}` : ''}` }); }
    CA.settle(L, log); } let id = Math.max(...L.pool.map(c => c.id || 0)) + 1; for (const c of L.pool) if (!c.id) c.id = id++;
  for (const t of T) for (const k in t.staff) if (t.staff[k]) t.staff[k].years = Math.max(0, (t.staff[k].years || 0) - 1);   // contracts tick for every school (Dec 22 audit: CPU years never moved, buyouts stayed huge forever)
  { const nw = []; EV.offseason(L, nw); L.news.push(...nw.map(txt => ({ s: L.season, txt }))); }
  RC.portalMove(T, [], true);
  SE.offseason(T, L.portalSeason === L.season); L.news.push(...log.slice(0, 60).map(txt => ({ s: L.season, txt })));
  L.season++; L.day++; newSeason(L);
}

// ---------- one step ----------
function step(L) {
  delegateOps(L);
  for (const t of L.teams) if (!t.human) AD.aiGameDay(t);   // computer ADs compete strategically every game day
  SE.seed((L.seed || 1) + (L.day + 1) * 7919 + L.season * 104729); // fresh random numbers every game day
  const T = L.teams, results = [];
  if (L.phase === 'regular') {
    { const nw = []; EV.beforeGames(L, nw); L.news.push(...nw.map(txt => ({ s: L.season, txt }))); }
    const evNews = [];
    for (const [h, a] of L.schedule[L.round]) {
      const neutral = (L.neutralGames || []).includes(L.round + '|' + h.i);
      const r = SE.play(h, a, neutral ? { neutral: 1 } : {}), conf = h.division === a.division && h.conference === a.conference && h.conference !== 'Independent';
      EV.gameMoney(L, h, a, conf, neutral); EV.afterGame(L, h, a, r, evNews);
      if (conf) { (r.score[0] > r.score[1] ? (h.cw++, a.cl++) : (a.cw++, h.cl++)); }
      results.push(gameRow(L, r, h, a, conf));
    }
    // coaches progress slowly during the season too (owner, Dec 16, 2026): beat expectations and
    // you sharpen, underperform and you dull. Tiny fractions each game day, capped at +-2 a season.
    for (const [h, a] of L.schedule[L.round]) for (const [t, o] of [[h, a], [a, h]]) {
      const g = t.games[t.games.length - 1]; if (!g) continue;
      const won = g.us > g.them, expect = .5 + (t.stars - o.stars) * .09 + (t.division === o.division ? 0 : t.division === 'FBS' ? .18 : -.18);
      let d = ((won ? 1 : 0) - expect) * .45;   // upset win ~ +.36, expected win ~ +.14, bad loss ~ -.36
      for (const k in t.staff) { const c = t.staff[k]; if (!c) continue;
        const ageF = c.age < 40 ? 1.3 : c.age < 52 ? 1 : c.age < 60 ? .7 : .45;
        c.devFrac = (c.devFrac || 0) + d * ageF * (k === 'HC' ? 1 : .8);
        while (c.devFrac >= 1 && (c.devSeason || 0) < 2 && c.ovr < 97) { c.ovr++; c.devSeason = (c.devSeason || 0) + 1; c.devFrac -= 1; for (const s2 of ['recruit','develop','calls']) if (c[s2]) c[s2] = Math.min(99, c[s2] + 1); }
        while (c.devFrac <= -1 && (c.devSeason || 0) > -2 && c.ovr > 35) { c.ovr--; c.devSeason = (c.devSeason || 0) - 1; c.devFrac += 1; for (const s2 of ['recruit','develop','calls']) if (c[s2]) c[s2] = Math.max(30, c[s2] - 1); }
        c.devFrac = Math.max(-1.5, Math.min(1.5, c.devFrac)); } }
    { const playing = new Set(); for (const [h, a] of L.schedule[L.round]) { playing.add(h); playing.add(a); }   // bye week: rest heals faster
      for (const t of T) if (!playing.has(t)) for (const p of t.roster) if (p.inj > 0) p.inj = Math.max(0, p.inj - 2); }
    // players get better during the season: young players most, a good strength coach adds a lot
    for (const t of T) { const sc = t.staff.SC ? t.staff.SC.ovr : 55, base = .02 + (sc - 50) / 900;
      // in-season growth is small and capped: young players learn fastest, seniors are who they are,
      // and nobody jumps more than +2 during a season (the big jump is the offseason)
      for (const p of t.roster) if (!p.inj && p.ovr < (p.sb ? 99 : p.hg ? 96 : ({ 5: 99, 4: 96, 3: 92, 2: 88, 1: 84 }[p.stars] || 88)) && (p.devSeason || 0) < 2 && Math.random() < base * ({ FR: 1.6, SO: 1.3, JR: .9, SR: .45 }[p.yr] || 1) * (p.ovr >= 90 ? .35 : p.ovr >= 85 ? .6 : 1)) { p.ovr++; p.devSeason = (p.devSeason || 0) + 1; } }   // injured kids don't gain that week; talent ceiling applies in-season too
    { const rounds = Math.max(1, L.schedule.length); for (const t of T) { const pr = P.PR(t);   // bank this game day's share at today's settings
        t.merchRev = (t.merchRev || 0) + t.merchBase * (.5 + t.hype / 100) * pr.merch / rounds;
        t.nilSpend = (t.nilSpend || 0) + (t.nil || 0) / rounds;
        t.salarySpend = (t.salarySpend || 0) + Object.values(t.staff).reduce((a, c) => a + (c ? c.salary || 0 : 0), 0) / rounds;
        const projInc = P.otherIncome(t, t.w) + ((t.ticketRev || 0) + (t.concRev || 0) + (t.merchRev || 0)) * rounds / Math.max(1, L.round + 1);
        t.opsSpend = (t.opsSpend || 0) + P.opsCost(t, projInc) / rounds;
        t.otherRev = (t.otherRev || 0) + P.otherIncome(t, t.w) / rounds; P.settleCash(t); } }
    EV.afterDay(L, evNews); L.news.push(...evNews.map(txt => ({ s: L.season, txt })));
    RC.cpuAthMoves(T, []);   // CPU staffs plug thin rooms with buried athletes
    { const rl = []; RC.recruitDay(T, L.cls, L.round, null, rl);
      // scholarship-rule bumps are news (owner Dec 27); 5-star commits stay out
      // of the last-five news so a busy day can't flood it
      L.news.push(...rl.filter(x => x.startsWith('🎓')).slice(0, 3).map(txt => ({ s: L.season, txt }))); }
    L.round++; L.day++;
    if (L.round >= L.schedule.length) L.phase = 'post';
    rankAll(L); PO.update(L); if (L.phase === 'post') { creditConfTitles(L); seedPost(L); decideAwards(L); }   // game 12 done: awards show this morning, playoffs tonight
  } else if (L.phase === 'post') {
    // postseason+offseason over 4 days (Bobby, Dec 29, was 6): 1 first round + portal fills, 2 round of 16 + bowls + portal recruiting, 3 portal + HS signing + quarterfinal/semifinal doubleheader + draft declarations, 4 title games + books + carousel/AD offers + MFL Draft + new-season setup
    const log = L.post = L.post && L.pday ? L.post : [], d = (L.pday || 0) + 1;
    let B = L.bracket = L.bracket || {}; const tm = i => T[i];
    const SITES = ['Rosewood Bowl', 'Sugarcane Bowl', 'Cotton Gin Bowl', 'Orange Grove Bowl', 'Peachtree Bowl', 'Sombrero Bowl']; let siteI = (L.season - 1) % 6;
    const game = (div, a, b, round, neutral) => { const r = SE.play(a, b, { neutral }); if (neutral && div === 'FBS' && round !== 'NATIONAL CHAMPIONSHIP') round = round + ' — ' + SITES[siteI++ % 6]; const w = r.score[0] > r.score[1] ? a : b, lo = w === a ? b : a; w.playoffWins++; w.buzz = (w.buzz || 0) + (round.includes('CHAMPIONSHIP') ? .2 : .08); lo.out = 1;
      log.push(`${div} ${round}: #${a.seed} ${a.name} ${r.score[0]}, #${b.seed} ${b.name} ${r.score[1]}${neutral ? '' : ` (${r.att.toLocaleString()} at ${a.stadium})`}`);
      results.push({ ...gameRow(L, r, a, b, false), round: L.schedule.length + d, post: round, div }); return w; };
    if (d === 1) {
      const all = rankAll(L), fcs = all.filter(t => t.division === 'FCS' && !t.banNow);
      creditConfTitles(L); decideAwards(L);   // fallback only (season already in postseason when rule landed); normally decided game-12 morning, never re-decided
      seedPost(L); B = L.bracket;
      { for (const t of T) t.portalBids = []; const n = RC.portalEnter(T, []); L.portalSeason = L.season; L.news.push({ s: L.season, txt: `🚪 Portal day 1: ${n} players entered the transfer portal. Recruit them day 2; they sign day 3 with the high school kids. Playoff players keep playing for their team; bowl players sit out.` }); }   // owner Dec 19: day 1 portal fills
      for (const div of ['FBS', 'FCS']) { const S = B[div].seeds.map(tm), r1 = []; for (let s2 = 9; s2 <= 16; s2++) r1.push(game(div, S[s2 - 1], S[32 - s2], 'First round', false)); B[div].r1 = r1.map(t => t.i); }
    } else if (d === 2) {
      { RC.portalBid(T, [], false); L.news.push({ s: L.season, txt: '🚪 Portal day 2: transfer recruiting — leaders set, Pursue tonight, everybody signs tomorrow (day 3)' }); }   // owner Dec 19: day 2 recruiting/bidding, Pursue counts
      for (const div of ['FBS', 'FCS']) { const S = B[div].seeds.map(tm), r1 = B[div].r1.map(tm), r16 = []; for (let s2 = 1; s2 <= 8; s2++) r16.push(game(div, S[s2 - 1], r1[8 - s2], 'Round of 16', false)); B[div].r16 = r16.map(t => t.i); }
      const bt = B.bowlTeams.map(tm); for (let i = 0; i + 1 < bt.length && i / 2 < SE.BOWLS.length; i += 2) { const a = bt[i], b2 = bt[i + 1]; a.bowl = b2.bowl = 1; const r = SE.play(a, b2, { neutral: 1 }); (r.score[0] > r.score[1] ? a : b2).buzz = ((r.score[0] > r.score[1] ? a : b2).buzz || 0) + .06; a.bowlWin = r.score[0] > r.score[1] ? 1 : 0; b2.bowlWin = r.score[1] > r.score[0] ? 1 : 0; log.push(`${SE.BOWLS[i / 2]} Bowl: ${a.name} ${r.score[0]}, ${b2.name} ${r.score[1]}`); results.push({ ...gameRow(L, r, a, b2, false), round: L.schedule.length + d, post: SE.BOWLS[i / 2] + ' Bowl', div: 'FBS' }); }
    } else if (d === 3) {
      // Dec 29 compression: signing day + QF/SF doubleheader. Transfers sign
      // before the games but still only move once their team's season ends
      // (portalMove below / Day 4 force), so nobody plays for his new school
      // this postseason. QF winners play their semifinal the same night.
      { const pl = []; RC.portalBid(T, pl, true); L.news.push({ s: L.season, txt: '🚪 Portal day 3: all transfers signed with their new schools' }, ...pl.slice(0, 25).map(txt => ({ s: L.season, txt }))); }
      { const sl = []; RC.signingDay(T, L.cls, sl); L.news.push({ s: L.season, txt: '✍️ Signing day: all high school recruiting classes are signed' }, ...sl.slice(0, 15).map(txt => ({ s: L.season, txt }))); }
      for (const div of ['FBS', 'FCS']) { const r = B[div].r16.map(tm), qf = []; for (let i = 0; i < 4; i++) qf.push(game(div, r[i], r[7 - i], 'Quarterfinal', true)); B[div].qf = qf.map(t => t.i);
        const q = B[div].qf.map(tm); B[div].sf = [game(div, q[0], q[3], 'Semifinal', true), game(div, q[1], q[2], 'Semifinal', true)].map(t => t.i); }
      // Draft declarations + donor offers land tonight (was title night) so
      // ADs still get a real window to pay to keep a junior / answer a donor
      // before Day 4's draft + setup. Declared juniors still play the title.
      if (L.seasonEndSeason !== L.season) { L.seasonEndSeason = L.season; const nw = []; EV.seasonEnd(L, nw); L.news.push(...nw.map(txt => ({ s: L.season, txt }))); }
    } else {
      const champ = game('FBS', tm(B.FBS.sf[0]), tm(B.FBS.sf[1]), 'NATIONAL CHAMPIONSHIP', true), fcsChamp = game('FCS', tm(B.FCS.sf[0]), tm(B.FCS.sf[1]), 'FCS CHAMPIONSHIP', true);
      L.news.push(...CA.night(L, 4)); RC.portalMove(T, [], true);   // last transfers move after the title games
      const ccs = new Set(); { const by = {}; for (const t of T) if (t.conference && t.conference !== 'Independent') (by[t.conference] = by[t.conference] || []).push(t);
        const pc = (w, l) => w + l ? w / (w + l) : 0; for (const ts of Object.values(by)) { const c = ts.slice().sort((a, b) => pc(b.cw, b.cl) - pc(a.cw, a.cl) || b.cw - a.cw || pc(b.w, b.l) - pc(a.w, a.l) || (a.rank || 999) - (b.rank || 999))[0]; if (c) ccs.add(c); } }
      for (const t of T) P.settleCash(t);   // owner Dec 19: extra home playoff gate/concessions pay into cash now; books below subtract paidRev so it is not paid twice
      { const taxed = [];
        // playoff/bowl conference pool (owner Dec 24): earners keep half, the
        // other half of each conference pool splits equal among all mates
        const postEntries = T.map(t => ({ t, s: { inPlayoff: t.inPlayoff, playoffWins: t.playoffWins, bowl: t.bowl, season: L.season } }));
        const postPools = P.postPool(postEntries), postPay = new Map(postEntries.map(e => [e.t, e.pay]));
        const topPool = Object.values(postPools).filter(x => x.div === 'FBS').sort((a, b) => b.pool - a.pool)[0];
        if (topPool && topPool.pool > 0) L.news.push({ s: L.season, txt: `🏆 Playoff and bowl money pays the conference now: the ${topPool.conf} pool is $${(topPool.pool / 1e6).toFixed(1)}M — teams that earned it keep half, the rest splits equal among every mate, even the ones who stayed home` });
        for (const t of T) { const s = { home: t.att.length, att: t.att, wins: t.w, losses: t.l, inPlayoff: t.inPlayoff, playoffWins: t.playoffWins, bowl: t.bowl, bowlWin: t.bowlWin || 0, season: L.season, cw: t.cw, cl: t.cl, cc: ccs.has(t) ? 1 : 0, nc: t === champ || t === fcsChamp ? 1 : 0, rank: t.rank || null, conf: t.conference, postPay: postPay.get(t),
            ticketRev: t.ticketRev, concRev: t.concRev, merchRev: t.merchRev, nilSpend: t.nilSpend, salarySpend: t.salarySpend, opsSpend: t.opsSpend }; t.books = P.seasonBooks(t, s); t.growth = P.endSeason(t, s, t.books); if (t.books.tax > 0) taxed.push(t); }
        for (const t of T) if (t.growth && t.growth.grit && t.growth.grit.up) L.news.push({ s: L.season, txt: `🧱 ${t.name} has established the ${t.growth.grit.name} — a program built through grit, year after year. Overlooked recruits notice, kids develop, and nobody wants to visit.` });
        taxed.sort((a, b) => b.books.tax - a.books.tax);
        for (const t of taxed.slice(0, 10)) L.news.push({ s: L.season, txt: `💸 ${t.name} went over the player-pay cap${t.capStreak > 1 ? ` for the ${t.capStreak}${t.capStreak === 2 ? 'nd' : t.capStreak === 3 ? 'rd' : 'th'} straight year` : ''} and paid a $${(t.books.tax / 1e6).toFixed(1)}M luxury tax${t.books.taxRate > 1 ? ` (${t.books.taxRate}x repeat rate, prestige and hype take a hit)` : ''}` });
        if (taxed.length > 10) L.news.push({ s: L.season, txt: `💸 ${taxed.length - 10} more programs paid the over-cap luxury tax` }); }
      { // conference TV deals (owner, Dec 16, 2026): ranked teams at year's end lift next year's deal for everybody
        const byConf = {}; for (const t of T) if (t.conference) (byConf[t.conference] = byConf[t.conference] || []).push(t);
        for (const [conf, ts] of Object.entries(byConf)) {
          const ranked = ts.filter(t => t.rank && t.rank <= 25).length, playoff = ts.filter(t => t.inPlayoff).length;
          const mul = ts[0].division === 'FCS' ? Math.min(1.1, .97 + playoff * .01) : P.tvKicker(ranked, playoff);   // Dec 24 audit: FCS never has Top-25 teams, the ranked kicker was a permanent ~8% FCS TV tax
          for (const t of ts) t.tvMul = mul;
          if (mul >= 1.03) L.news.push({ s: L.season, txt: `📺 ${conf} puts ${ranked} teams in the final Top 25 — its TV deal jumps ${Math.round((mul - 1) * 100)}% next season` });
        } }
      { // program stars are earned, slowly (owner, Dec 16, 2026): sustained proof, not one good year.
        // Points bank across seasons and decay; a star is gained or lost only on a multi-year body of work.
        for (const t of T) {
          let sc = (t.staff.HC && (t.staff.HC.pers || '').startsWith('Curt Cignetti') ? 2 : 0) + (t.w - 6) + (t.inPlayoff ? 3 : 0) + (t.playoffWins || 0) * 2 + (ccs.has(t) ? 2 : 0)   // Cignetti: program improves a little faster, still has to prove it
            + (t.rank && t.rank <= 10 ? 4 : t.rank && t.rank <= 25 ? 2 : 0) + (t === champ || t === fcsChamp ? 6 : 0)
            + Math.min(2, .5 * P.gritLvl(t)) - Math.max(0, t.stars - 3) * 2;   // grit helps earn the next star; the bigger you are, the more you must prove to grow
          t.starPts = Math.round(((t.starPts || 0) * .6 + sc) * 10) / 10;
          if (t.starMovedSeason === L.season) { /* prestige system already moved this program this year: no double jump */ }
          else if (t.starPts >= 14 && t.stars < 6) { t.stars++; t.starPts = 0; t.starMovedSeason = L.season; L.news.push({ s: L.season, txt: `⭐ ${t.name} has earned its ${t.stars}${t.stars === 2 ? 'nd' : t.stars === 3 ? 'rd' : 'th'} star — years of proof, not one good season` }); }
          else if (t.starPts <= -14 && t.stars > 1) { t.stars--; t.starPts = 0; t.starMovedSeason = L.season; L.news.push({ s: L.season, txt: `⭐ ${t.name} loses a star, down to ${t.stars} — the program has slipped for years` }); }
        } }
      if (L.seasonEndSeason !== L.season) { L.seasonEndSeason = L.season; const nw = []; EV.seasonEnd(L, nw); L.news.push(...nw.map(txt => ({ s: L.season, txt }))); }   // legacy saves that reached title night under the old 6-day format
      L.news.push({ s: L.season, txt: `${champ.name} win the national championship` }, { s: L.season, txt: `${fcsChamp.name} win the FCS championship` });
      if (champ.staff.HC) champ.staff.HC.titles = (champ.staff.HC.titles || 0) + 1;
      if (fcsChamp.staff.HC) fcsChamp.staff.HC.titles = (fcsChamp.staff.HC.titles || 0) + 1;
      creditConfTitles(L);   // normally already credited at regular->post; ccs set above still drives books/history
      L.champ = champ.i; L.fcsChamp = fcsChamp.i; L.classes = RC.classRank(T).slice(0, 25).map(c => c.t.i);
      // Dec 29: Day 4 finishes the whole offseason -- carousel settle, MFL
      // Draft, aging/freshmen, Season 3 setup -- in this same step. AD job
      // offers/replacement fire in runner/core on the post->regular turn.
      offseasonStep(L); L.last = new Date().toISOString(); return results;
    }
    for (const t of T) P.settleCash(t);   // owner Dec 19: home playoff games are an extra home game — gate/concessions/parking hit cash that night, all teams (also catches any backlog)
    RC.portalMove(T, [], false);   // transfers move once their team's season ends
    L.news.push(...CA.night(L, d));
    L.pday = d; L.day++;
  } else { // legacy phase 'off' save: finish setup on its own step
    offseasonStep(L);
  }
  L.last = new Date().toISOString();
  return results;
}

// Set playoff seeds + bowl field as soon as regular season ends (owner Dec 19: scout opponent before night 1).
// Uses saved committee order so published ranking is the seeding (no re-vote noise).
function seedPost(L) {
  if (L.bracket && L.bracket.FBS) return L.bracket;
  const T = L.teams, B = L.bracket = {};
  const all = rankAll(L), fcs = all.filter(t => t.division === 'FCS' && !t.banNow);
  const fbs = (L.cfpOrder && L.cfpOrder.length ? L.cfpOrder.map(i => T[i]) : PO.committee(L).order).filter(t => t && !t.banNow);
  // No Group of Five/Six reserved bid (owner Dec 23, 2026): FBS is one level, all ten
  // conferences under the same rule -- the highest-ranked conference champion, whichever
  // conference he won, is guaranteed a spot; everyone else earns it on the committee order.
  { const pc = (w, l) => w + l ? w / (w + l) : 0, best = {};
    for (const t of fbs) if (t.conference && t.conference !== 'Independent') { const b = best[t.conference]; if (!b || pc(t.cw, t.cl) > pc(b.cw, b.cl) || (pc(t.cw, t.cl) === pc(b.cw, b.cl) && (t.cw > b.cw || (t.cw === b.cw && (t.w > b.w || (t.w === b.w && t.rank < b.rank)))))) best[t.conference] = t; }   // Dec 24 audit: same tiebreak standings show (overall, then computer)
    const champs = Object.values(best), top = fbs.find(t => champs.includes(t));
    if (top && fbs.indexOf(top) >= 24) { fbs.splice(fbs.indexOf(top), 1); fbs.splice(23, 0, top); top._guaranteed = 1; L.news.push({ s: L.season, txt: `${top.name} is in as the highest-ranked conference champion` }); } }
  { // Dec 24 audit: real FCS autobids -- every FCS conference champion makes the 24
    const pc2 = (w, l) => w + l ? w / (w + l) : 0, best2 = {};
    for (const t of fcs) if (t.conference && t.conference !== 'Independent') { const b = best2[t.conference];
      if (!b || pc2(t.cw, t.cl) > pc2(b.cw, b.cl) || (pc2(t.cw, t.cl) === pc2(b.cw, b.cl) && t.cw > b.cw)) best2[t.conference] = t; }
    for (const c of Object.values(best2)) { const i = fcs.indexOf(c); if (i >= 24) { fcs.splice(i, 1); fcs.splice(23, 0, c); } c._guaranteed = 1; } }   // every autobid champ is protected in seeding below
  for (const [div, list] of [['FBS', fbs], ['FCS', fcs]]) {
    // Dec 22 audit: 4+ losses cannot earn a first-round bye in either division
    // Dec 28 audit: pick the FIELD first (top 24 incl. guaranteed champs),
    // then seed byes from inside it. The old reorder imported eligible teams
    // from outside the 24 and pushed the guaranteed champ back out -- the
    // news said he was in and he wasn't. FCS autobids had the same flaw.
    const field = list.slice(0, 24);
    const elig = field.filter(t => t.l <= 3);
    const byes = elig.slice(0, 8);
    const ordered = [...byes, ...field.filter(t => !byes.includes(t))];
    const seeds = ordered.slice(0, 24); seeds.forEach((t, i) => { t.seed = i + 1; t.inPlayoff = 1; t.playoffWins = 0; t.buzz = (t.buzz || 0) + .12; }); B[div] = { seeds: seeds.map(t => t.i) }; }
  for (const t of T) { t.out = 0; if (t.bowl === 'pending') t.bowl = 0; }
  B.bowlTeams = SE.pairBowls(fbs.filter(t => !t.inPlayoff && !t.banNow && t.w >= 6).concat(fbs.filter(t => !t.inPlayoff && !t.banNow && t.w === 5))).map(t => t.i);   // owner Dec 19: no same-conference bowls / rematches if avoidable
  B.bowlTeams.slice(0, SE.BOWLS.length * 2).forEach(i => { T[i].bowl = 'pending'; T[i].buzz = (T[i].buzz || 0) + .06; });
  return B;
}
// projected strength before anyone has played: the roster's starters, the staff, the program
function projected(t) { const r = RS.ratings(t.roster, t), b = P.staffBonus(t.staff); return (r.qb * 1.5 + r.rb * .7 + r.wr + r.ol * 1.3 + r.dl * 1.2 + r.lb * .8 + r.db * 1.2) / 7.7 + (b.off + b.def) / 2 + t.stars * .6; }
function fcsScore(t) {
  let sos = 0, qw = 0, bl = 0, margin = 0;
  for (const g of t.games) { const o = g.opp; if (!o) continue;
    sos += o.w - o.l; margin += Math.max(-21, Math.min(21, g.us - g.them));
    if (g.us > g.them && (o.division === 'FBS' || o.w - o.l >= 4)) qw += o.division === 'FBS' ? 1.5 : 1;
    if (g.us < g.them && o.division === 'FCS' && o.w < o.l) bl++; }
  const n = t.games.length || 1;
  return t.w * 3 - t.l * 6 + ((t.cw || 0) - (t.cl || 0)) * 1.2 + (sos / n) * .35 + qw * .8 - bl * 1.5 + (margin / n) * .06 + (t.stars || 0) * .15;
}
function rankAll(L) {
  if (L.teams.every(t => !t.games.length)) {   // preseason: rank on paper
    const all = L.teams.slice().sort((a, b) => (b.division === 'FBS') - (a.division === 'FBS') || projected(b) - projected(a));
    for (const d of ['FBS', 'FCS']) all.filter(t => t.division === d).forEach((t, i) => { t.proj = projected(t); });
    const top = L.teams.map(t => t.proj).sort((a, b) => b - a)[0];
    for (const t of L.teams) t.power = (t.proj - top) * 2 + 120 - (t.division === 'FCS' ? 8 : 0);
    const ord = L.teams.slice().sort((a, b) => b.power - a.power); for (const d of ['FBS', 'FCS']) ord.filter(t => t.division === d).forEach((t, i) => t.rank = i + 1); return ord;
  }
  SE.rank(L.teams);   // results-based power; early in the year blend in the on-paper view so teams without games don't sink
  const pr = L.teams.map(t => projected(t)), avg = pr.reduce((a, b) => a + b, 0) / pr.length;
  L.teams.forEach((t, i) => { const g = t.games.length, prior = (pr[i] - avg) * 1.2 - (t.division === 'FCS' ? 8 : 0); t.power = (g * t.power + 3 * prior) / (g + 3); });
  // FCS computer/seeding (owner Dec 19: a 7-5, 4-3 team was the #2 seed): resume first, like the
  // FBS committee fix. Wins/losses and conference record dominate; SOS, quality wins and margin
  // only separate similar records; old power (eye test/brand/prestige) is a capped tiebreak.
  const fcs = L.teams.filter(t => t.division === 'FCS');
  if (fcs.length) { const med = fcs.map(t => t.power).sort((a, b) => a - b)[fcs.length >> 1];
    for (const t of fcs) t.power = med + fcsScore(t) + Math.max(-2, Math.min(2, (t.power - med) * .15)); }
  // Dec 24: computer had 2-3/3-2 teams in its top 25 and 4-0 Oklahoma stuck
  // at #20 -- SE.rank is pure margin/SOS eye test with no resume. Losses must
  // cost real ground (like every real computer ranking), wins bank credit.
  for (const t of L.teams) if (t.division === 'FBS') t.power += (t.w - t.l * 2) * 1.1;
  const all = L.teams.slice().sort((a, b) => b.power - a.power);
  for (const d of ['FBS', 'FCS']) all.filter(t => t.division === d).forEach((t, i) => t.rank = i + 1);   // rank is within division, as every page displays it
  return all;
}
function gameRow(L, r, h, a, conf) {
  const g = r.g, top = (i) => { const all = [...g.players].filter(([p]) => L.teams[[h, a][i].i].roster.includes(p)).map(([p, s]) => ({ n: p.name, pos: p.pos, ...s }));
    const off = all.filter(x => x.att || x.car || x.rec).sort((x, y) => (y.py || 0) + (y.ry || 0) + (y.recy || 0) - (x.py || 0) - (x.ry || 0) - (x.recy || 0));   // Dec 28: every ball-handler listed so player sums foot to team totals
    const def = all.filter(x => x.tk >= 3 || x.sk || x.defint || x.pbu >= 2).sort((x, y) => (y.tk || 0) + (y.sk || 0) * 4 + (y.defint || 0) * 4 - (x.tk || 0) - (x.sk || 0) * 4 - (x.defint || 0) * 4).slice(0, 6);
    const line = all.filter(x => x.pan >= 3 || x.ska).sort((x, y) => (y.pan || 0) - (x.pan || 0)).slice(0, 3);
    const kick = all.filter(x => x.fga || x.xpa || x.punts >= 1);
    const seen = new Set(); return [...off, ...def, ...line, ...kick].filter(x => !seen.has(x.n) && seen.add(x.n)); };
  return { season: L.season, round: L.round + 1, home: h.i, away: a.i, hs: r.score[0], as: r.score[1], att: r.att, conf, ot: g.ot,
    box: { st: g.st, players: [top(0), top(1)], injuries: g.injuries, ev: g.events || [], pbp: g.pbp || [], pbpn: g.pbpNames || [] } };
}
module.exports = { schedRule, setNonConf, create, save, load, step, apply, rankAll, fcsScore, teamOvr, welcomePackage, welcomeLift, coachFloor };
