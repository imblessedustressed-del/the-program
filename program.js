// The Program: coaches, budget and program growth
const { R, setSeed } = (() => { let s = 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; return { R, setSeed: v => { s = v } }; })();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const FIRST = ['Mike','Steve','Dan','Bill','Mark','Kirk','Brian','Jim','Ron','Kevin','Gary','Tom','Lane','Ryan','Matt','Chris','Jeff','Scott','Greg','Pat','Rich','Butch','Dabo','Kalen','Curt','Shane','Jamey','Sonny','Willie','Deion','Brent','Hugh','Les','Gus','Jerry','Bobby','Frank','Rick','Joe','Tony'];
const LAST = ['Haskins','Pruett','Lockhart','Callahan','McGraw','Whitaker','Bannister','Corley','Hollis','Stanfield','Rourke','Grissom','Talbot','Fennell','Kessler','Dorsey','Ingram','Lyle','Montero','Brantley','Ashford','Beckett','Crowder','Dempsey','Ellison','Fairchild','Gentry','Hammond','Jarrett','Kincaid','Langford','Merritt','Nance','Overton','Prather','Quarles','Radford','Sheppard','Tillman','Underwood'];
const OFFS = ['Air Raid','Spread RPO','Pro Style','West Coast','Pistol Power','Run and Shoot','Wing-T','Triple Option','Shotgun Spread Option','Air Coryell','Flexbone','I-Formation','Pistol Option','Pistol Spread Option','Power Gap','Power I','Power Spread','RPO Spread','Run and Gun','Spread','Spread Coast','Spread Option','Triple Option I Formation','Veer and Shoot','Wide Zone','Wishbone'];
const DEFS = ['4-3','3-4','4-2-5','3-3-5','Tampa 2','3-2-6','Cover 3','Multiple'];
const pick = a => a[Math.floor(R() * a.length)];
const ROLES = { HC: 'Head Coach', OC: 'Offensive Coordinator', DC: 'Defensive Coordinator', RC: 'Recruiting Coordinator', SC: 'Strength Coach', ST: 'Special Teams Coach' };

// Coach: overall 40-99; salaries follow the real market (2025: top HCs ~$10-13M, top coordinators ~$2-3M)
function makeCoach(role, level = 60 + (R() - .5) * 40) {
  const ovr = Math.round(clamp(level, 35, 99));
  const sub = () => Math.round(clamp(ovr + (R() - .5) * 20, 30, 99));
  const PERS = ['Loyal', 'Loyal', 'Ambitious', 'Ambitious', 'Jumper', 'Program builder', 'Homebody', 'Money talks'];
  const c = { name: pick(FIRST) + ' ' + pick(LAST), role, ovr, age: Math.round(34 + R() * 30), recruit: sub(), develop: sub(), calls: sub(), years: 0, pers: (() => { const e = R(); return e < .02 ? 'Lane Kiffin 🐊' : e < .04 ? 'Nick Saban 🐘' : e < .055 ? 'Bob Stoops ⭕' : e < .07 ? 'Dabo Swinney 🐅' : e < .13 ? 'Curt Cignetti 🔴' : pick(PERS); })() };   // easter eggs
  if (role === 'HC' || role === 'OC') c.off = pick(OFFS);
  if (role === 'HC' || role === 'DC') c.def = pick(DEFS);
  c.ask = askingSalary(c); return c;
}
function askingSalary(c) { // $ per year
  const top = { HC: 12e6, OC: 2.6e6, DC: 2.4e6, RC: .9e6, SC: 1e6, ST: .8e6 }[c.role], low = { HC: 2.5e5, OC: 9e4, DC: 9e4, RC: 6e4, SC: 5e4, ST: 5e4 }[c.role];
  return Math.round((low + (top - low) * Math.pow((c.ovr - 35) / 64, 2.6)) / 1e4) * 1e4;
}
function coachPool(n = 120) { const p = []; for (const r of Object.keys(ROLES)) for (let i = 0; i < n; i++) p.push(makeCoach(r)); return p; }
// staff effect on game ratings (added to the team's position ratings): ~±3 for great/poor staffs
function staffBonus(st) {
  const e = c => c ? (c.calls - 65) / 12 : -1;
  return { off: clamp(e(st.OC) * .7 + e(st.HC) * .3, -3, 3), def: clamp(e(st.DC) * .7 + e(st.HC) * .3, -3, 3) };
}

