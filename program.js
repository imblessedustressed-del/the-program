// The Program: coaches, budget and program growth
const { R, setSeed } = (() => { let s = 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; return { R, setSeed: v => { s = v } }; })();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const FIRST = ['Mike','Steve','Dan','Bill','Mark','Kirk','Brian','Jim','Ron','Kevin','Gary','Tom','Lane','Ryan','Matt','Chris','Jeff','Scott','Greg','Pat','Rich','Butch','Dabo','Kalen','Curt','Shane','Jamey','Sonny','Willie','Deion','Brent','Hugh','Les','Gus','Jerry','Bobby','Frank','Rick','Joe','Tony'];
const LAST = ['Haskins','Pruett','Lockhart','Callahan','McGraw','Whitaker','Bannister','Corley','Hollis','Stanfield','Rourke','Grissom','Talbot','Fennell','Kessler','Dorsey','Ingram','Lyle','Montero','Brantley','Ashford','Beckett','Crowder','Dempsey','Ellison','Fairchild','Gentry','Hammond','Jarrett','Kincaid','Langford','Merritt','Nance','Overton','Prather','Quarles','Radford','Sheppard','Tillman','Underwood'];
const OFFS = ['Air Raid','Spread RPO','Pro Style','West Coast','Pistol Power','Run and Shoot','Wing-T','Triple Option'];
const DEFS = ['4-3','3-4','4-2-5','3-3-5','Tampa 2','3-2-6','Cover 3','Multiple'];
const pick = a => a[Math.floor(R() * a.length)];
const ROLES = { HC: 'Head Coach', OC: 'Offensive Coordinator', DC: 'Defensive Coordinator', RC: 'Recruiting Coordinator', SC: 'Strength Coach' };

// Coach: overall 40-99; salaries follow the real market (2025: top HCs ~$10-13M, top coordinators ~$2-3M)
function makeCoach(role, level = 60 + (R() - .5) * 40) {
  const ovr = Math.round(clamp(level, 35, 99));
  const sub = () => Math.round(clamp(ovr + (R() - .5) * 20, 30, 99));
  const c = { name: pick(FIRST) + ' ' + pick(LAST), role, ovr, age: Math.round(34 + R() * 30), recruit: sub(), develop: sub(), calls: sub(), years: 0 };
  if (role === 'HC' || role === 'OC') c.off = pick(OFFS);
  if (role === 'HC' || role === 'DC') c.def = pick(DEFS);
  c.ask = askingSalary(c); return c;
}
function askingSalary(c) { // $ per year
  const top = { HC: 12e6, OC: 2.6e6, DC: 2.4e6, RC: .9e6, SC: 1e6 }[c.role], low = { HC: 2.5e5, OC: 9e4, DC: 9e4, RC: 6e4, SC: 5e4 }[c.role];
  return Math.round((low + (top - low) * Math.pow((c.ovr - 35) / 64, 2.6)) / 1e4) * 1e4;
}
function coachPool(n = 120) { const p = []; for (const r of Object.keys(ROLES)) for (let i = 0; i < n; i++) p.push(makeCoach(r)); return p; }
// staff effect on game ratings (added to the team's position ratings): ~±3 for great/poor staffs
function staffBonus(st) {
  const e = c => c ? (c.calls - 65) / 12 : -1;
  return { off: clamp(e(st.OC) * .7 + e(st.HC) * .3, -3, 3), def: clamp(e(st.DC) * .7 + e(st.HC) * .3, -3, 3) };
}

