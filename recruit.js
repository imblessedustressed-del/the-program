// Recruiting (easy setup) and the transfer portal.
// Every school gets recruiting points each game day. Points go to recruits on its board; a recruit's interest in a
// school = points spent x how much he likes the school (program stars, home state, NIL, facilities, playing time).
// He commits once one school is well ahead; everyone left signs on signing day. The human AD only picks targets and
// uses three buttons: Offer (normal), Official Visit (one big boost per recruit), NIL Pitch (spends NIL money).
'use strict';
const RS = require('./roster');
let x = 99; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STAR_OVR = { 1: [47, 57], 2: [54, 63], 3: [60, 69], 4: [65, 74], 5: [70, 79] }; // Dec 22 audit: floor lifted, elite unchanged
const FIRST = ['Jaylen','Marcus','Tyler','Devin','Caleb','Jalen','Isaiah','Trey','Cole','Mason','Elijah','Darius','Logan','Xavier','Bryce','Malik','Zion','Hunter','Jordan','Kendrick','Drew','Jace','Dante','Andre','Micah','Josiah','Kobe','Landon','Amari','Ashton','Braxton','Cade','Chase','DeAndre','Easton','Jabari','Jaxon','Kyler','Lamar','Mateo','Quincy','Tavion','Tristan','Tyree','Zeke'];
const LAST = ['Williams','Johnson','Carter','Mitchell','Brooks','Hayes','Reed','Coleman','Bryant','Harris','Sanders','Foster','Walker','Price','Jenkins','Barnes','Simmons','Bell','Wallace','Parker','Turner','Ellis','Graham','McCoy','Dawson','Shaw','Tatum','Odom','Banks','Battle','Bolden','Branch','Cobb','Daniels','Fields','Gaines','Glover','Hardy','Lyons','Newton','Ramsey','Stokes','Vaughn','Webb','Wiggins'];
const pick = a => a[Math.floor(R() * a.length)];
// Real classes (247 Composite): 32 five-stars in 2025, the best team signed 5 of them, and the
// best blue-chip haul was 25. Quotas, not percentages -- 2% of a 6,300-man pool was 130 five-stars.
const STAR_QUOTA = { 5: 32, 4: 380, 3: 2300 }; // blue-chips stay scarce (32/380); more solid 3-stars so mid/low classes can compete

// ---------- the class ----------
function makeClass(T) {
  const need = {}; for (const t of T) for (const pos in RS.POS) need[pos] = (need[pos] || 0) + Math.max(0, RS.POS[pos][0] - t.roster.filter(p => p.pos === pos && p.yr !== 'SR').length);
  // Dec 22 audit: class-pool floor. When rosters bloat, computed need shrinks and
  // classes oscillated 6-25. The pool never drops below ~22 recruits per school,
  // split by position share, so every class can fill 20-25 every year.
  const floorTotal = T.length * 17.6;   // pool = need x1.25, so ~22 recruits/school in the pool
  for (const pos in RS.POS) need[pos] = Math.max(need[pos] || 0, Math.round(floorTotal * RS.POS[pos][0] / 75));
  const states = T.map(t => t.state), list = [];
  for (const pos in need) for (let i = 0; i < Math.round(need[pos] * 1.25); i++)
    list.push({ id: list.length, name: pick(FIRST) + ' ' + pick(LAST), pos, stars: 1, ovr: 0, raw: R() + R() + R(), state: pick(states), interest: new Map(), visited: new Set(), committed: null });
  list.sort((a, b) => b.raw - a.raw);
  list.forEach((r, i) => {
    r.stars = i < STAR_QUOTA[5] ? 5 : i < STAR_QUOTA[5] + STAR_QUOTA[4] ? 4 : i < STAR_QUOTA[5] + STAR_QUOTA[4] + STAR_QUOTA[3] ? 3 : (i % 20 < 11 ? 2 : 1);
    const [lo, hi] = STAR_OVR[r.stars]; r.ovr = Math.round(lo + R() * (hi - lo)); delete r.raw;
  });
  list.sort((a, b) => b.stars - a.stars || b.ovr - a.ovr);
  list.forEach((r, i) => r.id = i);
  for (const r of list) if (r.pos === 'OL') r.spot = RS.spotFor(r, R);   // every line recruit has a spot (LT/LG/C/RG/RT)
  markBradford(list);   // Dec 24 audit: gems first, so markAthletes' !sb/!hg exclusion actually works
  markHiddenGems(list);
  markAthletes(list);
  return list;
}
// Sam Bradford easter egg (owner Dec 22, 2026): Sam was a 3-star nobody out of Oklahoma who
// became a Heisman winner running one of the greatest offenses ever. Every class hides exactly
// two such kids: 3-star QBs whose stars say "solid" and whose tape says something else. The
// pick is a deterministic hash of name/state/id (same hash the site uses), so scouting can
// find them -- a visit shows a staff note on the lowest-hash handful (decoys included), a
// full scout (NIL pitch / 6 weeks) separates the real gems. Nobody is told outright.
function gemHash(r, tag) { let h = 2166136261; const s = r.name + '|' + r.state + '|' + r.id + '|' + tag;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
  return (h >>> 0) / 4294967296; }