// ---------- money ----------
// Conference TV rights (owner, Dec 24, 2026, option A): the conference sells the
// rights, member program stars price the pool, split 75% equal + 25% by brand
// points. Repriced every offseason (Day 6 setup) from current stars, +3%/yr
// with the pay cap, performance kicker on top (tvKicker below). Starts Season 3
// -- Season 2 books are already banking the old flat deal, so no money moves
// mid-season. Calibrated so total TV money is unchanged at Season 3 prices:
// FBS $22M/school base + $17.2M/brand point (~$5.71B), FCS $0.35M + $0.445M/point (~$102M). Blue bloods
// subsidize their mates like real life but finally get paid more than a 1-star
// in the same league; earn a star and your check (and your mates') grows.
// The old flat per-conference table only seeds a brand-new league's Seasons 1-2.
const TV = { 'Midwest Conference': 52e6, 'Dixie Conference': 50e6, 'Heartland Conference': 48e6, 'Pacific Coast Conference': 47e6, 'Old Atlantic Conference': 40e6, 'Liberty Conference': 38e6, 'Great Lakes Conference': 36e6, 'Rocky Mountain Conference': 34e6, 'Atlantic South Conference': 33e6, 'Gulf South Conference': 32e6, 'Independent': 6e6 };   // Perfection 2.0 seed values (owner Dec 24); Season 3+ repriced by stars
const BRAND_PTS = { 6: 2.2, 5: 1.7, 4: 1.3, 3: 1.0, 2: 0.8, 1: 0.6 };
const brandPts = p => BRAND_PTS[clamp(Math.round(p.stars || 1), 1, 6)];
function repriceTv(teams, season = 3) {
  const growth = Math.pow(1.03, Math.max(0, season - 3));   // $/point anchored at Season 3, +3%/yr after
  const by = {};
  for (const t of teams) (by[t.division + '|' + t.conference] = by[t.division + '|' + t.conference] || []).push(t);
  const pools = {};
  for (const [key, ts] of Object.entries(by)) {
    const pts = ts.reduce((a, t) => a + brandPts(t), 0);
    // Perfection 2.0 fairness recalibration (owner Dec 24 afternoon): the new
    // memberships stack Dixie/Midwest with brands and leave Great Lakes /
    // Atlantic South / Gulf South with almost none, so a pure points pool
    // paid Kent State $25.7M against a $21.7M revenue share and put 6 FBS
    // schools in the red at 6-6. Every conference's inventory has a base
    // value before brands price the upside: pool = base per school + brand
    // points, calibrated to the SAME totals (FBS ~$5.70B, FCS ~$102M).
    // Loaded leagues still lead, small leagues can carry the revenue share.
    const pool = (ts[0].division === 'FCS' ? ts.length * .35e6 + pts * .445e6
                                            : ts.length * 22e6 + pts * 17.2e6) * growth;
    for (const t of ts) {
      t.tvPool = Math.round(pool);
      t.tvEqual = Math.round(.75 * pool / ts.length);
      t.tvBrand = Math.round(.25 * pool * brandPts(t) / pts);
      t.tv = t.tvEqual + t.tvBrand;   // payout before the performance kicker (tvMul)
      t.tvAvg = Math.round(pool / ts.length);   // conference average, for TV-window scoring
      t.tvSeason = season;
    }
    pools[key] = { conf: ts[0].conference, div: ts[0].division, pool: Math.round(pool), n: ts.length };
  }
  return pools;
}
// Performance kicker: last season's final Top 25 / playoff teams lift (or sink)
// next year's deal for the whole conference. Recentered Dec 24 -- the old
// formula averaged +5.6% for everybody, free money.
const tvKicker = (ranked, playoff) => Math.min(1.15, .90 + ranked * .03 + playoff * .01);
// Playoff/bowl money as a conference pool (owner, Dec 24, 2026, chose pool over
// pay-the-team after asking which is better for a small school missing the
// playoffs): like real life, the CFP/bowls pay the CONFERENCE. A berth/win/bowl
// still earns the same units as before ($4M berth + $4M/win, $1.5M bowl; FCS at
// 20% scale, all +3%/yr), so total postseason money is unchanged -- it is just
// re-dealt: the earning team keeps 50% of what it earned (biggest cut, not all
// of it) and the other 50% of the whole conference pool splits equal among every
// mate, earners included. A small school that misses everything still gets a
// check when its mates make runs; a champion still banks far more than anyone.
// Starts Season 2 postseason: postseason money only settles in the Day 5 books,
// so nothing already banked moves.
const postEarned = (p, s) => ((s.inPlayoff ? 4e6 + (s.playoffWins || 0) * 4e6 : 0) + (s.bowl ? 1.5e6 : 0))
  * (p.division === 'FCS' ? .2 : 1) * Math.pow(1.03, Math.max(0, (s.season || 1) - 1));
