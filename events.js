// Program decisions that help or hurt (owner, Dec 12, 2026: "do it all"):
// stadium expansion, conference realignment invites, guarantee games, booster mega-donor, NFL draft early entries,
// discipline incidents, redshirts, contract extensions, coordinator promotion, NCAA violations, academics (APR),
// rivalry games, neutral-site games, bowl bans.
'use strict';
const P = require('./program'), CA = require('./carousel');
let x = 9191; const R = () => (x = (x * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const P4 = ['SEC', 'Big Ten', 'ACC', 'Big 12'], G5 = ['American', 'Mountain West', 'Sun Belt', 'MAC', 'CUSA', 'Pac-12'];
const ROLE = { HC: 'head coach', OC: 'offensive coordinator', DC: 'defensive coordinator', SC: 'strength coach', RC: 'recruiting coordinator', ST: 'special teams coach' };
// real rivalries (both schools must be in the league)
const RIVALS = [['Alabama', 'Auburn'], ['Ohio State', 'Michigan'], ['Texas', 'Texas A&M'], ['Texas', 'Oklahoma'], ['Florida', 'Florida State'], ['Florida', 'Georgia'], ['Georgia', 'Georgia Tech'], ['Clemson', 'South Carolina'],
  ['USC', 'UCLA'], ['USC', 'Notre Dame'], ['Oregon', 'Oregon State'], ['Washington', 'Washington State'], ['Michigan', 'Michigan State'], ['Minnesota', 'Wisconsin'], ['Iowa', 'Iowa State'], ['Kansas', 'Kansas State'],
  ['Oklahoma', 'Oklahoma State'], ['Ole Miss', 'Mississippi State'], ['LSU', 'Arkansas'], ['Tennessee', 'Kentucky'], ['Tennessee', 'Vanderbilt'], ['North Carolina', 'NC State'], ['North Carolina', 'Duke'], ['Virginia', 'Virginia Tech'],
  ['Pittsburgh', 'West Virginia'], ['Penn State', 'Pittsburgh'], ['Indiana', 'Purdue'], ['Illinois', 'Northwestern'], ['Arizona', 'Arizona State'], ['Utah', 'BYU'], ['Colorado', 'Colorado State'], ['Stanford', 'California'],
  ['Army', 'Navy'], ['Air Force', 'Army'], ['Miami', 'Florida State'], ['Louisville', 'Kentucky'], ['Cincinnati', 'Louisville'], ['Boise State', 'Fresno State'], ['Nevada', 'UNLV'], ['New Mexico', 'New Mexico State'],
  ['Baylor', 'TCU'], ['Texas Tech', 'TCU'], ['Houston', 'Rice'], ['Memphis', 'UAB'], ['Toledo', 'Bowling Green'], ['Miami (OH)', 'Ohio'], ['Appalachian State', 'Georgia Southern'], ['Hawaii', 'Wyoming'],
  ['North Dakota State', 'South Dakota State'], ['North Dakota State', 'North Dakota'], ['Montana', 'Montana State'], ['Harvard', 'Yale'], ['Grambling State', 'Southern'], ['Lehigh', 'Lafayette'], ['James Madison', 'Old Dominion']];
const rivalKey = new Set(RIVALS.flatMap(([a, b]) => [a + '|' + b, b + '|' + a]));
const isRival = (a, b) => rivalKey.has(a.name + '|' + b.name);

// ---------- actions from the AD ----------
function apply(L, t, a) {
  const S = L.season, find = n => t.roster.find(p => p.name === n);
  switch (a.kind) {
    case 'stadium': { const seats = Math.round(clamp(+a.seats || 0, 0, 15000) / 500) * 500; if (!seats) return 'no seats';
      const per = P4.includes(t.conference) ? 9000 : t.division === 'FCS' ? 5000 : 6500, cost = seats * per; if (t.build && t.build.seats + seats > 15000) return '15,000 seats a year max'; if (t.seats + (t.build ? t.build.seats : 0) + seats > 130000) return '130,000 seats max — biggest stadium in the country'; if (t.cash < cost) return 'not enough cash to build that';
      t.cash -= cost; t.build = { seats: (t.build ? t.build.seats : 0) + seats, done: S + 1, cost: (t.build ? t.build.cost : 0) + cost }; return `building ${t.build.seats} seats total`; }
    case 'conf': { const inv = t.invite; if (!inv || inv.s !== S) return 'no invite'; if (a.accept) { t.joining = inv; } t.invite = null; return a.accept ? 'accepted' : 'declined'; }
    case 'donor': { const d = t.donor; if (!d || d.s !== S) return 'no offer'; t.donor = null; if (!a.accept) return 'declined';
      t.cash += d.amount; t.lockO = { plan: d.plan, s: S + 1 }; return 'accepted'; }
    case 'keep': { const d = (t.draft || []).find(p => p.name === a.name && !p.kept); if (!d) return 'not on the list'; if (t.cash < d.cost) return 'not enough cash to keep him'; t.cash -= d.cost; d.kept = 1; return 'he stays'; }
    case 'discipline': { if (!t.incident) return 'no incident'; t.incident.play = !!a.play; return a.play ? 'he plays' : 'suspended'; }
    case 'redshirt': { const p = find(a.name); if (!p || p.redshirted) return 'already redshirted once'; if (a.on && p.ss && (p.ss.gp || 0) > 5) return 'he has played more than 5 games — no longer eligible';
      if (a.on) { const healthy = t.roster.filter(q => q.pos === p.pos && !q.inj && !q.rs).length, need = (require('./roster').POS[p.pos] || [0, 1])[1]; if (healthy - 1 < need + 1) return 'not enough depth'; }
      p.rs = a.on ? 1 : 0; return a.on ? 'redshirted' : 'back on the field'; }
    case 'extend': { const c = t.staff[a.role]; if (!c || c.interim) return 'no coach'; if (c.ext === S) return 'already renewed';
      // Renewal offer: the AD always gets his chance to keep his staff before the carousel,
      // but the coach decides -- personality, the raise, and whether the program is winning.
      const raise = clamp(+a.raise || .15, .1, .6), pers = c.pers || 'Ambitious';
      let odds = pers.startsWith('Nick Saban') || pers.startsWith('Bob Stoops') ? .95 : pers.startsWith('Dabo Swinney') ? .92 : pers.startsWith('Curt Cignetti') ? .8
        : pers === 'Loyal' ? .88 : pers === 'Homebody' ? .8 : pers === 'Program builder' ? .72 : pers.startsWith('Lane Kiffin') ? .08
        : pers === 'Jumper' ? .22 : pers === 'Money talks' ? .35 : .5;
      odds += (raise - .15) * (pers === 'Money talks' ? 1.6 : .9);                 // a bigger raise talks, loudest to Money talks
      odds += ((t.w + t.l ? t.w / (t.w + t.l) : .5) - .5) * .35;                    // winning programs keep coaches
      odds += (c.years || 1) <= 1 ? .08 : -0.04 * ((c.years || 1) - 1);             // expiring deals get signed
      odds -= Math.max(0, c.ovr - 82) * .012;                                       // stars know the blue bloods are calling
      if (R() >= clamp(odds, .03, .97)) { c.declined = S; return `${c.name} turned down the renewal -- he wants to see what the carousel brings`; }
      c.years = (c.years || 1) + 3; c.salary = Math.round(c.salary * (1 + raise)); c.ext = S; c.declined = 0;
      return `${c.name} signed the renewal: +3 years, +${Math.round(raise * 100)}% -- nobody can poach him this offseason`; }
    case 'promote': { const hc = t.staff.HC, c = t.staff[a.role]; if (!hc || !hc.interim) return 'head coach job is not open'; if (!c || c.interim || !['OC', 'DC'].includes(a.role)) return 'no coordinator';
      CA.interim(t, a.role, c); c.role = 'HC'; c.off = c.off || t.off; c.def = c.def || t.def; c.salary = Math.round(c.salary * 1.8); c.years = 4; c.since = S + 1; c.hired = S; c.taken = 1; t.staff.HC = c; return `${c.name} promoted to head coach`; }
    case 'bagman': { const amt = clamp(Math.min(+a.amount || 0, 5e6 - (t.shady || 0)), 0, 5e6); if (!amt) return 'that is all the under-the-table money for one year'; if (t.cash < amt) return 'not enough cash'; t.cash -= amt; t.shady = (t.shady || 0) + amt; return 'the money went out the back door'; }
    case 'academics': { const need = Math.max(0, 100 - (t.acad ?? 70)) * 1e5, amt = clamp(Math.min(+a.amount || 0, need), 0, 5e6); if (!amt) return 'academics are already maxed out'; if (t.cash < amt) return 'not enough cash'; t.cash -= amt; t.acad = clamp((t.acad ?? 70) + amt / 1e5, 0, 100); return `academics ${Math.round(t.acad)}`; }
    case 'neutral': { const r = +a.round; if (!(r >= L.round && r < 3)) return 'only a home non-conference game that is still to come';
      const g = (L.schedule[r] || []).find(([h]) => h === t); if (!g) return 'no home game that week'; L.neutralGames = L.neutralGames || []; if (L.neutralGames.includes(r + '|' + t.i)) return 'already a neutral-site game'; L.neutralGames.push(r + '|' + t.i); return 'moved to a neutral site'; }
  }
  return null;
}
// recruits: shady money and good academics both help, bans and bad grades hurt
function likesBonus(t) { return Math.min(.4, (t.shady || 0) / 3e6) + ((t.acad ?? 70) > 80 ? .08 : 0) - (t.banNow ? .15 : 0); }

// ---------- every regular-season game day ----------
function beforeGames(L, news) {
  for (const t of L.teams) { const inc = t.incident; if (!inc) continue;   // last game day's incident gets decided now
    const p = t.roster.find(q => q.name === inc.name); t.incident = null; if (!p) continue;
    const loud = t.human || t.stars >= 4;
    if (inc.play) { if (R() < .35) { t.hype = clamp(t.hype - 6, 5, 100); t.boostBase *= .95; if (loud) news.push(`🚨 Scandal at ${t.name}: ${p.name} played through his off-field trouble and the story blew up`); } }
    else { p.inj = Math.max(p.inj || 0, 2); if (loud) news.push(`${t.name} suspends ${p.pos} ${p.name} for two games`); } }
}
function gameMoney(L, h, a, conf, neutral) {   // guarantee games and neutral sites
  if (neutral) { const pay = h.division === 'FCS' ? .8e6 : 3e6; h.cash += pay; }
  if (!conf && !neutral && (a.division === 'FCS' || h.stars - a.stars >= 2)) { const g = a.division === 'FCS' ? .5e6 : 1.2e6; a.cash += g; h.cash -= g; }
}
function afterGame(L, h, a, r, news) {
  if (!isRival(h, a)) return;
  const w = r.score[0] > r.score[1] ? h : a, l = w === h ? a : h;
  w.hype = clamp(w.hype + 3, 5, 100); l.hype = clamp(l.hype - 2, 5, 100); w.boostBase *= 1.01;
  news.push(`⚔️ Rivalry: ${w.name} beats ${l.name} ${Math.max(...r.score)}-${Math.min(...r.score)}`);
}
function afterDay(L, news) {
  for (const t of L.teams) { if (t.incident || R() > (t.human ? .03 : .01)) continue;
    const star = t.roster.filter(p => !p.inj && p.ovr >= 70).sort((a, b) => b.ovr - a.ovr)[Math.floor(R() * 5)]; if (!star) continue;
    t.incident = { name: star.name, pos: star.pos, s: L.season }; if (!t.human) t.incident.play = R() < .4;
    if (t.human) news.push(`📰 ${t.name}: ${star.pos} ${star.name} is in trouble off the field; the AD has to decide before the next game`); }
}
// ---------- postseason night 5: offers and the draft list ----------
function seasonEnd(L, news) {
  const S = L.season;
  for (const t of L.teams) {
    // NFL draft early entries: juniors who are ready
    t.draft = t.roster.filter(p => p.yr === 'JR' && p.pos !== 'K' && p.pos !== 'P' && p.ovr >= (t.division === 'FCS' ? 80 : 84) && R() < .55 + (p.ovr - 84) * .05)
      .map(p => ({ name: p.name, pos: p.pos, ovr: p.ovr, cost: Math.round((400e3 + Math.max(0, p.ovr - 84) * 150e3) / 1e4) * 1e4 }));
    if (!t.human) continue;
    // conference realignment: two good years and a bigger conference calls
    const h = t.history.slice(-2), good = h.length === 2 && h.every(x => (x.rank && x.rank <= 30) || x.po);
    if (good && t.division === 'FCS') t.invite = { s: S, conf: G5[Math.floor(R() * G5.length)], div: 'FBS' };
    else if (good && t.division === 'FBS' && !P4.includes(t.conference)) t.invite = { s: S, conf: P4[Math.floor(R() * P4.length)], div: 'FBS' };
    if (t.invite && t.invite.s === S) news.push(`📨 ${t.name} is invited to join the ${t.invite.conf}`);
    // booster mega-donor with strings attached
    if (R() < .35) { const plans = ['Air It Out', 'Ground and Pound', 'No-Huddle Attack', 'Go For It']; t.donor = { s: S, amount: Math.round((3 + t.stars * 2 + R() * 4) * 1e6), plan: plans[Math.floor(R() * plans.length)] };
      news.push(`💰 A big booster offers ${t.name} $${(t.donor.amount / 1e6).toFixed(0)}M if the team runs ${t.donor.plan} next season`); }
  }
}
// ---------- offseason (before aging and the new season) ----------
const POSVAL = { QB: 6, DE: 4, CB: 4, WR: 3, OL: 3, DT: 2, LB: 2, S: 1, RB: 1, TE: 1, K: -8, P: -8 };
const grade = p => p.ovr + (POSVAL[p.pos] || 0) + Math.min(4, ((p.ss && (p.ss.ptd || 0)) / 10));
function offseason(L, news) {
  const S = L.season;
  { // MFL draft (owner, Dec 16, 2026): seniors + declared juniors, 7 rounds, pick by pick
    const pool = [];
    for (const t of L.teams) {
      const declared = new Set((t.draft || []).filter(d => !d.kept).map(d => d.name));
      for (const p of t.roster) if (p.yr === 'SR' || declared.has(p.name))
        pool.push({ name: p.name, pos: p.pos, ovr: p.ovr, yr: p.yr, t: t.i, school: t.name, g: grade(p) + (R() - .5) * 3 });
    }
    L.kiperFinal = [...pool].sort((a, b) => (b.ovr + (POSVAL[b.pos] || 0)) - (a.ovr + (POSVAL[a.pos] || 0))).slice(0, 20)
      .map((p, i) => ({ rank: i + 1, name: p.name, pos: p.pos, school: p.school, t: p.t }));
    pool.sort((a, b) => b.g - a.g);   // the MFL teams don't always agree with Kiper
    L.draftBoard = { season: S, at: new Date().toISOString(), picks: pool.slice(0, 224).map((p, i) => ({ pick: i + 1, round: Math.floor(i / 32) + 1, name: p.name, pos: p.pos, ovr: p.ovr, yr: p.yr, t: p.t, school: p.school })) };
    const top = L.draftBoard.picks[0];
    if (top) news.push(`🏈 MFL Draft: the #1 pick is ${top.school} ${top.pos} ${top.name} (${top.ovr})`);
  }
  for (const t of L.teams) {
    // early entries leave
    for (const d of t.draft || []) if (!d.kept) { const i = t.roster.findIndex(p => p.name === d.name); if (i >= 0) { t.roster.splice(i, 1); if (d.ovr >= 86 || t.human) news.push(`🏈 ${t.name} ${d.pos} ${d.name} (${d.ovr}) declares for the MFL draft`); } }
    t.draft = null; t.incident = null;
    // stadium opens
    if (t.build && t.build.done <= S + 1) { t.seats += t.build.seats; t.hype = clamp(t.hype + 3, 5, 100); news.push(`🏟️ ${t.name} opens ${t.build.seats.toLocaleString()} new seats (${t.seats.toLocaleString()} total)`); t.build = null; }
    // conference move
    if (t.joining) { const j = t.joining; news.push(`🔀 ${t.name} leaves the ${t.conference} for the ${j.conf}`); t.conference = j.conf; t.division = j.div; t.tv = P.TV[j.conf] || t.tv; t.joining = null; }
    // NCAA: shady money can get caught
    if (t.shady > 0) { if (R() < Math.min(.6, t.shady / 4e6 * .3 + .05)) { const fine = 1.5e6 + t.shady; t.cash -= fine; t.ban = S + 1; t.hype = clamp(t.hype - 10, 5, 100);
        const cut = (t.signed || []).splice(0, 4); news.push(`⚖️ NCAA: ${t.name} caught paying players. Bowl and playoff ban next season, $${(fine / 1e6).toFixed(1)}M fine, ${cut.length} scholarships taken`); }
      t.shady = 0; }
    // academics (APR)
    t.acad = t.human ? clamp((t.acad ?? 70) - 6, 0, 100) : Math.max(t.acad ?? 70, 62 + R() * 25);   // computer ADs keep their grades up
    if (t.acad < 45) { const cut = (t.signed || []).splice(-3, 3); if (t.human || cut.length) news.push(`📚 ${t.name} loses ${cut.length} scholarships for poor academic progress (APR)`); }
    if (t.lockO && t.lockO.s === S + 1) t.oplan = t.lockO.plan;
  }
}
const banned = (t, S) => t.ban === S;
module.exports = { apply, likesBonus, beforeGames, gameMoney, afterGame, afterDay, seasonEnd, offseason, banned, isRival, RIVALS, setSeed: v => { x = v % 2147483646 + 1; } };
