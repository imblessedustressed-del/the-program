// League runner: load state, apply the ADs' decisions, play one step, publish results. db = supabase-js client (service role).
'use strict';
const RS = require('../roster'), PO = require('../polls'), LG = require('../league'), AD = require('../ad'), P = require('../program'), EV = require('../events');
const SCHOOLS = require('../data/schools.json'), REAL = require('../data/real_history.json');

// player bio: height, weight, hometown (fixed per player: a hash of his name)
const CITIES = {}; for (const s of SCHOOLS) (CITIES[s.state] = CITIES[s.state] || []).push(s.city);
const STATES = Object.keys(CITIES);
const HW = { QB: [73, 77, 205, 230], RB: [68, 72, 195, 225], WR: [70, 76, 180, 210], TE: [75, 78, 240, 260], OL: [75, 79, 295, 330], DE: [75, 78, 250, 280], DT: [74, 77, 290, 320], LB: [72, 76, 225, 245], CB: [69, 73, 180, 200], S: [70, 74, 195, 215], K: [70, 74, 180, 205], P: [72, 76, 195, 220] };
function bio(name, pos, homeState) {
  let h = 2166136261; for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  const r = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
  const [a, b, c, d] = HW[pos] || [70, 75, 200, 230], ht = Math.round(a + r() * (b - a)), wt = Math.round((c + r() * (d - c)) / 5) * 5;
  const st = homeState && r() < .55 ? homeState : STATES[Math.floor(r() * STATES.length)], cs = CITIES[st] || ['Springfield'];
  return [ht, wt, cs[Math.floor(r() * cs.length)] + ', ' + st];
}

// next postseason matchup (playoff first round / bowl), set at regular-season end so ADs can scout
function postNext(t, L) {
  const B = L.bracket; if (!B || L.phase !== 'post') return null;
  const div = t.division, D = B[div] || {}, S = D.seeds, d = L.pday || 0;
  if (S && S.includes(t.i) && !t.out) { const seed = S.indexOf(t.i) + 1;
    if (!d) { if (seed <= 8) return { label: 'Playoff · first-round bye', seed, opp: null, home: 1 };
      return { label: 'Playoff first round', seed, opp: S[32 - seed], home: seed <= 16 ? 1 : 0 }; }   // 9v24 ... 16v17
    if (d === 1 && D.r1) { if (seed <= 8) return { label: 'Playoff round of 16', seed, opp: D.r1[8 - seed], home: 1 };
      const k = D.r1.indexOf(t.i); if (k >= 0) return { label: 'Playoff round of 16', seed, opp: S[7 - k], home: 0 }; }
    const rounds = [[2, 'r16', 'Playoff quarterfinal + semifinal', (r, k) => r[7 - k]], [3, 'sf', div === 'FCS' ? 'FCS CHAMPIONSHIP' : 'NATIONAL CHAMPIONSHIP', (r, k) => r[1 - k]]];   // Dec 29: 4-day postseason, QF/SF doubleheader Day 3
    for (const [pd, key, label, oppOf] of rounds) if (d === pd && D[key]) { const k = D[key].indexOf(t.i); if (k >= 0) return { label, seed, opp: oppOf(D[key], k), home: 0 }; }
    return null; }
  if (div === 'FBS' && d <= 1 && B.bowlTeams) { const bt = B.bowlTeams.slice(0, require('../season').BOWLS.length * 2), i = bt.indexOf(t.i);
    if (i >= 0) return { label: require('../season').BOWLS[Math.floor(i / 2)] + ' Bowl', opp: bt[i % 2 ? i - 1 : i + 1], home: i % 2 ? 0 : 1 }; }
  return null;
}
const RIVALS_OF = {}; for (const [a, b] of EV.RIVALS) { (RIVALS_OF[a] = RIVALS_OF[a] || []).push(b); (RIVALS_OF[b] = RIVALS_OF[b] || []).push(a); }
const teamRow = (t, L) => ({
  id: t.i, name: t.name, nickname: t.nickname, division: t.division, conference: t.conference, stars: t.stars, colors: t.colors,
  city: t.city, state: t.state, stadium: t.stadium, seats: t.seats, w: t.w, l: t.l, cw: t.cw || 0, cl: t.cl || 0, rank: t.rank || null,
  detail: {
    real: REAL[t.name] || null, sched: { hist: t.schedHist || [], next: t.schedNext || null, mustHard: LG.schedRule(t).mustHard, ok: ['hard', 'easy', 'cupcake'].filter(LG.schedRule(t).ok) },
    hist: t.history || [], hc: t.staff.HC ? { n: t.staff.HC.name, sw: t.staff.HC.sw || 0, sl: t.staff.HC.sl || 0, cw: t.staff.HC.cw || 0, cl: t.staff.HC.cl || 0, ti: t.staff.HC.titles || 0, cc: t.staff.HC.ccTitles || 0 } : null,
    rt: (() => { const r = RS.ratings(t.roster, t), b = P.staffBonus(t.staff), off = (r.qb * 1.5 + r.rb * .7 + r.wr + r.ol * 1.3) / 4.5 + b.off, def = (r.dl * 1.2 + r.lb * .8 + r.db * 1.2) / 3.2 + b.def; return { ovr: Math.round((off + def) / 2), off: Math.round(off), def: Math.round(def) }; })(),
    kr: (RS.returner(t.roster, t.kr) || {}).name || null, pr: (RS.returner(t.roster, t.pr) || {}).name || null, krSet: !!t.kr, prSet: !!t.pr,
    ev: (() => { const sch = []; (L.schedule || []).forEach((r, i) => { if (i < 3 && i >= L.round) { const g = r.find(([h]) => h === t); if (g) sch.push({ round: i, opp: g[1].name, neutral: (L.neutralGames || []).includes(i + '|' + t.i) }); } });
      return { incident: t.incident || null, draft: t.draft || null, donor: t.donor || null, invite: t.invite || null, joining: t.joining || null, build: t.build || null, acad: Math.round(t.acad ?? 70), pipe: t.pipe || { [t.state]: 35 + t.stars * 8 }, tvExp: Math.round(t.tvExp || 0), tvLast: t.tvLast || null, shady: t.shady || 0,
        ban: !!t.banNow, lockO: t.lockO || null, rivals: RIVALS_OF[t.name] || [], neutral: sch,
        fr: t.roster.filter(p => !p.redshirted).map(p => [p.name, p.pos, p.ovr, p.rs ? 1 : 0, p.yr, (p.ss && p.ss.gp) || 0]), ext: Object.fromEntries(Object.entries(t.staff).map(([k, c]) => [k, c && c.ext === L.season ? 1 : 0])),
        seatCost: t.division === 'FCS' ? 5000 : 5000 + t.stars * 700 }; })(),
    prices: (() => { const g = t.w + t.l, fill0 = .42 + t.hype / 200 + (g ? (t.w / g - .5) * .55 * Math.min(1, g / 3) : 0); return { ...P.recPrices(t, Math.min(1.2, fill0)), mood: P.fanMood(t, t.w, t.l), last: t.lastMood || null }; })(),
    proj: (() => { const g = t.w + t.l, w = g ? Math.round(12 * t.w / g) : 6, home = (L._schedRows ? L._schedRows.get(t).filter(x => x[2]).length : (L.schedule || []).filter(r => r.some(([h]) => h === t)).length) || 6, b = P.seasonBooks(t, { home, wins: w, losses: 12 - w, playoffWins: 0 });   // this season's books at the current pace
      return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : v])); })(),
    // what the program is worth: about 3.5 years of revenue, plus its name, its buildings and its stadium (real valuations put Ohio State, Texas near $1B+)
    value: Math.round((P.seasonBooks(t, { home: 6, wins: 6, losses: 6, playoffWins: 0 }).income * 3.5 + t.prestige * 1.2e6 + t.facilities * 6e5 + t.seats * 250) / 1e5) * 1e5,
    tvExp: Math.round(t.tvExp || 0), tvLast: t.tvLast || null, grit: t.grit ? { lvl: t.grit.lvl || 0, pts: Math.round(t.grit.pts || 0), streak: t.grit.streak || 0, years: t.grit.years || 0, name: P.GRIT_NAMES[t.grit.lvl || 0] } : null, delegate: t.delegate || null, off: t.off, def: t.def, oplan: t.oplan || 'Balanced', dplan: t.dplan || 'Balanced', tempo: t.tempo || 'Traditional huddle', hype: Math.round(t.hype), prestige: Math.round(t.prestige),
    tvDeal: t.tvPool ? { pool: t.tvPool, equal: t.tvEqual, brand: t.tvBrand, mul: +(t.tvMul || 1).toFixed(3), season: t.tvSeason || null } : null, facilities: Math.round(t.facilities), nil: Math.round(t.nil), payCap: P.payCap(t, L.season), nilMax: P.nilMax(t, L.season), cash: Math.round(t.cash), banked: { gate: Math.round(t.ticketRev || 0), conc: Math.round(t.concRev || 0), merch: Math.round(t.merchRev || 0), out: Math.round((t.nilSpend || 0) + (t.salarySpend || 0) + (t.opsSpend || 0)) }, ticket: Math.round(t.ticket), brand: t.brand,
    staff: Object.fromEntries(Object.entries(t.staff).map(([k, c]) => [k, c && { id: c.id, name: c.name, ovr: c.ovr, age: c.age, recruit: c.recruit, develop: c.develop, calls: c.calls, off: c.off, def: c.def, salary: c.salary, years: c.years, interim: c.interim ? 1 : 0, sw: c.sw || 0, sl: c.sl || 0, cw: c.cw || 0, cl: c.cl || 0, titles: c.titles || 0, ccTitles: c.ccTitles || 0, pers: c.pers || null }])),
    oline: RS.line(t.roster, t.oline).five.map(p => p ? p.name : null), olineSet: !!t.oline,
    roster: t.roster.map(p => [p.name, p.pos === 'OL' ? (p.spot || 'OL') : p.pos, p.yr, p.stars, p.ovr, p.inj || 0, (a => RS.ATTR.map(k => a[k]))(RS.attrs(p)), p.ds ?? null, ...bio(p.name, p.pos, t.state), p.ss || null, p.car || [], p.heisman || 0, p.sb || 0, p.hg || 0, p.redshirted ? 2 : p.rs ? 1 : 0, p.spot || null, p.ath ? 1 : 0, p.fits || null]),
    schedule: (L._schedRows && L._schedRows.get(t)) || (L.schedule || []).map((r, i) => { const g = r.find(([h, a]) => h === t || a === t); return g ? [i + 1, (g[0] === t ? g[1] : g[0]).i, g[0] === t ? 1 : 0] : [i + 1, null, 0]; }),
    books: t.books ? Object.fromEntries(Object.entries(t.books).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : v])) : null,
    history: t.history, signed: (t.signed || []).map(r => r.id), board: t.human ? t.recruitActs || [] : undefined,
    postNext: postNext(t, L), seed: t.seed || null, inPlayoff: t.inPlayoff || 0, playoffWins: t.playoffWins || 0, bowl: t.bowl || 0, bowlWin: t.bowlWin || 0, att: t.att,
  },
});