function postPool(entries) {   // entries: [{t, s}] every team with its season line
  const by = {};
  for (const e of entries) { e.earned = postEarned(e.t, e.s); (by[e.t.division + '|' + e.t.conference] = by[e.t.division + '|' + e.t.conference] || []).push(e); }
  const pools = {};
  for (const [key, es] of Object.entries(by)) {
    const pool = es.reduce((a, e) => a + e.earned, 0), share = .5 * pool / es.length;
    for (const e of es) { e.pool = pool; e.share = share; e.own = .5 * e.earned; e.pay = e.own + share; }
    pools[key] = { conf: es[0].t.conference, div: es[0].t.division, pool, n: es.length, share };
  }
  return pools;
}
// university support (student fees / school money), by program size -- small programs
// lean on it, blue bloods do not. Stars, not conference, decide.
// Dec 24 economy audit: was flat/cliffed (every FCS school $6.5M, 5-star FBS $0
// while 4-star got $2.5M). Smooth by size now, and FCS -- where 73 of 128 were
// in the red at 6-6 -- leans hardest on the school, smallest programs most.
const schoolSupport = p => p.division === 'FCS' ? (9.2 - p.stars * .35) * 1e6 : Math.max(0, 9.5 - p.stars * 1.3) * 1e6;   // Dec 24 Perfection 2.0: gentler slope -- a 4-star in a small-pool conference (James Madison, Atlantic South) was the one FBS school red at 6-6
// Sponsorships (Dec 24 audit): was linear in stars only -- every 6-star got the
// identical check regardless of crowd, and FCS sponsors ($159M total) paid more
// than FCS TV ($102M). Sponsors buy eyeballs: brand curve + actual fans in seats,
// hype and winning on top. FBS total calibrated ~unchanged ($653M -> ~$658M at
// 6-6); FCS scaled to its real market, offset by university support above.
const sponsIncome = (p, wins, fans) => (3.2e6 + .8e6 * brandPts(p) ** 2 + (fans || p.seats * 4.5) * 3)
  * (.55 + p.hype / 110) * (1 + ((wins || 0) - 6) * .07) * (p.division === 'FCS' ? .16 : 1);