function sbHash(r) { return gemHash(r, 'bradford'); }
// Four more hidden gems (owner Dec 22, 2026: "a couple on defense, a couple more offense,
// even it out -- just a little bit of hidden gems out there"). Exactly one of each per class,
// all 2-3 stars rated 58-67 so the stars genuinely lie, all with ceilings below Bradford's 99
// and a gentler development arc (season.js): rare program-changers, not instant stars, and
// balanced two-and-two so neither side of the ball owns the secret. Same deterministic-hash
// scouting as Bradford -- a visit flags the lowest-hash handful at that spot (decoys included),
// a full scout separates the real one. CPU boards score by overall and do not know.
const HIDDEN_GEMS = [
  { code: 'rb', pos: 'RB', tag: 'walkon-heart' },       // the overlooked back who outworks everybody
  { code: 'wr', pos: 'WR', tag: 'smalltown-separator' },// the small-school receiver who is always open
  { code: 'de', pos: 'DE', tag: 'backfield-bandit' },   // the edge nobody blocked in high school either
  { code: 'cb', pos: 'CB', tag: 'nofly-nobody' },       // the corner quarterbacks learn to avoid
];
function markHiddenGems(cls) {
  const found = [];
  for (const g of HIDDEN_GEMS) {
    const have = cls.filter(r => r.hg === g.code);
    if (have.length) { found.push(...have); continue; }
    const cand = cls.filter(r => r.pos === g.pos && r.stars >= 2 && r.stars <= 3 && r.ovr >= 58 && r.ovr <= 67 && !r.sb && !r.hg)
      .sort((a, b) => gemHash(a, g.tag) - gemHash(b, g.tag)).slice(0, 1);
    for (const r of cand) { r.hg = g.code; found.push(r); }
  }
  return found;
}
// Athletes (owner, Dec 24): ~5% of skill recruits are ATHs -- a primary spot
// plus two projected fits. He signs where the team needs him most and can
// change positions cheaply for playing time. Deterministic by hash so the
// site can show the same fits without a new database column.
const ATH_POOL = ['QB', 'RB', 'WR', 'WR', 'CB', 'S', 'LB', 'TE'];
function athFits(r) {   // three projected spots off his hash -- the site derives the same list
  const out = []; let h = gemHash(r, 'ath');
  while (out.length < 3) { const p = ATH_POOL[Math.floor(h * ATH_POOL.length) % ATH_POOL.length];
    if (!out.includes(p)) out.push(p); h = (h * 7.13 + .37) % 1; }
  return out; }
function markAthletes(cls) {
  for (const r of cls) { if (r.ath || !ATH_POOL.includes(r.pos) || r.sb || r.hg) continue;
    if (gemHash(r, 'athmark') < .05) { r.ath = 1; r.fits = athFits(r); r.pos = r.fits[0]; } }
  return cls.filter(r => r.ath);
}
// CPU staffs move a buried ATH to a thin room (owner, Dec 24) -- and only ATHs,
// only when the thin room is below its minimum and he projects close to his ovr.
function cpuAthMoves(T, log) {
  let n = 0;
  for (const t of T) { if (t.human) continue;
    for (const pos in RS.POS) { const have = t.roster.filter(p => p.pos === pos && !p.portal).length;
      if (have >= Math.max(2, RS.POS[pos][1] + 1)) continue;
      const cand = t.roster.filter(p => p.ath && p.pos !== pos && !p.portal && t.roster.filter(q => q.pos === p.pos).length > RS.POS[p.pos][1] + 1)
        .sort((a, b) => RS.projOvr(b, pos) - RS.projOvr(a, pos))[0];
      if (cand && RS.projOvr(cand, pos) >= cand.ovr - 8) { const mv = RS.convert(cand, pos); n++;
        if (log) log.push(`${t.name} moves athlete ${cand.name} ${mv.from} -> ${pos} (${mv.ovr})`); } } }
  return n;
}
function markBradford(cls) {
  if (cls.some(r => r.sb)) return cls.filter(r => r.sb);
  const cand = cls.filter(r => r.pos === 'QB' && r.stars === 3 && r.ovr >= 61 && r.ovr <= 69)
    .sort((a, b) => sbHash(a) - sbHash(b)).slice(0, 2);
  for (const r of cand) r.sb = 1;
  return cand;
}
// how much a recruit likes a school (about 0.5 - 2.5)
// ---------- pipelines (owner, Dec 16, 2026): where your program has roots ----------
// Every school starts with a home-state pipeline. Signing kids from a state grows it
// slowly (capped each year), neglect decays it slowly. A strong pipeline makes recruits
// from that state like you more — like real life, it takes years to build.
function pipe(t) { if (!t.pipe) t.pipe = { [t.state]: 35 + t.stars * 8 }; return t.pipe; }
function likes(r, t) {
  const fit = 1 - Math.abs(r.stars - Math.min(5, t.stars)) * .12 + (r.stars <= t.stars ? .1 : 0);   // aims for his level
  const home = r.state === t.state ? .35 + (r.sb ? .25 : r.hg ? .15 : 0) : 0;   // hidden gems dream of the home-state school (Bradford most of all)
  const nil = .42 * Math.sqrt(Math.min(1, (t.nil || 0) / 21.5e6)) * (r.stars / 5 + .25);   // Dec 24 audit: NIL vs the uniform $21.5M cap, diminishing -- a rich collective helps, it does not buy the class
  const fac = (t.facilities - 50) / 200 - (t.facilities < 40 ? .15 : 0) - (t.cash < 0 ? .2 : 0);   // run-down buildings and money trouble cost you recruits
  const ahead = t.roster.filter(p => p.pos === r.pos && (r.pos !== 'OL' || !r.spot || (p.spot || RS.spotFor(p)) === r.spot) && p.yr !== 'SR' && p.ovr >= r.ovr - 6).length;   // recruit AI: notices a stacked depth chart at HIS spot -- a left tackle does not fear three guards
  const room = ahead === 0 ? .3 : ahead === 1 ? .05 : ahead === 2 ? -.25 : -.5;
  const ev = Math.min(.4, (t.shady || 0) / 3e6) + ((t.acad ?? 70) > 80 ? .08 : 0) - (t.banNow ? .15 : 0);   // shady money, academics, NCAA ban (events.js)
  const pl = Math.min(.3, (pipe(t)[r.state] || 0) / 100 * .3);
  // Dec 24 audit (geographic conferences): kids like staying in the footprint they
  // will play in -- a Texas kid sees Red River Saturdays close to home. Conference
  // footprint, not conference tier: every league gives its own region the same pull.
  const region = r.state !== t.state && t._confStates && typeof t._confStates.has === 'function' && t._confStates.has(r.state) ? .14 : 0;
  const g = (t.w || 0) + (t.l || 0), win = g ? ((t.w / g) - .5) * .3 : 0;   // winning now talks (was only buzz/TV)
  const hype = ((t.hype ?? 50) - 50) / 400;
  const tvx = Math.min(.22, (t.tvExp || 0) / 60);   // seen on TV lately: national games move kids
  const buzz = Math.min(.35, t.buzz || 0);   // postseason buzz (owner Dec 18): bowl/playoff/champ runs — recruits watch and notice
  const gl = Math.min(5, (t.grit && t.grit.lvl) || 0);   // Boise Blueprint: overlooked kids believe a grit program develops them; 5-stars still chase blue bloods
  const grit = gl * (r.stars <= 3 ? .04 : r.stars === 4 ? .02 : 0) + (r.state === t.state ? gl * .02 : 0);
  // Dec 22 audit: division term. FCS stars are prestige inside FCS, not FBS
  // recruiting power -- a 4/5-star kid almost never picks FCS over FBS offers,
  // while a 3-star may for playing time/home. (Was: FCS signed ~24% of 4-stars.)
  const div = t.division === 'FCS' ? (r.stars >= 5 ? -1.9 : r.stars === 4 ? (r.state === t.state ? -.75 : -1.1) : r.stars === 3 ? -.55 : .05) : 0;
  return clamp(fit + home + pl + region + win + hype + tvx + buzz + grit + nil + fac + room + t.stars * .12 + ev + div, .3, 3);
}
const points = t => (60 + t.stars * 15 + (t.staff.RC.recruit - 60) * 1.2) * (t.division === 'FCS' ? .72 : 1);   // per game day; FCS staffs recruit with FCS resources
const slots = t => { const n = {}; for (const pos in RS.POS) n[pos] = Math.max(0, RS.POS[pos][0] - t.roster.filter(p => p.pos === pos && p.yr !== 'SR').length); return n; };