// ---------- money ----------
// Conference TV / media per school per year (approx. real 2025-26 distributions)
const TV = { 'SEC': 72e6, 'Big Ten': 75e6, 'ACC': 44e6, 'Big 12': 32e6, 'Pac-12': 12e6, 'American': 7e6, 'Mountain West': 6e6, 'Sun Belt': 4e6, 'MAC': 3e6, 'CUSA': 2.5e6, 'Independent': 6e6 };
const P4 = new Set(['SEC', 'Big Ten', 'ACC', 'Big 12']);
// starting football budget picture by program stars (real-world ballpark: blue bloods ~$150-200M football revenue, G5 ~$15-30M, FCS ~$3-8M)
const BASE = { // avg ticket $, booster $/yr, merch $/yr, starting hype 0-100
  6: { ticket: 95, boost: 45e6, merch: 14e6, hype: 85 },
  5: { ticket: 75, boost: 28e6, merch: 8e6, hype: 72 },
  4: { ticket: 55, boost: 15e6, merch: 4e6, hype: 60 },
  3: { ticket: 38, boost: 6e6, merch: 1.5e6, hype: 50 },
  2: { ticket: 25, boost: 2.5e6, merch: .6e6, hype: 42 },
  1: { ticket: 15, boost: .8e6, merch: .2e6, hype: 35 },
};
// NIL collective to start, roughly what real programs spend: blue bloods ~$20M, G5 $1-3M, FCS a few hundred thousand
function startNil(s) { return s.division === 'FCS' ? 1e5 + s.stars * 1e5 : ({ 6: 20e6, 5: 14e6, 4: 8e6, 3: 3e6, 2: 1.2e6, 1: 4e5 })[s.stars]; }
// starting bank account: about a quarter of a normal year's income, once the staff is hired
function startCash(p) { return Math.round(seasonBooks(p, { home: 6, wins: 6, losses: 6, playoffWins: 0 }).income * .25 / 1e5) * 1e5; }
function newProgram(school) {
  const b = BASE[school.stars], tv = school.division === 'FCS' ? .8e6 : (school.school === 'Notre Dame' ? 25e6 : TV[school.conference] || 3e6);
  return { ...school, stars: school.stars, hype: b.hype, prestige: school.stars * 15, brand: school.stars, boostBase: b.boost, ticket: b.ticket, merchBase: b.merch, tv,
    facilities: 30 + school.stars * 10, nil: startNil(school), cash: 0, history: [], staff: {}, seats: school.capacity };
}
// Attendance for one home game: winning fills the stadium, during the season and year to year.
// rec = home team's record going into the game {w, l}; opp = visiting program (stars, hype)
function gameAttendance(p, rec, opp) {
  const games = rec.w + rec.l, pct = games ? rec.w / games : .5;
  let fill = .42 + p.hype / 200               // last year's buzz and the program's name
    + (pct - .5) * .55 * Math.min(1, games / 3) // this season: win and more people come
    + (rec.l === 0 && games >= 3 ? .06 : 0)   // still unbeaten
    + (opp ? (opp.stars - 3) * .03 + (opp.hype - 50) / 1000 : 0); // big-name visitor
  fill = clamp(fill + (R() - .5) * .06, .25, 1);
  return Math.round(p.seats * fill);
}
// a season's books. games: {home, wins, losses, playoffWins, inPlayoff, bowl}
function seasonBooks(p, s) {
  // s.att = list of real home-game attendances if the season was played; otherwise estimate from the record
  const att = s.att || Array.from({ length: s.home }, (_, i) => gameAttendance(p, { w: Math.round(s.wins * i / s.home), l: Math.round(s.losses * i / s.home) }, null));
  const fill = att.reduce((a, b) => a + b, 0) / (p.seats * att.length);
  const tickets = att.reduce((a, b) => a + b, 0) * p.ticket;
  const boost = (p.boostBase * (.6 + p.hype / 125) * (1 + (s.wins >= 10 ? .15 : 0))) * (.8 + (s.wins || 0) * .033);   // boosters give more during a winning year
  const merch = p.merchBase * (.5 + p.hype / 100);
  const post = (s.inPlayoff ? 4e6 + s.playoffWins * 4e6 : 0) + (s.bowl ? 1.5e6 : 0);
  // university support (student fees / school money): real G5 and FCS football runs on it; P4 mostly doesn't
  const school = P4.has(p.conference) ? 0 : p.division === 'FCS' ? 6.5e6 : 7e6;
  // game day: concessions and parking per fan in the seats; sponsors pay more for winners and big names
  const fans = att.reduce((a, b) => a + b, 0), conc = fans * (p.division === 'FCS' ? 9 : 14);
  const spons = (6e5 + p.stars * 1.2e6) * (.55 + p.hype / 110) * (1 + ((s.wins || 0) - 6) * .07);
  const income = tickets + p.tv + boost + merch + post + school + conc + spons;
  const salaries = Object.values(p.staff).reduce((a, c) => a + (c ? c.salary : 0), 0);
  const ops = 3e6 + p.stars * 2.5e6 + p.facilities * 0.8e5;           // travel, support staff, scholarships, upkeep
  const share = P4.has(p.conference) ? 20.5e6 : 0;                   // revenue sharing paid straight to players (House settlement)
  const spend = salaries + ops + share + p.nil;
  return { fill, tickets, conc, spons, school, tv: p.tv, boost, merch, post, income, salaries, ops, share, nil: p.nil, spend, net: income - spend };
}
// after the season: hype, boosters and program stars move with results.
// Momentum: two straight good years grow booster money and ticket prices for real, so a 2-3 star school can climb.
function endSeason(p, s, books) {
  const pct = s.wins / (s.wins + s.losses), good = pct >= .75 || s.inPlayoff;
  p.history.push({ w: s.wins, l: s.losses, po: s.inPlayoff, pw: s.playoffWins, net: books.net, s: s.season, cw: s.cw, cl: s.cl, cc: s.cc, nc: s.nc, bowl: s.bowl, rank: s.rank, conf: s.conf });
  p.hype = clamp(p.hype * .55 + (pct * 100) * .45 + (s.inPlayoff ? 8 : 0) + s.playoffWins * 3, 5, 100);
  const streak = (() => { let n = 0; for (let i = p.history.length - 1; i >= 0; i--) { const h = p.history[i]; if (h.w / (h.w + h.l) >= .75 || h.po) n++; else break; } return n; })();
  const grow = good ? .18 + .12 * Math.min(streak - 1, 3) : pct < .4 ? -.08 : 0;  // 12% after one good year, 22% after two, up to 42%
  p.boostBase = clamp(p.boostBase * (1 + grow), 3e5, 55e6);
  p.merchBase = clamp(p.merchBase * (1 + grow * .8), 1e5, 18e6);
  p.ticket = clamp(p.ticket * (1 + grow * .4), 10, 140);
  p.cash += books.net;
  if (p.cash < 0) {   // in the red: the bank charges interest, boosters lose faith, fans notice
    const interest = -p.cash * .08; p.cash -= interest; p.debtYears = (p.debtYears || 0) + 1;
    p.boostBase *= .9; p.hype = Math.max(5, p.hype - 4 * p.debtYears);
  } else p.debtYears = 0;
  // prestige: rolling, earned on the field; stars follow prestige
  p.brand = (p.brand || p.stars) * .9 + p.stars * .1;   // the name on the jersey changes slowly
  const X = pct * 45 + (s.inPlayoff ? 12 : 0) + s.playoffWins * 4 + p.facilities * .1 + p.brand * 4;
  p.prestige = clamp(p.prestige * .8 + X * .25, 5, 100);
  // stars from prestige: 1-4 come easily, 5 and 6 have to be earned
  const target = p.prestige < 22 ? 1 : p.prestige < 36 ? 2 : p.prestige < 50 ? 3 : p.prestige < 66 ? 4 : p.prestige < 84 ? 5 : 6;
  const h = p.history, last2 = h.slice(-2), last3 = h.slice(-3);
  const earned5 = last2.length === 2 && last2.every(x => x.w / (x.w + x.l) >= .75) && last2.some(x => x.po);   // two straight big years with a playoff trip
  const earned6 = last3.filter(x => x.po).length >= 2 && last3.some(x => (x.pw || 0) >= 2);               // keeps making the playoff and winning there
  if (target > p.stars && (p.stars < 4 || (p.stars === 4 && earned5) || (p.stars === 5 && earned6))) p.stars++;
  else if (target < p.stars) { p.slide = (p.slide || 0) + 1; if (p.stars <= 4 || p.slide >= 2) { p.stars--; p.slide = 0; } }   // big programs only drop after two bad years
  else p.slide = 0;
  return { streak, grow };
}
function hire(p, coach, years = 4) { coach.salary = coach.ask; coach.years = years; p.staff[coach.role] = coach; }
module.exports = { startNil, startCash, gameAttendance, ROLES, makeCoach, coachPool, askingSalary, staffBonus, newProgram, seasonBooks, endSeason, hire, setSeed, TV };