// Revenue sharing (Dec 24 audit): the $20.5M was frozen forever while the cap
// grew 3%/yr, so NIL headroom silently ate the players' share. Both index at
// 3% now, like the real House cap (~22% of revenue, recalculated yearly).
const revShare = (p, season = 1) => p.division === 'FCS' ? 0 : Math.round(20.5e6 * Math.pow(1.03, Math.max(0, season - 1)));
// Boise Blueprint easter egg (owner Dec 22, 2026: "how they built their program through grit...
// allow our players to establish the Boise State Easter egg if they choose to lead the group of
// six team year after year"; reworked Dec 23 when the owner abolished Group of Five/Six --
// eligibility is now program size: a human AD at a 4-star-or-under FBS program, Boise State
// itself included, who stays and keeps winning
// builds a grit culture, level by level. Years gates (no level before year 2, top level needs
// 8 human seasons) + points decay mean it cannot be rushed -- no 3-year powerhouse. Effects are
// capped and aimed at overlooked kids / development / home field / retention, not blue-chips.
const GRIT_NAMES = ['Not established', 'Gritty', 'Boise Blueprint', 'Giant Killer', 'Blue-Collar Power', 'The Boise Standard'];
const GRIT_PTS = [0, 6, 14, 24, 36, 50], GRIT_YEARS = [0, 2, 3, 4, 6, 8];
const gritLvl = p => clamp((p.grit && p.grit.lvl) || 0, 0, 5);
function updateGrit(p, s) {
  const g = p.grit = p.grit || { lvl: 0, pts: 0, streak: 0, years: 0 };
  const before = g.lvl;
  if (p.division === 'FBS' && p.human && (p.stars <= 4 || g.years > 0)) {   // once building, growing past 4 stars does not erase the culture
    g.years++;
    g.streak = s.wins >= 8 ? (g.streak || 0) + 1 : 0;
    let score = s.wins >= 10 ? 3 : s.wins === 9 ? 2.5 : s.wins === 8 ? 2 : s.wins === 7 ? 1 : s.wins === 6 ? .5 : -2;
    if (s.cc) score += 2;
    if (s.bowlWin) score += .5;
    if (s.inPlayoff) score += 2 + Math.min(2, s.playoffWins || 0);
    if (s.rank && s.rank <= 25) score += 1 + (s.rank <= 10 ? 1 : 0);
    if (g.streak >= 2) score += Math.min(1.5, .5 * (g.streak - 1));   // year after year is the whole point
    g.pts = Math.max(0, Math.round(((g.pts || 0) * .92 + score) * 10) / 10);
  } else {   // culture lingers after the AD leaves / the school moves up, but it fades without him
    g.streak = 0; g.pts = Math.max(0, Math.round((g.pts || 0) * .85 * 10) / 10);
  }
  g.lvl = 0; for (let i = 1; i <= 5; i++) if (g.pts >= GRIT_PTS[i] && g.years >= GRIT_YEARS[i]) g.lvl = i;
  return { lvl: g.lvl, pts: g.pts, streak: g.streak, years: g.years, up: g.lvl > before ? g.lvl : 0, name: GRIT_NAMES[g.lvl] };
}
// starting football budget picture by program stars (real-world ballpark: blue bloods ~$150-200M football revenue, small FBS ~$15-30M, FCS ~$3-8M)
const BASE = { // avg ticket $, booster $/yr, merch $/yr, starting hype 0-100
  6: { ticket: 95, boost: 45e6, merch: 14e6, hype: 85 },
  5: { ticket: 75, boost: 28e6, merch: 8e6, hype: 72 },
  4: { ticket: 55, boost: 15e6, merch: 4e6, hype: 60 },
  3: { ticket: 38, boost: 6e6, merch: 1.5e6, hype: 50 },
  2: { ticket: 25, boost: 2.5e6, merch: .6e6, hype: 42 },
  1: { ticket: 15, boost: .8e6, merch: .2e6, hype: 35 },
};
// NIL collective to start, roughly what real programs spend: blue bloods ~$20M, small FBS $1-3M, FCS a few hundred thousand
function startNil(s) { return s.division === 'FCS' ? 1e5 + s.stars * 1e5 : ({ 6: 20e6, 5: 14e6, 4: 8e6, 3: 3e6, 2: 1.2e6, 1: 4e5 })[s.stars]; }
// starting bank account: about a quarter of a normal year's income, once the staff is hired
function startCash(p) { return Math.round(seasonBooks(p, { home: 6, wins: 6, losses: 6, playoffWins: 0 }).income * .25 / 1e5) * 1e5; }
function newProgram(school) {
  const b = BASE[school.stars], tv = school.division === 'FCS' ? .8e6 : (TV[school.conference] || 3e6);
  // Dec 22 audit: FCS is its own world financially -- a 5-star FCS program is a giant
  // in FCS, not a big-FBS budget. Scale its booster/merch/ticket base to FCS reality.
  const dm = school.division === 'FCS' ? { boost: .12, merch: .15, ticket: .6 } : { boost: 1, merch: 1, ticket: 1 };
  return { ...school, stars: school.stars, hype: b.hype, prestige: school.stars * 15, brand: school.stars, boostBase: b.boost * dm.boost, ticket: Math.round(b.ticket * dm.ticket), merchBase: b.merch * dm.merch, tv,
    facilities: 30 + school.stars * 10, nil: startNil(school), cash: 0, history: [], staff: {}, seats: school.capacity };
}
// Attendance for one home game: winning fills the stadium, during the season and year to year.
// rec = home team's record going into the game {w, l}; opp = visiting program (stars, hype)
// Prices the AD sets (owner, Dec 12, 2026): tickets, a jersey (merch), concessions (spend per fan), parking.
// Each has a "fair" market price; going higher sells fewer, lower sells more.
const FAIR = p => ({ ticket: p.ticket, merch: 60 + p.stars * 12, conc: p.division === 'FCS' ? 6 : 9, park: p.division === 'FCS' ? 10 : 10 + p.stars * 4 });
const PR = p => { const f = FAIR(p), x = k => ((p.prices && p.prices[k]) || f[k]) / f[k];
  return { f, x, tDemand: clamp(1.35 - .35 * x('ticket'), .25, 1.18), /* Dec 28 anti-gouging */ conc: f.conc * x('conc') * clamp(1.8 - .8 * x('conc'), .15, 1.4),
    park: f.park * x('park') * clamp(1.5 - .5 * x('park'), .2, 1.3) / 2.8, merch: x('merch') * clamp(2.4 - 1.4 * x('merch'), .1, 1.6), ticket: f.ticket * x('ticket') }; };