// ---------- computer recruiting: aim at recruits he can win at the spots he needs ----------
// Elite-only direction (Dec 30 cleanup): flag, or a board with at most one
// non-elite (25 elite, 24+1 need-fill, Ramsey+Turner all count; a mixed
// 13/12 board does not). Non-elites may only commit/sign to such a team if
// the AD explicitly boarded them.
const eliteTeam = (t, cls) => { if (!t.human) return false; if (t.eliteOnly) return true;
  const acts = t.recruitActs || []; if (!acts.length) return false;
  const non = acts.filter(a => ((cls[a.id] || {}).stars || 0) < 4).length;
  return non <= 1 && acts.length - non >= 1; };
const eliteBlock = (t, r, cls) => r.stars < 4 && eliteTeam(t, cls) && !(t.recruitActs || []).some(a => a.id === r.id);
function aiBoard(t, cls, day) {
  const open = slots(t), board = [], lvl = t.division === 'FCS' ? Math.min(3, t.stars) : Math.min(5, t.stars), reach = day >= 6 ? 2 : 1;   // FCS boards aim at FCS-realistic talent   // later in the season he looks a level lower
  const mine = new Map(); for (const r of t.signed) mine.set(r.pos, (mine.get(r.pos) || 0) + 1);
  for (const pos in open) {
    let need = open[pos] - (mine.get(pos) || 0);
    // Dec 27 scholarship rule (owner, everyone): a full room can still hunt a
    // 4-5 star -- if he commits, the lowest signed 3-star-or-under loses the
    // scholarship to him (bumpVictim below). One elite slot per full position.
    const bumpHunt = need <= 0 && t.signed.some(p => p.stars <= 3 && !p.sb && !p.hg);
    if (bumpHunt) need = 1;
    if (need <= 0) continue;
    const score = r => { const me = r.interest.get(t) || 0; let rivals = 0; for (const [s, v] of r.interest) if (s !== t && v > me) rivals++; return likes(r, t) * r.ovr / (1 + rivals * .5); };
    const lo = lvl - reach, byPos = cls._byPos && cls._byPos.get(pos) || cls.filter(r => r.pos === pos);
    const c = []; for (const r of byPos) if (!r.committed && r.stars >= (bumpHunt ? 4 : lo) && r.stars <= lvl + 1) c.push([r, score(r)]);  // blue-chips get recruited by every big program, not just the top tier
    c.sort((a, b) => b[1] - a[1]); for (let k = 0; k < c.length; k++) c[k] = c[k][0];
    board.push(...c.slice(0, need * 3));
  }
  return board.sort((a, b) => b.stars - a.stars || R() - .5).slice(0, 45);
}
function spend(t, r, pts, how) {
  let v = pts * likes(r, t);
  if (how === 'visit' && !r.visited.has(t)) { v *= 2; r.visited.add(t); }
  if (how === 'nil') { const cost = 25e3 * r.stars * r.stars; if (t.nilLeft >= cost) { t.nilLeft -= cost; v *= 1.6; } }
  r.interest.set(t, (r.interest.get(t) || 0) + v);
}
// Conference-footprint states are a runtime Set, never saved state: JSON turns a
// Set into {}, and delegated staff refill calls likes() before recruitDay, so
// restore/rebuild whenever any team is missing a real Set (Dec 25 runner crash).
function confStates(T) {
  const byConf = new Map();   // always rebuild (266 teams, cheap): conferences can change in a load migration
  for (const t of T) { if (!byConf.has(t.conference)) byConf.set(t.conference, new Set()); byConf.get(t.conference).add(t.state); }
  for (const t of T) t._confStates = byConf.get(t.conference);
}
// one game day of recruiting. human = { team, actions: [{id, how}] } (how: offer | visit | nil)
function recruitDay(T, cls, day, human, log) {
  confStates(T);
  if (!cls._seeded) {  // before anyone spends a point, a recruit already holds offers: seed a
    cls._seeded = 1;   // realistic list of suitors at his level so his top five is never empty
    const byLvl = [[], [], [], [], [], []]; for (const t of T) byLvl[Math.min(5, t.stars)].push(t);
    for (const r of cls) { if (r.interest.size >= 5) continue;
      let pool = [...(byLvl[Math.min(5, r.stars)] || []), ...(byLvl[Math.max(1, Math.min(5, r.stars) - 1)] || []), ...(byLvl[Math.min(5, r.stars + 1)] || [])];
      if (r.stars >= 4) pool = pool.filter(t => t.division === 'FBS');   // blue-chip offer lists are FBS lists
      const cand = []; for (let k = 0; k < 24 && pool.length; k++) { const t = pool[Math.floor(R() * pool.length)]; if (!cand.includes(t)) cand.push(t); }
      cand.map(t => [t, likes(r, t) + R()]).sort((a, b) => b[1] - a[1]).slice(0, 8)
        .forEach(([t, v]) => r.interest.set(t, 6 + v * 9 * R()));
    }
  }
  cls._byPos = new Map(); for (const r of cls) if (!r.committed) { if (!cls._byPos.has(r.pos)) cls._byPos.set(r.pos, []); cls._byPos.get(r.pos).push(r); }
  for (const t of T) {
    if (day === 0) { t.board = null; t.nilLeft = t.nil * .5; t.signed = []; }   // half the collective is for recruits
    if (t.human) { // a human AD's own board: t.recruitActs = [{id, how}]
      const acts = (t.recruitActs || []).filter(a => cls[a.id] && !cls[a.id].committed);
      // Dec 24 audit: human/CPU parity. CPU boards run 45 deep with daily visit/NIL
      // boosts; a human 25-man Offer board averaged class #29 vs CPU Oklahoma #11.
      // Human points now concentrate: visit/NIL targets get double share, and the
      // staff works the board at full CPU-equivalent effort (1.9x concentrated on 25, vs CPU 45-deep boards).
      const wsum = acts.reduce((s2, a) => s2 + (a.how === 'offer' ? 1 : 1.4), 0) || 1;
      for (const a of acts) spend(t, cls[a.id], points(t) * 1.9 * (a.how === 'offer' ? 1 : 1.4) / wsum, a.how);
      for (const a of t.recruitActs || []) if (a.how === 'visit') a.how = 'offer'; // a visit happens once
      if (day >= 5 && (t.signed||[]).length < 15 && !acts.length) { // staff helps an inactive AD only (Dec 24 audit: active AD was double-dipping)
        if (!t.board || t.board.filter(r => !r.committed).length < 10) t.board = aiBoard(t, cls, day);
        const live2 = t.board.filter(r => !r.committed).slice(0, 20);
        for (const r of live2) if (!eliteBlock(t, r, cls)) spend(t, r, points(t) / Math.max(1,live2.length) * .8, 'offer');   // inactive-AD help respects elite-only
      }
      continue;
    }
    if (human && t === human.team) {
      if (human.plan) human.actions = human.plan(cls, day, t) || [];
      const acts = human.actions.filter(a => !cls[a.id].committed);
      const wsum = acts.reduce((s2, a) => s2 + (a.how === 'offer' ? 1 : 1.4), 0) || 1;
      for (const a of acts) spend(t, cls[a.id], points(t) * 1.9 * (a.how === 'offer' ? 1 : 1.4) / wsum, a.how);
      continue;
    }
    if (!t.board || day % 2 === 0 || t.board.filter(r => !r.committed).length < 10) t.board = aiBoard(t, cls, day);
    // give up on recruits where he is well behind, keep the ones he can win; spread over up to 20
    const lead = r => Math.max(0, ...[...r.interest].filter(([s]) => s !== t).map(([, v]) => v));
    const live = t.board.filter(r => !r.committed && !(day >= 3 && (r.interest.get(t) || 0) < lead(r) * .6)); if (!live.length) continue;
    const top = live.slice(0, 20);
    for (const r of top) spend(t, r, points(t) / top.length, !r.visited.has(t) && R() < .04 ? 'visit' : r.stars >= 4 && R() < .1 ? 'nil' : 'offer');   // Dec 24: was .15/.30 daily -- every CPU target got visited/NIL-pitched, humans cannot
    // the rest of the board still hears from him: real recruits have a full top five (or more)
    // of schools on them, not two or three
    for (const r of live.slice(20, 45)) spend(t, r, points(t) / 20 * .2, 'offer');
  }
  // Commitment pacing (owner Dec 23, 2026 audit): the whole recruiting cycle is
  // compressed into the 14 game days, so it must play like a real cycle -- a few
  // early pledges, a steady fall build, and the big wave late into signing day.
  // Before this, an early "summer wave" discount (.4) stacked with an empty-class
  // discount (.45) made day 1 the easiest commit day of the year: ~25% of the
  // pool and ~70% of five-stars committed after ONE game day, and a human AD's
  // 25-man board lost 20 targets overnight. Now the threshold starts high and
  // falls every game day; blue-chips (who have options) decide latest, lower
  // stars (who need to lock a spot) can go earlier, and the leader must be
  // clearly ahead early -- no day-1 coin flips.
  const wave = [.62, .62, .62, .64, .63, .61, .58, .52, .44, .34, .24, .16, .1, .07][Math.min(day, 13)];
  const starPace = r => r.stars >= 4 ? 1 + Math.max(0, 11 - day) / 11 * (r.stars - 3) * .7
    : r.stars === 3 ? .95 : r.stars === 2 ? .8 : .7;
  const margin = day <= 2 ? 1.25 : day <= 5 ? 1.22 : day <= 8 ? 1.18 : 1.12;
  for (const r of cls) {
    if (r.committed) continue;
    const top = [...r.interest].sort((a, b) => b[1] - a[1]); if (!top.length) continue;
    const [t, v] = top[0], second = top[1] ? top[1][1] : 0;
    if (!(v > (70 + r.stars * 28) * wave * starPace(r) * (t.division === 'FCS' ? (r.stars >= 4 ? 1.7 : .7) : 1) && v > second * margin)) continue;
    if (eliteBlock(t, r, cls)) continue;   // unboarded non-elite never commits to an elite-only AD
    if (t.signed.filter(p => p.pos === r.pos).length < slots(t)[r.pos] && classRoom(t, r)) commit(r, t, log);
    else if (blueRoom(t, r)) bumpCommit(r, t, log);   // full room/class: elite takes the lowest signed kid's scholarship
  }
}
// No program stockpiles five-stars past real life: 5 was the best 2025 haul, 7 is the modern
// record, and 25 blue-chips was the best class. Caps also stop the current inflated class.
const blueRoom = (t, r) => (r.stars < 5 || t.signed.filter(p => p.stars >= 5).length < 5) && (r.stars < 4 || t.signed.filter(p => p.stars >= 4).length < 26);
const classRoom = (t, r) => t.signed.length < 25 && blueRoom(t, r);
function commit(r, t, log) { r.committed = t; t.signed.push(r); if (log && r.stars >= 5) log.push(`5★ ${r.pos} ${r.name} commits to ${t.name}`); }
// Scholarship rule (owner Dec 27, 2026, AI and human ADs alike): when a 4-5 star
// is ready to commit but his position room (or the 25-man class) is full, the
// lowest-overall signed 3-star-or-under on that team loses his scholarship
// offer to the higher-ranked kid. Same position first (that frees the actual
// room), otherwise the lowest signed kid anywhere. Hidden gems are never the
// victim -- their stars lie, and no staff would cut the one kid they scouted.
// The dropped kid returns to the pool at once with his other suitors' interest
// intact (only the dropping school is wiped, so he can't bounce straight back),
// and can commit elsewhere the same game day. Blue-chip caps still hold.
function bumpVictim(t, r) {
  if (r.stars < 4) return null;
  const pool = t.signed.filter(p => p.stars <= 3 && p.ovr < r.ovr && !p.sb && !p.hg);
  if (!pool.length) return null;
  const same = pool.filter(p => p.pos === r.pos);
  return (same.length ? same : pool).sort((a, b) => a.ovr - b.ovr || a.stars - b.stars)[0];
}
function bumpCommit(r, t, log) {
  const victim = bumpVictim(t, r); if (!victim) return null;
  t.signed.splice(t.signed.indexOf(victim), 1);
  victim.committed = null; victim.interest.delete(t); (victim.droppedFrom = victim.droppedFrom || []).push(t.i);
  commit(r, t, log);
  if (log) log.push(`🎓 ${t.name} makes room for ${r.stars}★ ${r.pos} ${r.name} (${r.ovr}): ${victim.stars}★ ${victim.pos} ${victim.name} (${victim.ovr}) loses his scholarship offer and is back on the market`);
  return victim;
}
// signing day: the rest pick the best school that still has room; leftover spots are walk-ons
function signingDay(T, cls, log) {
  const SL = new Map(T.map(t => [t, slots(t)])), cnt = new Map(T.map(t => [t, {}]));
  for (const t of T) for (const r of t.signed) cnt.get(t)[r.pos] = (cnt.get(t)[r.pos] || 0) + 1;
  const room = (t, pos) => (cnt.get(t)[pos] || 0) < SL.get(t)[pos];
  const sign = (r, t, lg) => { commit(r, t, lg); cnt.get(t)[r.pos] = (cnt.get(t)[r.pos] || 0) + 1; };
  for (const r of cls) {
    if (r.committed) continue;
    const ord = [...r.interest].sort((a, b) => b[1] - a[1]);
    for (const [t] of ord) {
      if (eliteBlock(t, r, cls)) continue;
      if (room(t, r.pos) && classRoom(t, r)) { sign(r, t, log); break; }
      // signing-day version of the scholarship rule: his top school is full,
      // so the lowest signed 3-star-or-under there loses the spot to him and
      // picks his next school later in this same pass
      if (blueRoom(t, r)) { const victim = bumpVictim(t, r);
        if (victim) { t.signed.splice(t.signed.indexOf(victim), 1); cnt.get(t)[victim.pos]--;
          victim.committed = null; victim.interest.delete(t); (victim.droppedFrom = victim.droppedFrom || []).push(t.i);
          if (log) log.push(`🎓 ${t.name} makes room for ${r.stars}★ ${r.pos} ${r.name} (${r.ovr}): ${victim.stars}★ ${victim.pos} ${victim.name} (${victim.ovr}) loses his scholarship offer and is back on the market`);
          sign(r, t, log); break; } }
    }
  }
  const eliteOnly = t => t.human && (t.eliteOnly || ((t.recruitActs || []).length && (() => { const el = t.recruitActs.filter(a => (cls[a.id] || {}).stars >= 4).length; return el === t.recruitActs.length || (t.recruitActs.length <= 12 && el * 2 >= t.recruitActs.length); })()));   // full all-elite board counts too (Dec 30)   // Dec 28/30: elite-only AD -- signing day never floor-fills his class with leftovers (one need-fill 3-star must not defeat the guard)
  for (const r of cls) if (!r.committed) { // nobody recruited him: lands with a school that needs his spot
    let t = null, bt = 1e9; for (const s2 of T) if (room(s2, r.pos) && classRoom(s2, r) && !eliteOnly(s2) && !(s2.division === 'FCS' && r.stars >= 4) && !(r.droppedFrom || []).includes(s2.i)) { const sc = Math.abs(s2.stars - r.stars) + (r.stars >= 4 && s2.division === 'FCS' ? 3 : r.stars === 3 && s2.division === 'FCS' ? .7 : 0); if (sc < bt) { bt = sc; t = s2; } }
    if (t) sign(r, t, null);
  }
  for (const t of T) { // audit Dec 19: every class fills to at least 20 (walk-on/late signees), cap 25
    // Dec 28 audit: floor respects actual open spots (was forcing 20 into
    // full rooms, then trimRoster cut developed returners) and elite-only ADs.
    const openSpots = Object.values(SL.get(t)).reduce((a, v) => a + v, 0);
    const target = Math.min(20, t.signed.length + openSpots);
    if (eliteOnly(t) || t.signed.length >= target) continue;
    const left = cls.filter(r => !r.committed && room(t, r.pos) && classRoom(t, r) && !(r.droppedFrom || []).includes(t.i) && !(t.division === 'FCS' && r.stars >= 4)).sort((a,b)=>Math.abs(a.stars-t.stars)-Math.abs(b.stars-t.stars)||b.ovr-a.ovr);
    for (const r of left) { if (t.signed.length >= target) break; sign(r, t, null); }
  }
  // pipelines (Dec 25 fix): update AFTER every signing-day assignment, so kids
  // who sign today count too -- before, only earlier commits grew a pipeline
  // and signing-day signees were invisible. Slow decay, slow capped growth.
  for (const t of T) { const pp = pipe(t); for (const st in pp) { pp[st] = Math.max(0, pp[st] - 3); if (!pp[st]) delete pp[st]; } }
  const gained = new Map();
  for (const t of T) for (const r of t.signed) {
    const key = t.i + '|' + r.state, g = gained.get(key) || 0;
    if (g >= 12) continue;
    const add = Math.min(12 - g, 3 + r.stars);
    pipe(t)[r.state] = Math.min(100, (pipe(t)[r.state] || 0) + add);
    gained.set(key, g + add);
  }
}
const toPlayer = (r, t) => {   // an ATH signs where his new team is thinnest among his fits
  let pos = r.pos;
  if (r.ath && t && r.fits) pos = r.fits.slice().sort((a, b) =>
    (t.roster.filter(p => p.pos === a).length / RS.POS[a][0]) - (t.roster.filter(p => p.pos === b).length / RS.POS[b][0]))[0];
  return { newSignee: 1, name: r.name, pos, spot: pos === 'OL' ? (r.spot || RS.spotFor(r)) : undefined,
    ath: r.ath || undefined, fits: r.fits || undefined, yr: 'FR', stars: r.stars, ovr: r.ovr,
    sb: r.sb || undefined, hg: r.hg || undefined,
    run: pos === 'QB' ? (r.sb ? r.ovr - 12 : Math.round(r.ovr - 15 + R() * 25)) : undefined, inj: 0 }; };   // Bradford: pocket passer, not a runner