// Dec 27: healed rows carried only points (Team Stats undefined, players empty).
// Rebuild full box from state: team season totals/game scaled to actual score,
// player season lines/game likewise. Seeded by matchup so rewrites are stable.
function rebuiltBox(h, a, hs, aws) {
  let sd = ((h.i + 1) * 2654435761 + (a.i + 1) * 97 + hs * 131 + aws) % 4294967296;
  const rr = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; };
  const side = (t, pts) => {
    const ts = t.ts || {}, gp = Math.max(1, ts.g || t.games.length || 8);
    const ratio = Math.max(.55, Math.min(1.6, pts / Math.max(7, (ts.pf || 210) / gp)));
    const passY = Math.round(((ts.py || 2000) / gp) * ratio * (.9 + rr() * .2));
    const rushY = Math.round(((ts.ry || 1300) / gp) * ratio * (.9 + rr() * .2));
    const passA = Math.max(12, Math.round(passY / 7.1)), rushA = Math.max(14, Math.round(rushY / 4.4));
    const third = 11 + Math.round(rr() * 4);
    const st = { pts, plays: passA + rushA, yds: passY + rushY, passA, passC: Math.round(passA * (.58 + rr() * .1)), passY,
      passTD: Math.max(0, Math.round(pts / 14)), int: rr() < .45 ? 1 : 0, rushA, rushY, rushTD: Math.max(0, Math.round(pts / 16)),
      sacks: Math.round(rr() * 3), fumL: rr() < .3 ? 1 : 0, third, thirdC: Math.round(third * (.3 + rr() * .3)),
      fourth: 1, fourthC: rr() < .5 ? 1 : 0, fga: Math.round(rr() * 2), fgm: 0, punts: Math.max(2, Math.round(7 - pts / 9)),
      pen: 4 + Math.round(rr() * 5), penY: 0, fd: Math.round((passY + rushY) / 17) };
    st.fgm = Math.min(st.fga, Math.max(0, Math.round((pts % 7) / 3)));
    const R = t.roster.filter(x => x.ss).map(x => {
      const gpp = Math.max(1, x.ss.gp || gp), o = { n: x.name, pos: x.pos === 'OL' ? (x.spot || 'OL') : x.pos };
      for (const k of ['cmp','att','py','ptd','int','car','ry','rtd','rec','recy','rectd','sk','defint','tk','solo','tfl','pbu','fga','fgm','xpa','xpm','punts','puntY','in20','pan','ska'])
        o[k] = Math.round(((x.ss[k] || 0) / gpp) * ratio * (.85 + rr() * .3));
      if (o.cmp > o.att) o.cmp = o.att; if (o.xpm > o.xpa) o.xpm = o.xpa; if (o.fgm > o.fga) o.fgm = o.fga;
      return o;
    });
    const off = R.filter(x => x.att || x.car >= 3 || x.rec >= 2).sort((x,y) => (y.py+y.ry+y.recy)-(x.py+x.ry+x.recy)).slice(0,8);
    const def = R.filter(x => x.tk >= 3 || x.sk || x.defint || x.pbu >= 2).sort((x,y) => (y.tk+y.sk*4+y.defint*4)-(x.tk+x.sk*4+x.defint*4)).slice(0,6);
    const line = R.filter(x => x.pan >= 3 || x.ska).sort((x,y) => y.pan-x.pan).slice(0,3);
    const kick = R.filter(x => x.fga || x.xpa || x.punts >= 2);
    const seen = new Set();
    const players = [...off,...def,...line,...kick].filter(x => !seen.has(x.n) && seen.add(x.n));
    // Dec 28 audit: rebuilt boxes must foot -- team totals = player sums
    const sum = k => players.reduce((a, x) => a + (x[k] || 0), 0);
    st.passY = sum('py'); st.passA = Math.max(st.passC = sum('cmp'), sum('att')); st.rushY = sum('ry'); st.rushA = sum('car');
    st.yds = st.passY + st.rushY; st.plays = st.passA + st.rushA; st.punts = sum('punts'); st.penY = st.pen * 7; st.passTD = sum('ptd'); st.rushTD = sum('rtd'); st.int = sum('int');
    return { st, players };
  };
  const H = side(h, hs), A = side(a, aws);
  return { st: [H.st, A.st], players: [H.players, A.players], injuries: [], ev: [], pbp: [], pbpn: [], rebuilt: 1 };
}