// Fan mood (owner, Dec 12, 2026: "set your prices too high, fans get mad, especially if you're not winning"):
// how far tickets/parking/food/jerseys sit above fair, weighted by tickets, and much worse when losing.
function fanMood(p, w, l) {
  const pr = PR(p), over = Math.max(0, pr.x('ticket') * .6 + pr.x('park') * .1 + pr.x('conc') * .15 + pr.x('merch') * .15 - 1.1), g = w + l, pct = g ? w / g : .5;
  const anger = over * (pct < .5 ? 2.2 : pct < .67 ? 1.2 : .5) * 100;   // winners get away with more
  const score = Math.round(clamp(55 + (pct - .5) * 70 + (p.hype - 50) * .4 - anger, 0, 100));
  return { score, anger: Math.round(anger), txt: score >= 75 ? 'Fired up' : score >= 55 ? 'Happy' : score >= 40 ? 'Grumbling' : score >= 25 ? 'Angry' : 'Furious' };
}
// best price for each (tickets weigh lost concessions and parking from empty seats)
function recPrices(p, fill0) {
  const f = FAIR(p), r = {}, base = { ...(p.prices || {}) }, best = (k, xs, val) => { let b = 1, bv = -1; for (const x of xs) { const v = val(x); if (v > bv) { bv = v; b = x; } } return Math.round(f[k] * b); };
  const xs = Array.from({ length: 31 }, (_, i) => .5 + i * .05);
  r.conc = best('conc', xs, x => x * clamp(1.8 - .8 * x, .15, 1.4)); r.park = best('park', xs.filter(x => x <= 1.2), x => x * clamp(1.5 - .5 * x, .2, 1.3)); r.merch = best('merch', xs, x => x * clamp(2.4 - 1.4 * x, .1, 1.6));
  const per = PR({ ...p, prices: { ...base, conc: r.conc, park: r.park } });
  // Our pick must NEVER make fans mad (owner, Dec 24, 2026: he clicked "Use all
  // our picks" and fans got mad anyway). The old scan only priced anger in as a
  // revenue cost, so at high demand it happily recommended ~1.3x fair tickets
  // and crossed the anger line. Hard cap instead: the whole weighted price
  // index stays at/under 1.09 (anger starts at 1.10), so following the picks
  // keeps anger at zero at ANY record, winning or losing. The AD can still
  // price above it by hand and take the consequences -- the advice can't.
  const otherIdx = (r.park / f.park) * .1 + (r.conc / f.conc) * .15 + (r.merch / f.merch) * .15;
  const maxTicketX = (1.09 - otherIdx) / .6;
  r.ticket = best('ticket', xs.filter(x => x <= maxTicketX + 1e-9), x => Math.min(1, fill0 * clamp(1.35 - .35 * x, .25, 1.18)) * (f.ticket * x + per.conc + per.park));
  // rounding up to whole dollars can nudge the index back over the line
  // (that was the Fordham finance_test failure) -- walk it back down
  while (r.ticket > 1 && (r.ticket / f.ticket) * .6 + otherIdx > 1.09) r.ticket--;
  const now = PR(p);
  return { fair: f, rec: r, cur: { ticket: Math.round(now.ticket), merch: Math.round(f.merch * now.x('merch')), conc: +(f.conc * now.x('conc')).toFixed(2), park: Math.round(f.park * now.x('park')) } };
}
function gameAttendance(p, rec, opp, noise = true) {
  const games = rec.w + rec.l, pct = games ? rec.w / games : .5;
  // Demand is people who want in, measured against the ORIGINAL bowl (p.capacity).
  // Owner Dec 23, 2026: Oklahoma expanded 80,126 -> 95,126, 100% hype, home opener
  // vs UMass drew only ~80,060. Root cause was the old expansion penalty
  // (att * sqrt(capacity/seats)) shrinking every crowd back toward the old bowl,
  // plus hype weighing too little and a weak visitor weighing too much. A 100%-hype
  // major program fills at/near capacity even vs a weak Easy opponent (trims a
  // little, not 15k seats); low hype / losing / small programs still draw poorly.
  let demand = ({6:.97,5:.93,4:.85,3:.72,2:.58,1:.45}[p.stars]||.6) + (p.hype - 50) / 250  // name + buzz: 100 hype is a real sellout push
    + (pct - .5) * .55 * Math.min(1, games / 3) // this season: win and more people come
    + (rec.l === 0 && games >= 3 ? .06 : 0)   // still unbeaten
    + (games === 0 ? .03 : 0)                 // home opener excitement
    + (opp ? (opp.stars - 3) * .018 + (opp.hype - 50) / 1500 : 0) + gritLvl(p) * .015; // big-name visitor helps; cupcake trims a little
  demand = clamp((demand + (noise ? (R() - .5) * .05 : 0)) * PR(p).tDemand * (1 - Math.min(.45, fanMood(p, rec.w, rec.l).anger / 140)), /* Dec 28 */ .12, 1.18);
  const orig = p.capacity || p.seats, extra = Math.max(0, p.seats - orig);
  // Expansion still has diminishing returns -- new seats only fill when the buzz
  // is real (hype 100: ~all of them, 85: ~80%, 70: ~60%, 50: ~1/3, 30: almost
  // none), so building to 130k is not an infinite money printer. But demand over
  // 100% of the old bowl spills into the new seats instead of being thrown away.
  const extraRate = clamp((p.hype - 25) / 75, 0, 1);
  const att = orig * Math.min(demand, 1) + extra * extraRate * Math.min(demand, 1.05);
  return Math.min(p.seats, Math.round(att));
}
// Operating costs (Dec 22 audit): the old flat ~$25M ops let blue bloods bank
// ~$200M a year until money stopped mattering. Real big-program athletic
// departments spend most of what they take in -- support staff, recruiting
// operations, travel, scholarships, facilities upkeep, insurance, debt service.
// Ops now scale with division/conference/stars/facilities, so contenders still
// profit in good years but cannot snowball to a billion, and small/FCS budgets
// stay survivable.
function opsCost(p, income = 0) {
  const fcs = p.division === 'FCS';
  const base = fcs ? 4.6e6 + p.stars * .65e6 : 7e6 + p.stars * p.stars * .85e6;   // one FBS level: size (stars) sets the operation, not the conference
  const fac = p.facilities * (fcs ? 2e4 : 5e4);
  // the richer the program, the more it spends to stay rich: recruiting arms
  // race, support staff, facilities debt. Above a healthy threshold most of
  // every extra dollar gets spent -- that stops the snowball without
  // bankrupting a mid-tier program having a normal year.
  const over = fcs ? Math.max(0, income - 8e6) * .48 : Math.max(0, income - 35e6) * .55;
  return base + fac + over;
}
// a season's books. games: {home, wins, losses, playoffWins, inPlayoff, bowl}
function seasonBooks(p, s) {
  // s.att = list of real home-game attendances if the season was played; otherwise estimate from the record
  const att = s.att || Array.from({ length: s.home }, (_, i) => gameAttendance(p, { w: Math.round(s.wins * i / s.home), l: Math.round(s.losses * i / s.home) }, null, false));
  const fill = att.length ? att.reduce((a, b) => a + b, 0) / (p.seats * att.length) : 0;
  // Money that was actually banked game by game (gate, concessions, merch, NIL, salaries, ops)
  // wins over re-pricing the whole season at today's settings: otherwise an AD could sell cheap
  // all year to fill the stadium, then jack prices up before the books close and get paid 3x
  // for crowds that already came, or run a huge NIL all year and cut it to $0 before the books.
  const pr = PR(p), tickets = s.ticketRev != null ? s.ticketRev : att.reduce((a, b) => a + b, 0) * pr.ticket;
  const boost = (p.boostBase * (.6 + p.hype / 125) * (1 + (s.wins >= 10 ? .15 : 0))) * (.8 + (s.wins || 0) * .033);   // boosters give more during a winning year (FCS bases are FCS-scale: newProgram + load migration)
  const merch = s.merchRev != null ? s.merchRev : p.merchBase * (.5 + p.hype / 100) * pr.merch;
  // actual settlement passes s.postPay (conference-pool share, postPool above);
  // projections with no pool context fall back to what the team itself earned
  const post = s.postPay != null ? s.postPay : postEarned(p, s);
  const school = schoolSupport(p);
  // game day: concessions and parking per fan in the seats; sponsors pay more for winners and big names
  const fans = att.reduce((a, b) => a + b, 0), conc = s.concRev != null ? s.concRev : fans * (pr.conc + pr.park);
  const spons = sponsIncome(p, s.wins, fans);
  const income = tickets + p.tv * (p.tvMul || 1) + boost + merch + post + school + conc + spons;
  const salaries = s.salarySpend != null ? s.salarySpend : Object.values(p.staff).reduce((a, c) => a + (c ? c.salary : 0), 0);
  const ops = opsCost(p, income);   // formulaic, not AD-controlled: always recompute so accrued estimates true up at settlement (Dec 22 audit)
  const share = revShare(p, s.season || 1);                   // revenue sharing paid straight to players (House settlement), every FBS school, indexed 3%/yr
  const nil = s.nilSpend != null ? s.nilSpend : p.nil;
  const cap = payCap(p, s.season || 1);
  const capOver = Math.max(0, share + nil - cap);
  const taxRate = 1 + Math.min(3, p.capStreak || 0) * .5;   // owner Dec 19: repeat over-cap seasons escalate 1x, 1.5x, 2x, 2.5x
  const tax = capOver * taxRate;
  const spend = salaries + ops + share + nil + tax;
  return { fill, tickets, conc, spons, school, tv: p.tv * (p.tvMul || 1), boost, merch, post, postEarned: postEarned(p, s), income, salaries, ops, share, nil, cap, capOver, taxRate, tax, spend, net: income - spend };
}
// after the season: hype, boosters and program stars move with results.
// Momentum: two straight good years grow booster money and ticket prices for real, so a 2-3 star school can climb.
function endSeason(p, s, books) {
  const pct = s.wins / (s.wins + s.losses), good = pct >= .75 || s.inPlayoff;
  p.history.push({ w: s.wins, l: s.losses, po: s.inPlayoff, pw: s.playoffWins, net: books.net, tax: books.tax || 0, taxRate: books.taxRate || 1, s: s.season, cw: s.cw, cl: s.cl, cc: s.cc, nc: s.nc, bowl: s.bowl, bowlWin: s.bowlWin || 0, rank: s.rank, conf: s.conf });
  p.hype = clamp(p.hype * .55 + (pct * 100) * .45 + (s.inPlayoff ? 8 : 0) + s.playoffWins * 3, 5, 100);
  const streak = (() => { let n = 0; for (let i = p.history.length - 1; i >= 0; i--) { const h = p.history[i]; if (h.w / (h.w + h.l) >= .75 || h.po) n++; else break; } return n; })();
  const grow = good ? .07 + .035 * Math.min(streak - 1, 3) : pct < .4 ? -.07 : 0;  // Dec 22 audit: booster growth capped -- sustained winning still compounds, it just cannot run away
  const boostCap = p.division === 'FCS' ? .7e6 + p.stars * .85e6 : 10e6 + p.stars * 6e6;
  const merchCap = p.division === 'FCS' ? .3e6 + p.stars * .45e6 : 3e6 + p.stars * 1.9e6;
  const ticketCap = p.division === 'FCS' ? 55 : 140;
  p.boostBase = clamp(p.boostBase * (1 + grow), p.division === 'FCS' ? 1.5e5 : 3e5, boostCap);
  p.merchBase = clamp(p.merchBase * (1 + grow * .8), 8e4, merchCap);
  p.ticket = clamp(p.ticket * (1 + grow * .4), 10, ticketCap);
  { const m = fanMood(p, s.wins, s.losses); p.lastMood = m; if (m.anger > 5) { const hit = Math.min(15, m.anger / 4); p.hype = clamp(p.hype - hit, 5, 100); p.boostBase *= 1 - Math.min(.12, m.anger / 400); p.merchBase *= 1 - Math.min(.15, m.anger / 300); } }
  p.cash += books.net - ((p.paidRev || 0) - (p.paidSpend || 0));   // gate/merch already paid in during the season is not paid twice
  if (books.tax > 0) { const rep = p.capStreak || 0;   // repeat offender: it reflects on the program
    if (rep >= 1) { p.prestige = clamp(p.prestige - 2 * rep, 5, 100); p.hype = clamp(p.hype - 3 * rep, 5, 100); p.boostBase *= 1 - Math.min(.15, .05 * rep); }
    p.capStreak = rep + 1; } else p.capStreak = 0;
  if (p.cash < 0) {   // in the red: the bank charges interest, boosters lose faith, fans notice
    const interest = -p.cash * .08; p.cash -= interest; p.debtYears = (p.debtYears || 0) + 1;
    p.boostBase *= .9; p.hype = Math.max(5, p.hype - 4 * p.debtYears);
  } else p.debtYears = 0;
  // prestige: rolling, earned on the field; stars follow prestige
  p.brand = (p.brand || p.stars) * .9 + p.stars * .1;   // the name on the jersey changes slowly
  const grit = updateGrit(p, s);
  if (grit.lvl) p.hype = clamp(p.hype + grit.lvl * .8, 5, 100);   // the town believes a little more every year
  const X = pct * 45 + (s.inPlayoff ? 12 : 0) + s.playoffWins * 4 + p.facilities * .1 + p.brand * 4 + grit.lvl;
  p.prestige = clamp(p.prestige * .8 + X * .25, 5, 100);
  // stars from prestige: 1-4 come easily, 5 and 6 have to be earned
  const target = p.prestige < 22 ? 1 : p.prestige < 36 ? 2 : p.prestige < 50 ? 3 : p.prestige < 66 ? 4 : p.prestige < 84 ? 5 : 6;
  const h = p.history, last2 = h.slice(-2), last3 = h.slice(-3);
  const earned5 = last2.length === 2 && last2.every(x => x.w / (x.w + x.l) >= .75) && last2.some(x => x.po);   // two straight big years with a playoff trip
  const earned6 = last3.filter(x => x.po).length >= 2 && last3.some(x => (x.pw || 0) >= 2);               // keeps making the playoff and winning there
  // Dec 22 audit: two star systems (prestige here, starPts in league.js) must never
  // move a program twice in one season -- whoever moves first stamps the season.
  if (s.season != null && p.starMovedSeason === s.season) { /* already moved this year */ }
  else if (target > p.stars && (p.stars < 4 || (p.stars === 4 && earned5) || (p.stars === 5 && earned6))) { p.stars++; if (s.season != null) p.starMovedSeason = s.season; }
  else if (target < p.stars) { p.slide = (p.slide || 0) + 1; if (p.stars <= 4 || p.slide >= 2) { p.stars--; p.slide = 0; if (s.season != null) p.starMovedSeason = s.season; } }   // big programs only drop after two bad years
  else p.slide = 0;
  return { streak, grow, grit };
}
function hire(p, coach, years = 4) { coach.salary = coach.ask; coach.years = years; p.staff[coach.role] = coach; }
// Pay banked game-day money into cash as it happens: home gate + concessions/parking + merch
// in, that game day's share of NIL/salaries/ops out. The season books still settle the rest
// (TV, boosters, sponsors, playoff) at the end, minus what was already paid here.
function settleCash(p) {
  const rev = (p.ticketRev || 0) + (p.concRev || 0) + (p.merchRev || 0) + (p.otherRev || 0);
  const spend = (p.nilSpend || 0) + (p.salarySpend || 0) + (p.opsSpend || 0);
  const delta = (rev - (p.paidRev || 0)) - (spend - (p.paidSpend || 0));
  p.cash = (p.cash || 0) + delta; p.paidRev = rev; p.paidSpend = spend;
  return delta;
}
// TV, boosters, sponsors and university support, estimated at the current pace and paid
// in game-day slices so cash moves all season instead of one lump after the title game.
function otherIncome(p, wins) {
  const boost = (p.boostBase * (.6 + p.hype / 125) * (1 + (wins >= 10 ? .15 : 0))) * (.8 + (wins || 0) * .033);
  const spons = sponsIncome(p, wins);
  const school = schoolSupport(p);
  return p.tv * (p.tvMul || 1) + boost + spons + school;
}
// Player-pay salary cap (owner, Dec 16, 2026; flattened Dec 23 -- no Group of Five/Six,
// no power conferences, FBS is one level): one cap for every FBS school, grows 3% a
// season. $42M total = $20.5M revenue share + up to $21.5M NIL. FCS keeps its own cap.
function payCap(p, season = 1) { const base = p.division === 'FCS' ? 3.5e6 : 42e6;
  return Math.round(base * Math.pow(1.03, Math.max(0, season - 1))); }
function nilMax(p, season = 1) { return Math.max(0, payCap(p, season) - revShare(p, season)); }
module.exports = { opsCost, payCap, nilMax, revShare, sponsIncome, schoolSupport, settleCash, otherIncome, fanMood, recPrices, FAIR, PR, startNil, startCash, gameAttendance, ROLES, makeCoach, coachPool, askingSalary, staffBonus, newProgram, seasonBooks, endSeason, hire, setSeed, TV, BRAND_PTS, brandPts, repriceTv, tvKicker, postEarned, postPool, GRIT_NAMES, GRIT_PTS, GRIT_YEARS, gritLvl, updateGrit };