function classRank(T) { // 247-style points: the best 20 commits
  return T.map(t => ({ t, pts: t.signed.map(r => r.ovr + r.stars * 10).sort((a, b) => b - a).slice(0, 20).reduce((a, b) => a + b, 0) })).sort((a, b) => b.pts - a.pts);
}

// ---------- transfer portal (owner Dec 19, 2026) ----------
// Postseason: night 1 portal fills, nights 2-3 recruiting/bidding, night 4 signed with HS signing. Players enter
// immediately but stay on their roster and keep playing for their team (playoffs included);
// they only move once their team's season is over, and can't play for the new school that postseason.
function portalEnter(T, log) {
  let n = 0;
  for (const t of T) { t.portalNilSpend = 0; t.nilLeft = Math.max(t.nilLeft || 0, (t.nil || 0) / 2); }   // Dec 30 (Bobby: Oklahoma 6 open scholarships, zero transfers): nilLeft was only the HS-pitch half, drained to ~0 by elite pitches, portal half never released -- nobody could bid. Portal Day 1 floors nilLeft at nil/2 for every school, same rule all
  for (const t of T) {
    const d = RS.depth(t.roster);
    let startersOut = 0, totalOut = 0;
    for (const pos in RS.POS) d[pos].forEach((p, i) => {   // RS.POS, not d: depth() also carries _line (OL spots)
      if (p.yr === 'SR' || p.portal) return;            // seniors graduate; they don't transfer
      // Dec 22 audit: real portal has starters and stars in it -- a buried backup
      // is the common case, but a starter chasing NIL/playing time/scheme fit, or
      // a star at a small program, enters too. Capped per team so rosters aren't gutted.
      const starter = i < RS.POS[pos][1];
      // Dec 28 (Bobby): portal was thin and starless (~1,430 in, ~14 at 80+,
      // real FBS alone ~2,700). Entry roughly doubles: starters chase NIL/
      // scheme/stage, buried backups chase playing time. Caps keep any one
      // roster from being gutted (14 out, 4 starters).
      if (totalOut >= 14 || (starter && startersOut >= 4)) return;
      let chance = starter
        ? .045 + (p.ovr >= 85 ? .07 : p.ovr >= 82 ? .05 : p.ovr >= 80 ? .035 : 0) + (pos === 'QB' && i === 0 ? .035 : 0) + (p.stars > t.stars ? .06 : 0) + (t.churn || 0) * .06 + (t.w < t.l ? .025 : 0) + (t.division === 'FCS' && p.ovr >= 76 ? .05 : 0)
        : .135 + (p.stars > t.stars ? .12 : 0) + (i >= RS.POS[pos][1] + 2 ? .07 : 0) + (t.churn || 0) * .05 + (t.w < t.l ? .04 : 0) + (p.ovr >= 78 ? .03 : 0);
      chance *= (1 - .07 * Math.min(5, (t.grit && t.grit.lvl) || 0));   // grit culture keeps kids home (max -35%)
      if (R() < chance) { p.portal = 1; p.from = t.name; p.fromI = t.i; if (!t.inPlayoff) p.noPost = 1; n++; totalOut++; if (starter) startersOut++; }   // bowl teams: he sits out the bowl; playoff teams: still eligible
    });
  }
  for (const t of T) t.churn = 0;
  return n;
}
// Portal scholarship rule (owner Dec 29, 2026: "transfer works like recruits
// also"): when a transfer signs and he is better than the lowest-overall
// player at his position on the new roster, that player loses his scholarship
// to the incoming transfer and goes back into the portal in the same signing
// pass, so he can land elsewhere the same day; no takers and he is cut once
// his team's postseason ends (portalMove). Hidden gems are never the victim
// (their stars lie), seniors graduate on their own, a transfer who just
// signed cannot be bumped straight back out, and nobody loses a scholarship
// to a worse player. OL is spot-first: a new LT takes the lowest LT's spot.
function portalBumpVictim(t, p) {
  const pool = t.roster.filter(q => q.pos === p.pos && !q.portal && q.yr !== 'SR' && !q.sb && !q.hg && !q.portalNil && !q.newSignee && q.ovr < p.ovr);
  if (!pool.length) return null;
  const same = p.pos === 'OL' && p.spot ? pool.filter(q => q.spot === p.spot) : [];
  return (same.length ? same : pool).sort((a, b) => a.ovr - b.ovr)[0];
}
function portalBid(T, log, final) {   // schools recruit portal players; day 2 = leader, day 3 = signed
  const pool = [];
  for (const t of T) for (const p of t.roster) if (p.portal && p.portalTo == null) pool.push(p);
  pool.sort((a, b) => b.ovr - a.ovr);
  const info = new Map(), calc = t => { const m = {}; for (const pos in RS.POS) { const n = RS.POS[pos][1];
    const returning = [...t.roster.filter(p => p.pos === pos && !p.portal && p.yr !== 'SR').map(p => p.ovr), ...(t.signed || []).filter(r => r.pos === pos).map(r => r.ovr)].sort((a, b) => b - a);   // Dec 30: weakest RETURNING starter incl signed HS class -- seniors leaving don't mask a hole
    m[pos] = { len: t.roster.filter(p => p.pos === pos && !p.portal).length, weak: returning.length < n ? -1 : returning[n - 1],
    sr: t.roster.filter(p => p.pos === pos && !p.portal && p.yr === 'SR').length,   // graduating: a real hole to fill
    low: Math.min(999, ...t.roster.filter(q => q.pos === pos && !q.portal && q.yr !== 'SR' && !q.sb && !q.hg && !q.portalNil && !q.newSignee).map(q => q.ovr)) }; } m.OL.spots = {}; for (const sp of ['LT','LG','C','RG','RT']) { const arr = [...t.roster.filter(p => p.pos === 'OL' && p.spot === sp && !p.portal && p.yr !== 'SR').map(p => p.ovr), ...(t.signed || []).filter(r => r.pos === 'OL' && r.spot === sp).map(r => r.ovr)].sort((a, b) => b - a); m.OL.spots[sp] = { len: arr.length, weak: arr.length ? arr[0] : -1 }; }   // Dec 30: OL need by spot -- an LT hole counts even if the OL room totals 15
    info.set(t, m); };
  for (const t of T) calc(t);
  for (const t of T) for (const p of t.roster) if (p.portalTo != null && T[p.portalTo]) info.get(T[p.portalTo])[p.pos].len++;   // pending arrivals hold a spot
  const signedCount = new Map();
  for (let pi = 0; pi < pool.length; pi++) {   // queue: a bumped kid re-enters and can sign elsewhere this same pass
    const p = pool[pi]; if (p.portalTo != null) continue;
    let best = null, bv = -1;
    for (const t of T) { if (t.i === p.fromI) continue; const m = info.get(t)[p.pos];
      const estCost = Math.max(4e4, Math.pow(Math.max(0, p.ovr - 64), 2) * 3800);
      const afford = !(t.division === 'FCS' && (estCost > 1.2e6 || (t.portalNilSpend || 0) + estCost > 1.6e6)) && !(estCost > Math.max(0, t.nilLeft || 0) + Math.max(0, t.cash || 0) * .25);   // Dec 30 audit: afford check was 80+ only -- a stack of 75-79 signings could drain NIL/cash unchecked
      // Dec 28: FBS rooms only took clear starter upgrades (weak < ovr), so
      // 62% of signees landed FCS and small schools got no 78+ help. Real
      // portal: FBS takes rotation/depth too, and the kid weighs playing
      // time -- a small school where he starts beats a blue-blood bench.
      // Dec 29 scholarship rule: a full room is no block when the transfer
      // beats the lowest man at his position -- that man loses the spot.
      const pursued = ((t.portalBids || []).includes(p.fromI + '|' + p.name + '|' + (p.pos === 'OL' ? (p.spot || 'OL') : p.pos)) || (t.portalBids || []).includes(p.fromI + '|' + p.name + '|' + p.pos) || (t.portalBids || []).includes(p.fromI + '|' + p.name));
      const spot = p.pos === 'OL' && p.spot && m.spots ? m.spots[p.spot] : null;
      const weak = spot ? spot.weak : m.weak;
      const need0 = spot ? Math.max(0, 2 - spot.len) : Math.max(0, RS.POS[p.pos][0] - (m.len - m.sr));
      // Dec 30: focused bidding -- every staff bid on every kid, Pursue drowned in noise.
      // Bid only: Pursue mark, 83+ star, clear starter upgrade, or rotation hole-filler.
      const focused = pursued || p.ovr >= 83 || p.ovr >= weak + 3 || (need0 > 0 && p.ovr >= weak - 2);
      const roomFor = focused && afford && (signedCount.get(t) || 0) < 14 && (m.len < RS.POS[p.pos][0] + 4 || p.ovr > m.low) && (m.len < RS.POS[p.pos][0] + 1 || p.ovr > weak - 4 || p.ovr > m.low) && t.roster.length + (signedCount.get(t) || 0) < 90 && weak < p.ovr + 5;
      if (roomFor) {
        // Dec 22 audit: Pursue is a strong push, not a purchase -- bonus cut from
        // 2.5 (near-guaranteed) to 1.1, and the kid's own noise/contest is bigger.
        const playTime = Math.max(-1.2, Math.min(2.2, (p.ovr - weak) / 5));   // starts there = big draw; buried = pass
        // Dec 29 (Bobby picked his targets, staff fills the rest): bid hardest
        // where seniors are leaving and the room comes up short next season;
        // a human AD's staff leans DL/OL, his standing portal need.
        const need = need0;
        const v = t.stars * .7 + Math.min(1.5, t.nil / 14e6) + .15 * Math.min(5, (t.grit && t.grit.lvl) || 0) + R() * 1.5 + (p.portalLead === t.i ? .4 : 0) + (pursued ? 1.6 : 0) + Math.min(.6, Math.max(0, (t.w || 0) - (t.l || 0)) * .05) + (t.inPlayoff ? .3 : 0)   /* Dec 30: Pursue .8 drowned when all 266 staffs bid on everyone; 1.6 strong push, still not a purchase. Winning/playoff pull small */
          + Math.min(4, need) * .35 + (t.human && (p.pos === 'DE' || p.pos === 'DT' || p.pos === 'OL') ? .3 : 0)
           + playTime + (weak < p.ovr - 6 ? 1.0 : 0)   // clear starter hole: small schools win some of these
          + (t.division === 'FBS' ? (p.ovr >= 75 ? 1.7 : 1.0) : (p.ovr >= 80 ? -2.2 : p.ovr >= 76 ? -1.2 : p.ovr >= 72 ? -.5 : 0));   // stage/money pull, graduated
        if (v > bv) { bv = v; best = t; } } }
    if (best && final) { p.portalTo = best.i; info.get(best)[p.pos].len++; if (p.pos === 'OL' && p.spot && info.get(best).OL.spots && info.get(best).OL.spots[p.spot]) { const sp = info.get(best).OL.spots[p.spot]; sp.len++; sp.weak = Math.max(sp.weak, p.ovr); }   // Dec 30: signed transfer fills the spot hole, staff stop signing same spot
      signedCount.set(best, (signedCount.get(best) || 0) + 1);
      // NIL money is real now: signing a transfer costs the collective, scaled by
      // talent. Paid from remaining NIL first, then cash. A 90-ovr star is ~$2.5M.
      const cost = Math.round(Math.max(4e4, Math.pow(Math.max(0, p.ovr - 64), 2) * 3800));
      p.portalNil = cost;
      const fromNil = Math.min(best.nilLeft || 0, cost); best.nilLeft = (best.nilLeft || 0) - fromNil;
      best.cash = (best.cash || 0) - (cost - fromNil); best.portalNilSpend = (best.portalNilSpend || 0) + cost;
      if (log && p.ovr >= 80) log.push(`Portal: ${p.pos === 'OL' ? (p.spot || 'OL') : p.pos} ${p.name} (${p.ovr}) ${p.from} -> ${best.name} ($${(cost / 1e6).toFixed(1)}M NIL)`);
      const victim = p.bumped ? null : portalBumpVictim(best, p);   // Dec 29: lowest man at his position loses the scholarship; Dec 30: a bumped kid landing elsewhere does not eject a third kid the same pass (cascade bound)
      if (victim) { victim.portal = 1; victim.bumped = 1; victim.from = best.name; victim.fromI = best.i; victim.portalTo = null;
        delete victim.portalLead; if (!best.inPlayoff) victim.noPost = 1;   // playoff team: he finishes the postseason, scholarship is next year's
        const bm = info.get(best)[p.pos]; bm.len--;
        bm.low = Math.min(999, ...best.roster.filter(q => q.pos === p.pos && !q.portal && q.yr !== 'SR' && !q.sb && !q.hg && !q.portalNil && !q.newSignee).map(q => q.ovr));
        pool.push(victim);   // back on the market at once, can sign elsewhere this pass
        if (log && (best.human || p.ovr >= 80)) log.push(`🎓 ${best.name} makes room for transfer ${p.pos === 'OL' ? (p.spot || 'OL') : p.pos} ${p.name} (${p.ovr}): ${victim.pos === 'OL' ? (victim.spot || 'OL') : victim.pos} ${victim.name} (${victim.ovr}) loses his scholarship and is back in the portal`); } }
    else if (best) p.portalLead = best.i;
    else if (final && !p.bumped) { p.portal = 0; delete p.from; delete p.fromI; delete p.portalLead; }   // no takers: he stays (a bumped kid has no scholarship to stay on -- portalMove cuts him)
  }
  return pool.length;
}
function portalMove(T, log, force) {   // move only once his team's season is over (or forced at the end)
  let n = 0;
  for (const t of T) for (const p of [...t.roster]) {
    if (!p.portal) continue;
    const alive = (t.inPlayoff && !t.out) || t.bowl === 'pending';
    if (p.portalTo == null) {   // bumped for a transfer and nobody took him: scholarship is gone
      if (!p.bumped || (!force && alive)) continue;
      t.roster.splice(t.roster.indexOf(p), 1);
      (t.cutList = t.cutList || []).push(p.name + ' ' + p.pos);
      if (log && t.human) log.push(`${t.name}: ${p.pos} ${p.name} (${p.ovr}) lost his scholarship to an incoming transfer and found no new school`);
      continue;
    }
    if (!force && alive) continue;                                            // still playing: he stays and plays
    t.roster.splice(t.roster.indexOf(p), 1);
    const dest = T[p.portalTo]; p.portal = 0; p.noPost = 1; delete p.portalTo; delete p.portalLead; delete p.fromI; delete p.bumped;
    if (dest) { dest.roster.push(p); n++; }
  }
  return n;
}
// Dec 22 audit: hard roster cap. Weakest excess bodies (never a depth-chart
// starter, never below position minimums) are cut to the portal/waiver pool
// instead of rosters bloating to the 90s. Returns how many were cut.
function trimRoster(T, cap = 85, log) {
  let cut = 0;
  for (const t of T) {
    while (t.roster.length > cap) {
      const d = RS.depth(t.roster, t), starters = new Set();
      for (const pos in RS.POS) d[pos].slice(0, RS.POS[pos][1]).forEach(p => starters.add(p));
      const counts = {}; for (const p of t.roster) counts[p.pos] = (counts[p.pos] || 0) + 1;
      const prot = p => (p.newSignee || p.sb || p.hg || p.portalNil) ? 2 : p.walkon ? 0 : 1;
      const cand = t.roster.filter(p => !starters.has(p) && !p.portal && counts[p.pos] > Math.max(2, RS.POS[p.pos][1] + 1))
        .sort((a, b) => prot(a) - prot(b) || a.ovr - b.ovr)[0];
      if (!cand) break;
      t.roster.splice(t.roster.indexOf(cand), 1); cut++;
      (t.cutList = t.cutList || []).push(cand.name + ' ' + cand.pos);
      if (log && t.human) log.push(`${t.name} trims roster to ${cap}: ${cand.pos} ${cand.name} (${cand.ovr}) cut to the portal pool`);
    }
  }
  return cut;
}
function portal(T, log) { portalEnter(T, log); portalBid(T, log, true); return portalMove(T, log, true); }   // legacy one-shot (offseason fallback)
module.exports = { markBradford, markHiddenGems, markAthletes, athFits, cpuAthMoves, HIDDEN_GEMS, gemHash, sbHash, pipe, setSeed: v => { x = v % 2147483646 + 1; }, makeClass, recruitDay, signingDay, bumpVictim, bumpCommit, toPlayer, classRank, portal, portalEnter, portalBid, portalMove, portalBumpVictim, trimRoster, likes, points, confStates };