// season stats: player leaders, team stats, head coach records
function stats(L) {
  const P = []; for (const t of L.teams) for (const p of t.roster) if (p.ss) P.push([p, t]);
  // top n PER DIVISION, merged and re-sorted: picking top-n overall then filtering
  // FBS/FCS on the page left only 12 FBS receptions leaders (owner Dec 25)
  const top = (f, n = 25, min = () => true) => { const pool = P.filter(([p, t]) => min(p.ss, t) && f(p.ss) > 0).sort((a, b) => f(b[0].ss) - f(a[0].ss));
    return ['FBS', 'FCS'].flatMap(d => pool.filter(([, t]) => t.division === d).slice(0, n)).sort((a, b) => f(b[0].ss) - f(a[0].ss))
      .map(([p, t]) => ({ n: p.name, pos: p.pos === 'OL' ? (p.spot || 'OL') : p.pos, yr: p.yr, rs: p.redshirted ? 2 : p.rs ? 1 : 0, t: t.i, d: t.division, s: p.ss })); };
  const lead = {
    pass: top(s => s.py), passTD: top(s => s.ptd), rate: top(s => s.att ? (s.py + 20 * s.ptd - 45 * s.int) / s.att : 0, 25, (s, t) => s.att >= 15 * Math.max(1, t.games.length)),
    rush: top(s => s.ry), rushTD: top(s => s.rtd), rec: top(s => s.recy), recN: top(s => s.rec), recTD: top(s => s.rectd),
    sack: top(s => s.sk), int: top(s => s.defint), tack: top(s => s.tk), tfl: top(s => s.tfl), pbu: top(s => s.pbu), fg: top(s => s.fgm), punt: top(s => s.punts ? s.puntY / s.punts : 0, 25, s => s.punts >= 10), pan: top(s => s.pan),
  };
  const teams = L.teams.filter(t => t.ts).map(t => ({ t: t.i, d: t.division, ...t.ts }));
  // Coach records (Dec 30 cleanup, Bobby: old Clemson coach vanished):
  // current HCs PLUS departed HCs still in the pool with a career record
  // (fired/free-agent/NFL/retired -- archive stamps in carousel/ad), deduped
  // by coach id, departed capped top-120 per division by career wins.
  const coaches = (() => { const cur = [], seen = new Set();
    for (const t of L.teams) { const c = t.staff.HC; if (!c) continue; seen.add(c.id);
      cur.push({ id: c.id, cur: 1, t: t.i, d: t.division, n: c.name, ovr: c.ovr, off: c.off, def: c.def, sw: c.sw || 0, sl: c.sl || 0, cw: c.cw || 0, cl: c.cl || 0, ti: c.titles || 0, cc: c.ccTitles || 0 }); }
    const byName = new Map(L.teams.map(t => [t.name, t])), gone = [];
    for (const c of L.pool || []) { if (c.role !== 'HC' || seen.has(c.id) || !((c.cw || 0) + (c.cl || 0))) continue;
      const lt = c.lastTeam != null ? L.teams[c.lastTeam] : byName.get(c.firedFrom);
      gone.push({ id: c.id, cur: 0, t: lt ? lt.i : null, d: c.lastDiv || (lt && lt.division) || 'FBS', n: c.name, ovr: c.ovr, off: c.off, def: c.def, sw: c.sw || 0, sl: c.sl || 0, cw: c.cw || 0, cl: c.cl || 0, ti: c.titles || 0, cc: c.ccTitles || 0, ls: c.lastSeason || c.firedSeason || null, how: c.how || 'Free agent' }); }
    return cur.concat(['FBS', 'FCS'].flatMap(d => gone.filter(x => x.d === d).sort((a, b) => b.cw - a.cw || a.cl - b.cl).slice(0, 120))); })();
  const played = L.teams.some(t => t.games.length);
  let pre = null;
  if (!played) {   // preseason: on paper, the best players on the best teams
    const C = []; for (const t of L.teams) if (t.division === 'FBS') for (const p of t.roster) C.push({ p, t, sc: p.ovr * 1.6 + t.stars * 4 + ({ QB: 14, RB: 9, WR: 7, TE: 2 }[p.pos] || -40) + (p.yr === 'SR' || p.yr === 'JR' ? 3 : 0) });
    const line = c => ({ n: c.p.name, pos: c.p.pos === 'OL' ? (c.p.spot || 'OL') : c.p.pos, yr: c.p.yr, rs: c.p.redshirted ? 2 : c.p.rs ? 1 : 0, t: c.t.i, ovr: c.p.ovr });
    const slots = { QB: 1, RB: 2, WR: 3, TE: 1, OL: 5, DE: 2, DT: 2, LB: 3, CB: 3, S: 2, K: 1, P: 1 }, aa = {};
    const pick = (pool, ok = () => true, skip) => { const o = {}; for (const ps in slots) { const cand = pool.filter(c => c.p.pos === ps && ok(c.p) && !(skip && skip.has(c.p))).sort((a, b) => b.p.ovr - a.p.ovr || b.t.stars - a.t.stars);
      let s; if (ps === 'OL') { s = []; for (const spot of RS.OL_SPOTS) { const c = cand.find(x => (x.p.spot || 'LT') === spot && !s.includes(x)); if (c) s.push(c); } for (const c of cand) { if (s.length >= 5) break; if (!s.includes(c)) s.push(c); } }
      else s = cand.slice(0, slots[ps]);
      if (skip) s.forEach(c => skip.add(c.p)); o[ps] = s.map(line); } return o; };
    const used = new Set(); Object.assign(aa, pick(C, undefined, used)); const aa2 = pick(C, undefined, used), aafr = pick(C, p => p.yr === 'FR');
    const conf = {}, all = []; for (const t of L.teams) for (const p of t.roster) all.push({ p, t, sc: p.ovr * 1.6 + ({ QB: 14, RB: 9, WR: 7, TE: 2 }[p.pos] || 0) });
    const by = {}; for (const c of all) if (c.t.conference && c.t.conference !== 'Independent') (by[c.t.conference] = by[c.t.conference] || []).push(c);
    const top = (P, f) => { const c = P.filter(f).sort((a, b) => b.sc - a.sc)[0]; return c ? line(c) : null; };
    for (const [cn, P] of Object.entries(by)) conf[cn] = { opoy: top(P, c => ['QB', 'RB', 'WR', 'TE'].includes(c.p.pos)), dpoy: top(P, c => ['DE', 'DT', 'LB', 'CB', 'S'].includes(c.p.pos)), foy: top(P, c => c.p.yr === 'FR'), team: pick(P) };
    pre = { heisman: C.sort((a, b) => b.sc - a.sc).slice(0, 5).map(line), aa, aa2, aafr, conf };
  }
  // FCS preseason picks, published all season so the FCS tab has its bottom link like FBS
  const preFcs = (L.preFcsCache && L.preFcsCache.season === L.season && L.preFcsCache.v === 2) ? L.preFcsCache.data : (() => { const C = []; for (const t of L.teams) if (t.division === 'FCS') for (const q of t.roster) C.push({ p: q, t, sc: q.ovr * 1.6 + t.stars * 4 + ({ QB: 14, RB: 9, WR: 7, TE: 2 }[q.pos] || -40) + (q.yr === 'SR' || q.yr === 'JR' ? 3 : 0) });
    const line = c => ({ n: c.p.name, pos: c.p.pos === 'OL' ? (c.p.spot || 'OL') : c.p.pos, yr: c.p.yr, rs: c.p.redshirted ? 2 : c.p.rs ? 1 : 0, t: c.t.i, ovr: c.p.ovr });
    const slots = { QB: 1, RB: 2, WR: 3, TE: 1, OL: 5, DE: 2, DT: 2, LB: 3, CB: 3, S: 2, K: 1, P: 1 };
    const pick = (pool, ok = () => true, skip) => { const o = {}; for (const ps in slots) { const cand = pool.filter(c => c.p.pos === ps && ok(c.p) && !(skip && skip.has(c.p))).sort((a, b) => b.p.ovr - a.p.ovr || b.t.stars - a.t.stars);
      let s2; if (ps === 'OL') { s2 = []; for (const spot of RS.OL_SPOTS) { const c = cand.find(x => (x.p.spot || 'LT') === spot && !s2.includes(x)); if (c) s2.push(c); } for (const c of cand) { if (s2.length >= 5) break; if (!s2.includes(c)) s2.push(c); } }
      else s2 = cand.slice(0, slots[ps]);
      if (skip) s2.forEach(c => skip.add(c.p)); o[ps] = s2.map(line); } return o; };
    const used = new Set(), aa = pick(C, undefined, used), aa2 = pick(C, undefined, used), aafr = pick(C, q => q.yr === 'FR');
    const by = {}; for (const c of C) if (c.t.conference && c.t.conference !== 'Independent') (by[c.t.conference] = by[c.t.conference] || []).push(c);
    const top = (P, f) => { const c = P.filter(f).sort((a, b) => b.sc - a.sc)[0]; return c ? line(c) : null; };
    const conf = {}; for (const [cn, P] of Object.entries(by)) { const u = new Set(); conf[cn] = { opoy: top(P, c => ['QB', 'RB', 'WR', 'TE'].includes(c.p.pos)), dpoy: top(P, c => ['DE', 'DT', 'LB', 'CB', 'S'].includes(c.p.pos)), foy: top(P, c => c.p.yr === 'FR'), team: pick(P, undefined, u), team2: pick(P, undefined, u), teamfr: pick(P, q => q.yr === 'FR') }; }
    return { payton: C.slice().sort((a, b) => b.sc - a.sc).slice(0, 5).map(line), aa, aa2, aafr, conf }; })();
  if (!L.preFcsCache || L.preFcsCache.season !== L.season) L.preFcsCache = { season: L.season, v: 2, data: preFcs };   // preseason picks: compute once a season, not every publish (edge CPU, Dec 24)
  const watchList = require('../awards').watch(L);
  const next = L.phase === 'regular' && L.schedule[L.round] ? L.schedule[L.round].map(([h, a]) => [h.i, a.i]) : L.phase === 'post' && !L.pday && L.bracket ? L.teams.flatMap(t => { const x = postNext(t, L); return x && x.opp != null && x.home ? [[t.i, x.opp]] : []; }) : [];
  const bracket = L.bracket && L.bracket.FBS ? { FBS: L.bracket.FBS.seeds, FCS: L.bracket.FCS && L.bracket.FCS.seeds, bowls: (L.bracket.bowlTeams || []).slice(0, require('../season').BOWLS.length * 2) } : null;
  const RP = { 5: 100, 4: 60, 3: 30, 2: 12, 1: 4 }, rc = L.teams.filter(t => t.signed && t.signed.length).map(t => { const s = t.signed.slice().sort((a, b) => b.ovr - a.ovr);
    return { t: t.i, d: t.division, n: s.length, s5: s.filter(r => r.stars === 5).length, s4: s.filter(r => r.stars === 4).length, s3: s.filter(r => r.stars === 3).length, avg: +(s.reduce((a, r) => a + r.stars, 0) / s.length).toFixed(2), pts: Math.round(s.reduce((a, r, i) => a + (RP[r.stars] + r.ovr / 10) * Math.pow(.97, i), 0)) }; }).sort((a, b) => b.pts - a.pts);
  const recClass = { FBS: rc.filter(x => x.d === 'FBS').slice(0, 50), FCS: rc.filter(x => x.d === 'FCS').slice(0, 25), all: Object.fromEntries(['FBS', 'FCS'].flatMap(d => rc.filter(x => x.d === d).map((x, i) => [x.t, i + 1]))) };
  const portal = []; for (const t of L.teams) for (const p of t.roster) if (p.portal) portal.push({ n: p.name, pos: p.pos === 'OL' ? (p.spot || 'OL') : p.pos, yr: p.yr, rs: p.redshirted ? 2 : p.rs ? 1 : 0, stars: p.stars, ovr: p.ovr, from: t.i, lead: p.portalLead ?? null, to: p.portalTo ?? null, nil: p.portalNil || Math.round(Math.max(4e4, Math.pow(Math.max(0, p.ovr - 64), 2) * 3800)) });
  portal.sort((a, b) => b.ovr - a.ovr);
  return { season: L.season, pday: L.pday || 0, nr: L.schedule.length, portal: portal.slice(0, 400), challenges: (L.challenges || []).slice(-30), bugs: (L.bugs || []).slice(-100), lastSeen: L.lastSeen || {}, series: (L.series || []).filter(x => x.season >= L.season), next, bracket, recClass, lead, teams, coaches, watch: watchList, heisBallot: L.round >= 10 && L.phase === 'regular' ? { finalists: watchList.slice(0, 3), votes: Object.keys(L.heisVotes || {}).length } : null, watchFcs: require('../awards').watchFcs(L), preFcs, draftBoard: L.draftBoard || null, kiperFinal: L.kiperFinal || null, draftHistory: L.draftHistory || [], draftProj: require('../events').draftProjection(L),
    allTime: (() => { const champs = new Set(); if (L.phase !== 'regular') { const by = {}; for (const t of L.teams) if (t.conference && t.conference !== 'Independent') (by[t.conference] = by[t.conference] || []).push(t);
        const pc0 = (w, l) => w + l ? w / (w + l) : 0; for (const ts of Object.values(by)) champs.add(ts.slice().sort((a, b) => pc0(b.cw, b.cl) - pc0(a.cw, a.cl) || b.cw - a.cw || pc0(b.w, b.l) - pc0(a.w, a.l) || (a.rank || 999) - (b.rank || 999))[0]); }
      const calc = div => L.teams.filter(t => t.division === div).map(t => { const R = REAL[t.name] || {}, H = t.history || [], cur = H.some(x => x.s === L.season);
      // Day 5 writes this season into history; before that credit this year's conference title + bowl win live, after that history carries them (cur) so nothing double-counts, W-L included
      const nc = (div === 'FCS' ? (R.fcs || 0) : (R.nc || 0)) + H.filter(x => x.nc).length, cc = (R.cc || 0) + H.filter(x => x.cc).length + (!cur && champs.has(t) ? 1 : 0);
      const bw = (R.bw || 0) + H.filter(x => x.bowl && x.bowlWin).length + (!cur && t.bowl === 1 && t.bowlWin ? 1 : 0), w = (R.w || 0) + H.reduce((a, x) => a + x.w, 0) + (cur ? 0 : t.w), l = (R.l || 0) + H.reduce((a, x) => a + x.l, 0) + (cur ? 0 : t.l);
      const pct = w + l ? w / (w + l) : 0, score = nc * 100 + cc * 12 + bw * 6 + pct * 220 + Math.min(60, w / 18);
      return { t: t.i, name: t.name, nc, cc, bw, w, l, pct: Math.round(pct * 1000) / 10, score: Math.round(score) }; }).sort((a, b) => b.score - a.score).slice(0, 35);
      return { FBS: calc('FBS'), FCS: calc('FCS') }; })(),
    declared: (() => { const out = []; for (const t of L.teams) for (const d of t.draft || []) if (!d.kept) out.push({ name: d.name, pos: d.pos, ovr: d.ovr, t: t.i, school: t.name });
      return out.sort((a, b) => b.ovr - a.ovr).slice(0, 40); })(),   // early entries, published Day 5 so draft night has a build-up
    // Bell Kiper's board runs all season now (owner Dec 23: reset for the new season):
    // preseason board from seniors + draft-ready juniors, updated every game day as
    // production lands; once juniors declare (Day 5) only declared juniors stay on it.
    kiper: (() => { const PV = { QB: 5, DE: 4, CB: 3.5, WR: 3, OL: 4.5, LT: 5.5, RT: 5, LG: 4, RG: 4, C: 4, DT: 2, TE: 2.5, LB: 0.5, S: 1.5, RB: 1.5, K: -1.5, P: -1.5 }; /* Dec 28 specialists */ const pool = [];
      const declared = new Set(); for (const t of L.teams) for (const d of t.draft || []) if (!d.kept) declared.add(t.i + '|' + d.name);
      for (const t of L.teams) for (const p of t.roster) if (p.yr === 'SR' || (p.yr === 'JR' && (declared.size ? declared.has(t.i + '|' + p.name) : p.ovr >= 84))) {
        const ss = p.ss || {}, stat = Math.min(5, ((ss.py||0)/1100) + ((ss.ptd||0)/10) + ((ss.ry||0)/450) + ((ss.recy||0)/450) + ((ss.sk||0)/3.5) + ((ss.defint||0)/2.5) + ((ss.tk||0)/45) + ((ss.tfl||0)/8) + (((ss.rtd||0)+(ss.rectd||0))/7) + (p.pos==='OL' ? (ss.pan||0)/30 - (ss.ska||0)/2 : 0) + (p.pos==='K' && ss.fga ? (ss.fgm/ss.fga-.7)*4 : 0) + (p.pos==='P' && ss.punts ? Math.max(-2, Math.min(2, (ss.puntY/ss.punts-38)/4)) : 0));   // Dec 28: Kiper counts OL pancakes / kicking like draft night -- OL no longer vanish mid-season
        pool.push({ name: p.name, pos: p.pos === 'OL' ? (p.spot || 'OL') : p.pos, ovr: p.ovr, yr: p.yr, rs: p.redshirted ? 2 : p.rs ? 1 : 0, t: t.i, school: t.name, ss, g: p.ovr + (PV[p.pos === 'OL' ? (p.spot || 'OL') : p.pos] || 0) + stat + (t.division === 'FCS' ? -5 : 0) + (p.yr === 'JR' ? 1.2 : 0) }); // Kiper moves weekly, same scale the MFL clubs grade on (Dec 22 audit)
      }
      return pool.sort((a, b) => b.g - a.g).slice(0, 20); })(), pre: pre || (L.preAwards && L.preAwards.season === L.season ? L.preAwards.data : null) };
}
// College G-Day: the next game day's biggest matchup by AP rank (then the computer)
function gday(L) {
  if (L.phase !== 'regular' || !L.schedule[L.round]) return null;
  const ap = new Map(((L.polls || {}).ap || []).map((r, i) => [r.t, i + 1])), sc = t => ap.has(t.i) ? 30 - ap.get(t.i) : Math.max(0, 10 - (t.rank || 99) / 10);
  const rr = L.schedule[L.round].filter(([h, a]) => ap.has(h.i) && ap.has(a.i)).sort((x, y) => Math.max(ap.get(x[0].i), ap.get(x[1].i)) - Math.max(ap.get(y[0].i), ap.get(y[1].i)) || (ap.get(x[0].i) + ap.get(x[1].i)) - (ap.get(y[0].i) + ap.get(y[1].i)));   // ranked vs ranked first, best lower-ranked team wins
  const g = rr[0] || L.schedule[L.round].filter(([h, a]) => h.division === 'FBS' && a.division === 'FBS').sort((x, y) => (Math.max(sc(y[0]), sc(y[1])) + 3 * Math.min(sc(y[0]), sc(y[1]))) - (Math.max(sc(x[0]), sc(x[1])) + 3 * Math.min(sc(x[0]), sc(x[1]))))[0];
  return g && { round: L.round + 1, home: g[0].i, away: g[1].i, hr: ap.get(g[0].i) || null, ar: ap.get(g[1].i) || null, stadium: g[0].stadium, city: g[0].city, state: g[0].state, seats: g[0].seats };
}
async function chunked(db, table, rows, n = 500, opts) {
  // Dec 24 #67: one 67-row teams upsert (huge detail JSON) hit the DB
  // statement timeout and killed the rest of publish. Small chunks, and a
  // timed-out chunk splits in half and retries instead of dying.
  const put = async part => { const { error } = await db.from(table).upsert(part, opts); if (!error) return;
    if (part.length > 1 && /timeout|canceling statement|statement|resource|abort|500|546/i.test(error.message || '')) { const h = Math.ceil(part.length / 2); await put(part.slice(0, h)); return put(part.slice(h)); }
    throw new Error(table + ': ' + error.message); };
  for (let i = 0; i < rows.length; i += n) await put(rows.slice(i, i + n));
}

const GAME_DAYS = [0, 1, 2, 3, 4, 5, 6];   // regular season: Mon, Wed, Fri, Sat (4 a week = 12 games in 3 weeks); postseason and offseason run every day
async function run(db, { init = false, publish = false, auto = false, repoll = false, phase = null, migrateOnly = false } = {}) {
  // Dec 24, 2026: edge publish split into phases (apply/main/recruits/coaches),
  // each its own edge invocation with a fresh ~2s CPU budget. One publish doing
  // migration + stats + 266 team rows + 6k recruits + 2k coaches died with
  // WORKER_RESOURCE_LIMIT (runs #58-61). No phase = everything (back-compat).
  // The deployed edge function only forwards init/publish/auto/repoll booleans
  // (runner/index.ts in repo also forwards ?phase= once redeployed), so phases
  // are encoded in those: publish+auto=apply, publish=main,
  // publish+repoll=recruits, publish+auto+repoll=coaches, publish+init=teams.
  if (publish && !phase) phase = init && auto && repoll ? 'teams4' : init && repoll ? 'teams3' : init && auto ? 'teams2' : init ? 'teams' : auto && repoll ? 'coaches' : auto ? 'apply' : repoll ? 'recruits' : 'main';
  if (phase && phase.startsWith('teams')) init = false;   // encoding only -- never re-init the league
  if (phase !== 'main') repoll = false;
  let wd = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })).getDay();
  if (auto && !init && !publish) {
    wd = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })).getDay();
    const { data: lg } = await db.from('league').select('phase').eq('id', 1).maybeSingle();
    if (lg && lg.phase === 'regular' && !GAME_DAYS.includes(wd)) return { ok: true, skipped: 'not a game day', wd };
  }
  const t0 = Date.now(), note = [];
  let { data: st, error } = await db.rpc('runner_state_get'); if (error) throw error;
  let L;
  if (!st || init) { L = LG.create(SCHOOLS, 20261211); note.push('new league'); }
  else L = LG.load(JSON.parse(st), { deferRealign: publish, light: publish });   // migration runs in the GitHub runner, never the edge worker
  // who runs which school
  const { data: mgrs } = await db.from('managers').select('*');
  const byTeam = new Map((mgrs || []).filter(m => m.team != null).map(m => [m.team, m]));
  for (const t of L.teams) t.human = byTeam.has(t.i) ? 1 : 0;
  const doActs = !publish || phase === 'apply';   // declared before first use below (TDZ crash, run #66 publish)
  // Jan 2, 2027 commissioner order (Bobby: "delete that profile there ain't
  // no Coach Penis in this game"): one-time guarded purge of the exact name
  // only, before welcome/reputation/policy so nothing pays or resurrects.
  // Team returns to a computer AD; all per-AD state entries cleared.
  // Jan 2 follow-up: purge by PRESENCE, not by flag. The heal tick's
  // GitHub-side migrateOnly run uses a mock db whose delete/update calls are
  // swallowed, yet it saves state -- if the edge apply phase ran a stale
  // cached bundle (raw cache ~5 min) that same tick, the flag saved with the
  // managers row intact and a flag-gated purge could never fire again.
  // Presence-gated is idempotent: real-db runs delete, mock runs no-op.
  if (doActs && (mgrs || []).some(m => m.name === 'Coach Penis')) {
    L.deleteCoachPenisJan2 = 1;
    for (const m of [...(mgrs || [])]) {
      if (m.name !== 'Coach Penis') continue;
      if (m.team != null && L.teams[m.team]) { byTeam.delete(m.team); L.teams[m.team].human = 0;
        delete L.teams[m.team].delegate; delete L.teams[m.team].autoDelegate;
        await db.from('teams').update({ manager: null }).eq('id', m.team); }
      await db.from('managers').delete().eq('user_id', m.user_id);
      const i = mgrs.indexOf(m); if (i >= 0) mgrs.splice(i, 1);
      for (const k of ['lastSeen','firstSeen','welcomePkg','welcomeSeen','teamSince','repLift','heisVotes']) if (L[k]) delete L[k][m.user_id];
      (L._purgedJan2 = L._purgedJan2 || []).push(m.user_id);
      note.push('deleted AD profile Coach Penis (commissioner order Jan 2)');
    }
  }
  // Dec 30, 2026 reputation standing fix (Bobby: still F after two years).
  // One-time retroactive recompute from credited history on the new standing
  // scale (ad.js repRecompute); runs on any invocation before the slot check
  // so a publish/heal tick applies it without playing a game, and is
  // idempotent until the flag saves. Late Season 2 joiners (first seen
  // Dec 27+, one credited entry, now Season 3) banked a season they barely
  // ran under the old code -- that entry is removed, back to unproven.
  L.teamSince = L.teamSince || {}; L.repLift = L.repLift || {};
  if (!L.repFixDec30) {
    for (const m of mgrs || []) {
      let hist = m.history || [];
      const first = (L.firstSeen || {})[m.user_id];
      if (L.season === 3 && hist.length === 1 && first && first >= '2026-12-27') hist = [];
      const rep = AD.repRecompute(hist, L.teams);
      if (rep !== (m.rep || 0) || hist.length !== (m.history || []).length || hist.length) { m.rep = rep; m.history = hist; await db.from('managers').update({ rep, history: hist }).eq('user_id', m.user_id); note.push(`reputation recomputed ${m.name} -> ${rep}`); }
    }
    L.repFixDec30 = 1;
  }
  // Tenure tracking for the season-credit guard: when each AD was first seen
  // holding his current team (season/round/phase). Existing ADs seed at
  // Season 3 round 0, so this season is fully theirs to own.
  for (const m of mgrs || []) {
    if (m.team == null) { delete L.teamSince[m.user_id]; continue; }
    const ts = L.teamSince[m.user_id];
    if (!ts || ts.team !== m.team) L.teamSince[m.user_id] = { team: m.team, season: L.season, round: L.round || 0, phase: L.phase };
  }
  // Owner Dec 23, 2026: new ADs can select any team. The take_job RPC still
  // gates 4-6 star schools behind reputation, so job-hunting ADs are lifted
  // to 80 each run (any school passes). Dec 30: the earned standing is kept
  // in L.repLift and restored once he holds a job, so the lift never
  // inflates (or resets) a proven AD's reputation.
  for (const m of doActs ? (mgrs || []) : []) {
    if (m.team == null && (m.rep || 0) < 80) { if (L.repLift[m.user_id] == null) L.repLift[m.user_id] = m.rep || 0; m.rep = 80; await db.from('managers').update({ rep: 80 }).eq('user_id', m.user_id); }
    else if (m.team != null && L.repLift[m.user_id] != null) { m.rep = L.repLift[m.user_id]; delete L.repLift[m.user_id]; await db.from('managers').update({ rep: m.rep }).eq('user_id', m.user_id); }
    else if (m.team != null && (m.rep || 0) >= 80 && !(m.history && m.history.length)) { m.rep = 0; await db.from('managers').update({ rep: 0 }).eq('user_id', m.user_id); }
  }
  const n0 = L.news.length;
  // New-AD welcome package (owner, Dec 24, 2026, standing until he says
  // further): first time an AD holds a team, his program is lifted to a C
  // overall with coaches to match (if below) plus a $10M signing bonus.
  // Once per AD ever (L.welcomePkg), never Bobby. Owner clarified same
  // evening: recent new ADs count too -- Coach Weather (James Madison) and
  // Jorge Pickens (VMI), already commissioner-boosted, still get their $10M
  // once, as does CLemPTT (New Mexico). So on first deploy, ADs first seen
  // on/after Dec 24, 2026 (or not yet seen by a run) collect; only ADs
  // seen holding teams before that are seeded L.welcomeSeen unpaid.
  // A job-hunting AD is not marked seen until he actually holds a team,
  // so picking a school days later still pays. Runs before the policy
  // loop below sets firstSeen, and before games play.
  if (doActs) {
    const baseline = !L.welcomeSeen;
    L.welcomePkg = L.welcomePkg || {}; L.welcomeSeen = L.welcomeSeen || {}; L.firstSeen = L.firstSeen || {};
    for (const m of mgrs || []) {
      if (m.team == null || !L.teams[m.team]) continue;
      if (L.welcomePkg[m.user_id]) { const pkg = L.welcomePkg[m.user_id], t = L.teams[m.team];
        const n = pkg.season === L.season ? LG.coachFloor(t) : 0; /* Dec 28 welcome-season only */ if (n) note.push(`welcome coach top-up ${m.name} ${t.name} ${n} coaches floored`);
        // Dec 30 cleanup (Jackess4334/Duquesne): a postseason joiner's lift
        // was undone by Day-4 graduation/setup in the same run -- news said
        // C, page showed D+. One careful re-lift, roster/coaches only,
        // cash untouched, never a second $10M.
        if (pkg.team === m.team && !pkg.relifted && L.season <= pkg.season + 1 && LG.teamOvr(t) < 70) {
          const r = LG.welcomeLift(t); pkg.relifted = L.season;
          L.news.push({ s: L.season, txt: `🎁 Welcome package check: ${m.name}'s ${t.name} program is lifted to a C overall (${r.before} → ${r.after}) with coaches to match, as promised when he took over.` });
          note.push(`welcome re-lift ${m.name} ${t.name} ${r.before}->${r.after}, no cash`); }
        continue; }   // Dec 24 audit: already-paid ADs (New Mexico) get coach floor, no second $10M
      if (L.welcomeSeen[m.user_id] != null) continue;
      if (m.name === 'Bobby W' || (baseline && L.firstSeen[m.user_id] && L.firstSeen[m.user_id] < '2026-12-24')) { L.welcomeSeen[m.user_id] = m.team; continue; }
      const t = L.teams[m.team], r = LG.welcomePackage(t);
      L.welcomePkg[m.user_id] = { team: m.team, season: L.season, at: new Date().toISOString(), before: r.before, after: r.after };
      L.welcomeSeen[m.user_id] = m.team;
      L.news.push({ s: L.season, txt: `🎁 Welcome package: new AD ${m.name} takes over ${t.name} with a $10M signing bonus${r.before < 70 && r.after >= 70 ? ` and the program lifted to a C overall (${r.before} → ${r.after}) with coaches to match` : ''}. Every new AD gets the same deal -- pick any team and build it up.` });
      note.push(`welcome package ${m.name} ${t.name} ${r.before}->${r.after} +$10M`);
    }
  }
  if (L.realignNewsPending) { const perfection = L.realignNewsPending === 2; L.realignNewsPending = null;   // realignment announcement (owner, Dec 23-24, 2026)
    L.news.push({ s: L.season, txt: perfection
      ? '🗺️ Perfection 2.0 realignment is live: ten nostalgic conferences, no divisions -- Dixie, Midwest, Old Atlantic, Heartland, Great Lakes, Liberty, Gulf South, Rocky Mountain, Atlantic South and Pacific Coast. Oklahoma, Texas, Texas A&M, Oklahoma State, Tulsa, Arkansas, Nebraska and Missouri headline the 18-team Heartland. Nine conference games a year, byes spread out, and the major rivalries play last, in the final week, every season.'
      : '🗺️ Conference realignment is live: ten nostalgic conferences, no divisions, nine conference games a year, and the major rivalries play last, in the final week, every season.' }); }
  // decisions
  const { data: acts } = doActs ? await db.from('actions').select('*').eq('status', 'pending').order('id') : { data: [] };
  for (const a of (acts || []).filter(a => a.kind === 'job')) {
    const m = (mgrs || []).find(x => x.user_id === a.user_id), to = a.payload && a.payload.to, off = m && (m.offers || []).find(o => o.team === to);
    let r = 'not an offer you have';
    if (off && !L.teams[to].human && (L.phase !== 'regular' || L.round < 2)) {   // Dec 29: offers land with Season 3 setup on Day 4, so the decision window is the first two game days
      const from = m.team; if (from != null) { byTeam.delete(from); L.teams[from].human = 0; await db.from('teams').update({ manager: null }).eq('id', from); }
      m.team = to; m.offers = null; byTeam.set(to, m); L.teams[to].human = 1; await db.from('managers').update({ team: to, offers: null }).eq('user_id', m.user_id);
      L.news.push({ s: L.season, txt: `🤝 ${m.name} takes the athletic director job at ${L.teams[to].name}` }); r = 'hired'; }
    await db.from('actions').update({ status: 'done', result: r }).eq('id', a.id);
  }
  for (const a of (acts || []).filter(a => a.payload && a.payload.jobDecline != null)) {
    const m = (mgrs || []).find(x => x.user_id === a.user_id); let r = 'no offers';
    if (m && m.offers) { m.offers = a.payload.jobDecline === 'all' ? null : m.offers.filter(o => o.team !== a.payload.jobDecline); if (m.offers && !m.offers.length) m.offers = null;
      await db.from('managers').update({ offers: m.offers }).eq('user_id', m.user_id); r = 'declined'; }
    await db.from('actions').update({ status: 'done', result: r }).eq('id', a.id);
  }
  // commissioner move (owner, Dec 16, 2026): Bobby can reassign an AD to another school
  for (const a of (acts || []).filter(a => a.kind === 'commishMove' || (a.payload && a.payload.commishMove))) { a.payload = a.payload.commishMove || a.payload;
    const me = (mgrs || []).find(x => x.user_id === a.user_id), target = (mgrs || []).find(x => x.name === (a.payload && a.payload.name));
    const to = a.payload && a.payload.to; let r = 'not allowed';
    if (me && me.name === 'Bobby W' && target && L.teams[to] && !L.teams[to].human) {
      const from = target.team;
      if (from != null) { byTeam.delete(from); L.teams[from].human = 0; await db.from('teams').update({ manager: null }).eq('id', from); }
      target.team = to; target.offers = null; byTeam.set(to, target); L.teams[to].human = 1;
      await db.from('managers').update({ team: to, offers: null }).eq('user_id', target.user_id);
      await db.from('teams').update({ manager: target.user_id }).eq('id', to);
      L.news.push({ s: L.season, txt: `📋 Commissioner move: ${target.name} is now athletic director at ${L.teams[to].name}` }); r = 'moved';
    }
    await db.from('actions').update({ status: 'done', result: r }).eq('id', a.id);
  }
  for (const a of (acts || []).filter(a => a.payload && a.payload.commishRemove)) {
    const me = (mgrs || []).find(x => x.user_id === a.user_id), target = (mgrs || []).find(x => x.name === a.payload.commishRemove);
    let r = 'not allowed';
    if (me && me.name === 'Bobby W' && target && target.name !== 'Bobby W') {
      if (target.team != null) { byTeam.delete(target.team); L.teams[target.team].human = 0; await db.from('teams').update({ manager: null }).eq('id', target.team); }
      await db.from('managers').delete().eq('user_id', target.user_id);
      const i = mgrs.indexOf(target); if (i >= 0) mgrs.splice(i, 1);
      r = 'removed';
    }
    await db.from('actions').update({ status: 'done', result: r }).eq('id', a.id);
  }
  // last-login timestamps (owner, Dec 23, 2026): site heartbeat sends the actual login/load time
  // (payload.seen, throttled client-side to one per 15 min); any pending action, league-chat line or DM
  // also proves the AD was on. Processed BEFORE the inactivity policy so a returning AD is never
  // auto-delegated/removed on stale data. Stored in L.lastSeen (saved in state, published in stats),
  // which is what the 48h no-team / 48h auto-delegate / season-end inactivity rules below read.
  L.lastSeen = L.lastSeen || {};
  const touchSeen = (uid, t) => { if (!uid) return; const ms = typeof t === 'number' ? t : Date.parse(t || ''); if (!ms || ms < Date.now() - 60 * 86400e3) return;
    const iso = new Date(Math.min(ms, Date.now())).toISOString(); if (!L.lastSeen[uid] || iso > L.lastSeen[uid]) L.lastSeen[uid] = iso; };
  for (const a of acts || []) touchSeen(a.user_id, a.payload && a.payload.seen ? a.payload.seen : a.created_at);
  try { if (!doActs) throw 0; const { data: chatRows } = await db.from('chat').select('user_id,at').order('id', { ascending: false }).limit(500);
    for (const c of chatRows || []) touchSeen(c.user_id, c.at);
    const { data: dmRows } = await db.from('dms').select('sender,at').order('id', { ascending: false }).limit(500);
    for (const d of dmRows || []) touchSeen(d.sender, d.at); } catch (e) { /* activity merge is best-effort; heartbeat still counts */ }
  for (const a of (acts || []).filter(a => a.payload && a.payload.seen)) await db.from('actions').update({ status: 'done', result: 'seen' }).eq('id', a.id);
  for (const uid of L._purgedJan2 || []) for (const k of ['lastSeen','firstSeen','welcomePkg','welcomeSeen','teamSince','repLift','heisVotes']) if (L[k]) delete L[k][uid];   // Jan 2 purge: heartbeat merge above must not resurrect entries
  // One-time commissioner cleanup (Bobby, Dec 24, 2026, 7:48 AM Central:
  // "None of them have logged in delete them all"). Runs inside the Thu 8 AM
  // run, AFTER the activity merge above, so anyone with a heartbeat, pending
  // action, league-chat line or DM on record is kept. Only the named ADs are
  // eligible -- a brand-new signup is never swept up -- Bobby is never
  // touched, and former teams return to computer ADs before games play.
  if (doActs && !L.purgeInactiveDec24) {
    L.purgeInactiveDec24 = 1;
    const purgeNames = new Set(['KJ Brown', 'rea', 'gabe', 'MathiasT', 'GRAPE-_-', 'Brett']);
    for (const m of [...(mgrs || [])]) {
      if (!purgeNames.has(m.name) || L.lastSeen[m.user_id]) continue;
      if (m.team != null && L.teams[m.team]) { byTeam.delete(m.team); L.teams[m.team].human = 0;
        delete L.teams[m.team].delegate; delete L.teams[m.team].autoDelegate;
        await db.from('teams').update({ manager: null }).eq('id', m.team); }
      await db.from('managers').delete().eq('user_id', m.user_id);
      const i = mgrs.indexOf(m); if (i >= 0) mgrs.splice(i, 1);
      note.push('removed inactive AD ' + m.name);
    }
  }
  // policy (Bobby, Dec 18 + Dec 29): no team picked in 48h = account removed;
  // team AD not logged in for 48h = unemployed (replaces auto-delegate and
  // season-end replacement). His team returns to a computer AD, the account
  // stays job-hunting and can pick another open team; the welcome package is
  // once ever (L.welcomePkg) so it never re-pays on return. firstSeen resets
  // so he gets a fresh 48h to pick a team before no-team removal applies.
  L.firstSeen = L.firstSeen || {};
  for (const m of doActs ? [...(mgrs || [])] : []) {
    if (m.name === 'Bobby W') continue;
    if (!L.firstSeen[m.user_id]) L.firstSeen[m.user_id] = new Date().toISOString();
    const seen = L.lastSeen && L.lastSeen[m.user_id] ? Date.parse(L.lastSeen[m.user_id]) : Date.parse(L.firstSeen[m.user_id]);
    if (m.team == null && Date.now() - Date.parse(L.firstSeen[m.user_id]) > 48 * 3600e3) {
      await db.from('managers').delete().eq('user_id', m.user_id);
      const i = mgrs.indexOf(m); if (i >= 0) mgrs.splice(i, 1);
    } else if (m.team != null && L.teams[m.team] && Date.now() - seen > 48 * 3600e3) {
      const t = L.teams[m.team];
      byTeam.delete(m.team); t.human = 0; delete t.delegate; delete t.autoDelegate;
      await db.from('teams').update({ manager: null }).eq('id', m.team);
      await db.from('managers').update({ team: null, offers: null }).eq('user_id', m.user_id);
      L.news.push({ s: L.season, txt: `${m.name} is unemployed after 48 hours without logging in — ${t.name} returns to a computer AD` });
      note.push('unemployed inactive AD ' + m.name + ' (' + t.name + ')');
      m.team = null; m.offers = null; L.firstSeen[m.user_id] = new Date().toISOString();
    }
  }
  for (const m of [...(mgrs || [])]) { const tm = m.team != null && L.teams[m.team]; if (tm && tm.autoDelegate && L.lastSeen[m.user_id] && Date.now() - Date.parse(L.lastSeen[m.user_id]) <= 48 * 3600e3) { delete tm.delegate; delete tm.autoDelegate; } }   // returning AD takes his program back
  // bug reports (beta): any AD can report; Bobby reads them in his commissioner inbox
  L.bugs = L.bugs || [];
  for (const a of (acts || []).filter(a => a.payload && a.payload.bug)) {
    const me = (mgrs || []).find(x => x.user_id === a.user_id), txt = String((a.payload.bug && a.payload.bug.text) || '').slice(0, 1000).trim();
    if (me && txt) L.bugs.push({ id: Math.max(0, ...L.bugs.map(b => b.id || 0)) + 1, by: me.name, team: me.team, text: txt, page: String((a.payload.bug && a.payload.bug.page) || '').slice(0, 60), at: new Date().toISOString(), season: L.season, round: L.round, status: 'open' });
    await db.from('actions').update({ status: 'done', result: txt ? 'reported' : 'empty' }).eq('id', a.id);
  }
  for (const a of (acts || []).filter(a => a.payload && a.payload.bugDone)) {
    const me = (mgrs || []).find(x => x.user_id === a.user_id), b = L.bugs.find(x => x.id === a.payload.bugDone);
    if (me && me.name === 'Bobby W' && b) b.status = 'done';
    await db.from('actions').update({ status: 'done', result: b ? 'closed' : 'no such bug' }).eq('id', a.id);
  }
  L.heisVotes = L.heisVotes || {};
  for (const a of (acts || []).filter(a => a.payload && a.payload.heisVote)) {
    const me = (mgrs || []).find(x => x.user_id === a.user_id);
    if (me && Array.isArray(a.payload.heisVote)) L.heisVotes[a.user_id] = a.payload.heisVote.slice(0, 3).map(String);
    await db.from('actions').update({ status: 'done', result: 'voted' }).eq('id', a.id);
  }
  const res = LG.apply(L, (acts || []).filter(a => a.kind !== 'job' && a.kind !== 'commishMove' && !(a.payload && a.payload.commishMove) && !(a.payload && a.payload.seen) && !(a.payload && a.payload.bug) && !(a.payload && a.payload.bugDone) && !(a.payload && a.payload.heisVote) && !(a.payload && a.payload.commishRemove) && !(a.payload && a.payload.jobDecline != null)).map(a => ({ id: a.id, team: a.team, kind: a.kind, ...a.payload, user: a.user_id })).filter(a => byTeam.get(a.team) && byTeam.get(a.team).user_id === a.user));
  for (const [id, r] of res) await db.from('actions').update({ status: 'done', result: r }).eq('id', id);
  const publishNews = async () => {   // owner Dec 23: league news keeps only the last five
    const fresh = L.news.slice(n0).slice(-5);
    if (fresh.length) { const { error: ne } = await db.from('news').insert(fresh.map(n => ({ season: n.s, txt: n.txt }))); if (ne) throw ne; }
    const { data: keep, error: ke } = await db.from('news').select('id').order('id', { ascending: false }).limit(5); if (ke) throw ke;
    if (keep && keep.length) { const { error: de } = await db.from('news').delete().lt('id', keep[keep.length - 1].id); if (de) throw de; } };
  if (publish && phase === 'apply') {   // first edge call: actions/purge/policy only, then save; GitHub plays the day next
    if ((error = (await db.rpc('runner_state_put', { body: JSON.stringify(LG.save(L)) })).error)) throw error;
    await publishNews();
    return { ok: true, phase: L.phase, season: L.season, round: L.round, games: 0, actions: res.length, ms: Date.now() - t0, note, publishPhase: 'apply' };
  }
  if (migrateOnly) {   // GitHub-side heal (Dec 24 #67): full load runs migrations
    // (perfection schedule etc.) that edge publish defers, then save -- no game played.
    if ((error = (await db.rpc('runner_state_put', { body: JSON.stringify(LG.save(L)) })).error)) throw error;
    return { ok: true, migrateOnly: true, season: L.season, round: L.round, perfection: !!L.perfectionDec24, ms: Date.now() - t0, note }; }
  const phaseBefore = L.phase, seasonBefore = L.season;
  // four regular-season game days every week (Mon-Sun, Central): Saturday's run plays as many as it takes to make four
  const games = [];
  if (!init && !publish) {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7)); const wk = mon.toISOString().slice(0, 10);
    // one game day per call (more runs out of memory); on auto nights several cron calls run until tonight's target is met
    // game slots run on a clock shifted back 8 hours: 8:00 AM-7:59 PM = that day's 'am' slot, 8:00 PM-7:59 AM = that day's 'pm' slot,
    // so a run that GitHub delivers late still lands in the right slot and nothing plays before 8:00 (owner, Dec 18, 2026)
    const sh = new Date(now.getTime() - 8 * 3600e3);
    const day = sh.getFullYear() + '-' + String(sh.getMonth() + 1).padStart(2, '0') + '-' + String(sh.getDate()).padStart(2, '0'); let play = true;
    if (L.phase === 'regular' && L.wkKey !== wk) { L.wkKey = wk; L.wkN = 0; }
    // Two game days a day in the regular season (8 AM and 8 PM Central). Postseason
    // runs once a day in the evening and now takes four days total, setup included
    // (Bobby, Dec 29; was five postseason nights + a sixth setup day).
    const slot = sh.getHours() < 12 ? 'am' : 'pm';
    if (!L.night || L.night.d !== day) L.night = { d: day, am: 0, pm: 0 };
    if (auto) {
      if (L.night.done >= 1 && L.night.pm == null) L.night.pm = 1;   // old one-a-night record
      if (L.night[slot]) play = false;
      if (slot === 'am' && L.phase !== 'regular') play = false;
    }
    if (play) { const reg = L.phase === 'regular'; games.push(...LG.step(L)); if (reg) L.wkN = (L.wkN || 0) + 1; L.night[slot] = 1;   // a manual commissioner run counts as that slot too, so the auto run can't play a second day the same night (Dec 22 double run)
    }
    else return { ok: true, skipped: 'done for this slot', slot, night: L.night };
    if (auto) note.push(`game slot ${slot} done`);
  }
  const doMain = !publish || !phase || phase === 'main', doTeams = !publish || !phase || phase.startsWith('teams'), doRecruits = !publish || !phase || phase === 'recruits', doCoaches = !publish || !phase || phase === 'coaches';
  if (doMain && (init || (publish && L.round === 0))) { LG.rankAll(L); L.polls = null; }
  else if (doMain && publish && L.phase === 'regular') LG.rankAll(L);
  if (publish && repoll && L.polls) { PO.update(L); note.push('polls re-voted'); }   // Dec 24: old code rebuilt prev from r.prev (null after save bug -> NR for all); polls.update now keeps last round's lists
  if (doMain && !L.polls) PO.update(L);
  // human ADs after the season: reputation and the hot seat
  if (phaseBefore === 'post' && (L.phase === 'off' || L.phase === 'regular')) for (const m of mgrs || []) {   // Dec 29: Day 4 goes post->regular (setup inside), offers/replacement still fire here
    const t = m.team != null && L.teams[m.team]; if (!t || !t.history || !t.history.length) continue;
    const ad = { rep: m.rep, heat: m.heat, seasons: (m.history || []).length, history: m.history || [], school: t };
    const seenAt = (L.lastSeen && L.lastSeen[m.user_id]) || (L.firstSeen || {})[m.user_id]; const inactive = m.name !== 'Bobby W' && !!seenAt && Date.now() - Date.parse(seenAt) > 48 * 3600e3;   // Dec 29: 48h unemployed rule (policy above normally catches this first); no timestamp on file is not proof of inactivity
    // Tenure guard (Dec 30): a season only counts toward reputation/history
    // if the AD held the team from before its midpoint (round 7). Taking
    // over in the postseason or late regular season earns no credit and no
    // firing for that year; inactivity removal still applies.
    const completedSeason = L.phase === 'regular' ? L.season - 1 : L.season;
    const ts = (L.teamSince || {})[m.user_id];
    const credit = !ts ? (m.history || []).some(h => h.school === t.name)
      : ts.team === m.team && (ts.season < completedSeason || (ts.season === completedSeason && ts.phase === 'regular' && (ts.round || 0) <= 7));
    const fired = inactive || AD.adSeason(ad, { credit });
    if (!credit) note.push(`no season credit (late takeover) ${m.name} ${t.name}`);
    await db.from('managers').update({ rep: Math.round(ad.rep), heat: Math.round(ad.heat), history: ad.history, team: fired ? null : m.team }).eq('user_id', m.user_id);
    if (fired) { await db.from('teams').update({ manager: null }).eq('id', t.i); t.human = 0; L.news.push({ s: L.season, txt: `${m.name} is ${inactive ? 'replaced as athletic director at' : 'fired as athletic director at'} ${t.name}${inactive ? ' after going inactive' : ''}` }); }
    const of = credit || fired ? AD.offers(ad, L.teams, fired ? null : t) : [];   // late takeover earns no offers off a season he did not run await db.from('managers').update({ offers: of.length ? of : null }).eq('user_id', m.user_id);
  }
  if ((phaseBefore === 'off' && L.phase === 'regular') || (phaseBefore === 'regular' && L.phase === 'regular' && L.round >= 2)) await db.from('managers').update({ offers: null }).not('offers', 'is', null);   // offers expire after the first two game days of the new season
  // publish (phases: main = stats/league/teams/games/news, recruits, coaches)
  // Dec 29 finale (GD14): standings/bracket advanced to postseason but no
  // game rows/box scores published. Main died around the games insert (the
  // finale is the biggest round, ~130 rows with every-play boxes, on top of
  // the ~7MB state load) while teams phases still ran, and the Dec 26
  // rebuild heal was gated to phase==='regular' -- the finale flips to
  // 'post', so it never fired. Fixes: (1) insert at most 48 game rows per
  // main invocation and keep the remainder in pendingGames, returning light
  // (no stats/league) so the invocation fits the edge CPU budget --
  // action.js publishAll loops until pendingGames drains, same run, not
  // overnight; (2) rebuild heal runs in any phase for the latest played
  // round until gamesHealOk marks it verified complete; (3) no more
  // selecting every row's full box just to check for legacy points-only
  // rows (that select alone could kill main; heal rows are full boxes now).
  let gamesLeft = 0;
  const hadPending = !!(L.pendingGames && L.pendingGames.length);   // Dec 30 #108: action.js stores exact boxes in 16-game chunks; pendingMore = rows still held by that worker
  if (doMain && publish && hadPending) {   // games first + dedupe per matchup: Dec 26 round 9 -- one existing row must never skip the rest of the round
    const pg = L.pendingGames, { data: have, error: he } = await db.from('games').select('home,away').eq('season', pg[0].season).eq('round', pg[0].round);
    if (he) throw new Error('games dedupe select: ' + he.message);
    const seen = new Set((have || []).map(g => g.home + '|' + g.away)), missing = pg.filter(g => !seen.has(g.home + '|' + g.away));
    const batch = missing.slice(0, 24);   // Dec 30 cleanup: 48 rebuilt boxes + 7MB state load timed out main (#109); publishAll loops mains until drained
    if (batch.length) { await chunked(db, 'games', batch, 4); note.push(batch.length + ' games from the game-day worker'); }
    else if (!missing.length) note.push('games already published, skipped duplicate insert');
    const done = new Set([...seen, ...batch.map(g => g.home + '|' + g.away)]);
    L.pendingGames = pg.filter(g => !done.has(g.home + '|' + g.away));
    gamesLeft = L.pendingGames.length;
    if (!gamesLeft) delete L.pendingGames; }
  if (doMain && publish && !hadPending) delete L.pendingMore;   // worker died mid-chunks: exact remainder is gone, rebuild heal below owns missing rows now
  if (doMain && publish && !gamesLeft && !L.pendingMore && L.round > 0 && L.schedule[L.round - 1] && (L.gamesHealOk || 0) < L.season * 100 + L.round) {   // pendingMore: exact rows are still coming in chunks, do not rebuild substitutes over them
    // Rebuild any missing latest-round rows from team game records in state
    // (scores/attendance exact; box rebuilt seeded, player sums foot) --
    // never replay a day. Runs in postseason too: the finale round is the
    // one that flips the phase, and it is exactly the round that went
    // missing Dec 29.
    const rd = L.round, pairs = L.schedule[rd - 1], { data: have, error: he } = await db.from('games').select('id,home,away,hs,aws').eq('season', L.season).eq('round', rd);
    if (he) throw new Error('games heal select: ' + he.message);
    const seen = new Set((have || []).map(g => g.home + '|' + g.away)), missing = [];
    for (const [h, a] of pairs) { if (seen.has(h.i + '|' + a.i)) continue;
      const hg = [...h.games].reverse().find(g => g.opp === a), ag = [...a.games].reverse().find(g => g.opp === h);
      if (!hg || !ag || hg.us !== ag.them || hg.them !== ag.us) continue;
      missing.push({ season: L.season, round: rd, home: h.i, away: a.i, hs: hg.us, aws: hg.them, att: hg.att || ag.att || 0,
        conf: h.division === a.division && h.conference === a.conference && h.conference !== 'Independent', ot: 0,
        box: rebuiltBox(h, a, hg.us, hg.them), post: null, div: null }); }
    const batch = missing.slice(0, 24);   // Dec 30 cleanup: 48 rebuilt boxes + 7MB state load timed out main (#109); publishAll loops mains until drained
    if (batch.length) { await chunked(db, 'games', batch, 4); note.push('healed ' + batch.length + ' missing round ' + rd + ' games from state'); }
    gamesLeft = missing.length - batch.length;
    if (!gamesLeft) { L.gamesHealOk = L.season * 100 + rd; if (L.season === 2 && rd === 9) L.healDec26Games = 1; } }
  // Dec 29 night: postseason Day 1 played and stored but its game rows were
  // never inserted (pendingGames empty). Rebuild missing postseason rows for
  // the latest played night from the bracket + team game records in state
  // (exact scores/attendance, seeded box) -- never replays a game.
  if (doMain && publish && !gamesLeft && !L.pendingMore && L.phase === 'post' && L.pday >= 1 && L.pday <= 4 && L.bracket && (L.gamesHealOk || 0) < L.season * 100 + L.schedule.length + L.pday) {
    const d = L.pday, rd = L.schedule.length + d, B = L.bracket, T = L.teams, pairs = [];
    for (const div of ['FBS', 'FCS']) { const b = B[div]; if (!b || !b.seeds) continue; const S = b.seeds.map(i => T[i]);
      if (d === 1) for (let s2 = 9; s2 <= 16; s2++) pairs.push([S[s2 - 1], S[32 - s2], 'First round', div]);
      if (d === 2 && b.r1) { const r1 = b.r1.map(i => T[i]); for (let s2 = 1; s2 <= 8; s2++) pairs.push([S[s2 - 1], r1[8 - s2], 'Round of 16', div]); }
      // Dec 30: Day 3 QF/SF doubleheader played in state (Oklahoma 13-2)
      // but rows never published; heal covered nights 1-2 only.
      if (d === 3 && b.r16 && b.qf) { const r = b.r16.map(i => T[i]), q = b.qf.map(i => T[i]);
        for (let i2 = 0; i2 < 4; i2++) pairs.push([r[i2], r[7 - i2], 'Quarterfinal', div]);
        pairs.push([q[0], q[3], 'Semifinal', div], [q[1], q[2], 'Semifinal', div]); }
      if (d === 4 && b.sf) pairs.push([T[b.sf[0]], T[b.sf[1]], div === 'FCS' ? 'FCS CHAMPIONSHIP' : 'NATIONAL CHAMPIONSHIP', div]); }
    const { data: have, error: he } = await db.from('games').select('home,away').eq('season', L.season).eq('round', rd);
    if (he) throw new Error('post heal select: ' + he.message);
    const seen = new Set((have || []).map(g => g.home + '|' + g.away)), missing = [];
    for (const [h, a, post, div] of pairs) { if (!h || !a || seen.has(h.i + '|' + a.i)) continue;
      const hg = [...h.games].reverse().find(g => g.opp === a), ag = [...a.games].reverse().find(g => g.opp === h);
      if (!hg || !ag || hg.us !== ag.them || hg.them !== ag.us) continue;
      missing.push({ season: L.season, round: rd, home: h.i, away: a.i, hs: hg.us, aws: hg.them, att: hg.att || ag.att || 0, conf: false, ot: 0,
        box: rebuiltBox(h, a, hg.us, hg.them), post, div }); }
    if (missing.length) { await chunked(db, 'games', missing, 4); note.push('healed ' + missing.length + ' postseason night ' + d + ' games from state'); }
    L.gamesHealOk = L.season * 100 + rd; }
  if (doMain && publish && !gamesLeft && hadPending && L.pendingMore && Date.now() - (L.pendingAt || 0) > 10 * 60e3) {
    delete L.pendingMore; delete L.pendingGames;   // worker died mid-chunks: rebuild heal below owns missing rows
  } else if (doMain && publish && (gamesLeft || (hadPending && L.pendingMore))) {   // light return between worker-held chunks
    L.publishPending = 1;
    // Skip the full-state save when this chunk is fully in and the worker
    // holds the rest: its next chunk store overwrites pendingGames anyway.
    // That save was ~9 of the ~22 state writes per game day (Dec 30 audit).
    if (gamesLeft && (error = (await db.rpc('runner_state_put', { body: JSON.stringify(LG.save(L)) })).error)) throw error;
    note.push((gamesLeft + (L.pendingMore || 0)) + ' game rows still to publish, looping');
    return { ok: true, phase: L.phase, season: L.season, round: L.round, games: 0, gamesLeft: gamesLeft + (L.pendingMore || 0), actions: res.length, ms: Date.now() - t0, note, publishPhase: phase }; }
  if (publish) L.publishPending = phase === 'coaches' ? null : 1;   // cleared only by last phase; a dead phase leaves it set so next run heals publish-only
  const ST = doMain ? stats(L) : null; if (ST && ST.pre && !L.teams.some(t => t.games.length)) L.preAwards = { season: L.season, data: ST.pre };
  // Dec 24 #68: the ~7MB state_put in EVERY phase timed out (runner_store 500)
  // and left ticker/standings stale. Teams/recruits phases mutate nothing in
  // state -- skip their state_put entirely (5 fewer huge writes per publish).
  // Main (pendingGames/polls) still saves. Coaches no longer rewrites the
  // whole state just to clear publishPending -- that write timed out in
  // #109; action.js publishAll clears the flag after a clean drain.
  if (!publish || doMain) { const S = LG.save(L);
    if ((error = (await db.rpc('runner_state_put', { body: JSON.stringify(S) })).error)) throw error; }
  if (doMain) {   // league basics (round/polls/gday = ticker) first, huge stats blob second: a stats timeout must not stale the ticker
    const { error: le } = await db.from('league').upsert({ id: 1, season: L.season, phase: L.phase, round: L.round, day: L.day, last_run: new Date().toISOString(), champ: L.champ ?? null, fcs_champ: L.fcsChamp ?? null, classes: L.classes || null, post: L.post || null, polls: L.polls || null, awards: L.awards || null, gday: gday(L) }); if (le) throw le;
    const { error: se } = await db.from('league').upsert({ id: 1, stats: ST }); if (se) throw se; }
  if (doTeams) { L._schedRows = new Map(L.teams.map(t => [t, (L.schedule || []).map((r, i) => [i + 1, null, 0])]));
    (L.schedule || []).forEach((r, i) => { for (const [h, a] of r) { L._schedRows.get(h)[i] = [i + 1, a.i, 1]; L._schedRows.get(a)[i] = [i + 1, h.i, 0]; } });
    const q = Math.ceil(L.teams.length / 4), slice = phase === 'teams' ? L.teams.slice(0, q) : phase === 'teams2' ? L.teams.slice(q, 2*q) : phase === 'teams3' ? L.teams.slice(2*q, 3*q) : phase === 'teams4' ? L.teams.slice(3*q) : L.teams;
    await chunked(db, 'teams', slice.map(t => ({ ...teamRow(t, L), manager: byTeam.get(t.i) ? byTeam.get(t.i).user_id : null })), 4); delete L._schedRows; }
  if (doMain && !publish) delete L.pendingGames;
  if (games.length) await chunked(db, 'games', games.map(g => ({ season: g.season, round: g.round, home: g.home, away: g.away, hs: g.hs, aws: g.as, att: g.att, conf: g.conf, ot: g.ot, box: g.box, post: g.post || null, div: g.div || null })), 16);
  if (doRecruits && init) await db.from('recruits').delete().gte('season', 0);
  else if (doRecruits && L.season !== seasonBefore) await db.from('recruits').delete().lt('season', L.season - 1);
  if (doRecruits) await chunked(db, 'recruits', L.cls.map(r => {
    const top = [...r.interest].sort((a, b) => b[1] - a[1]).slice(0, 5); const sum = top.reduce((a, x) => a + x[1], 0) || 1;
    const [ht, wt, town] = bio(r.name, r.pos, r.state);
    return { ht, wt, town: town.split(', ')[0] + ', ' + r.state, season: L.season, id: r.id, name: r.name, pos: r.ath ? 'ATH' : r.pos === 'OL' ? (r.spot || RS.OL_SPOTS[Math.floor(require('../recruit').gemHash(r, 'olspot') * 5) % 5]) : r.pos, stars: r.stars, ovr: r.ovr, state: r.state, committed: r.committed ? r.committed.i : null, top: top.map(([t, v]) => [t.i, Math.round(100 * v / sum)]) };
  }), 100);   // Dec 30 cleanup: smaller upserts, split-on-timeout in chunked()
  if (doCoaches) { await db.from('coaches').delete().gte('id', 0);
    await chunked(db, 'coaches', L.pool.map(c => ({ id: c.id, taken: !!c.taken, data: { name: c.name, role: c.role, ovr: c.ovr, age: c.age, recruit: c.recruit, develop: c.develop, calls: c.calls, off: c.off, def: c.def, ask: c.ask, pers: c.pers, firedFrom: c.firedFrom || null, firedSeason: c.firedSeason || null, cw: c.cw || 0, cl: c.cl || 0, ti: c.titles || 0, cc: c.ccTitles || 0 } })), 100);   // career record rides along so hiring tables are not blind
  }
  if (doMain) await publishNews();
  return { ok: true, phase: L.phase, season: L.season, round: L.round, games: games.length, actions: res.length, ms: Date.now() - t0, note, publishPhase: phase };
}
module.exports = { run };
