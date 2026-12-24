// Rosters: individual players with positions, class year, star rating and an overall (40-99).
// Team position-group ratings are built from the depth chart starters, so a great QB or LT really matters.
'use strict';
const FIRST = ["Aaron", "Abdul", "Adrian", "Ahmad", "Alonzo", "Amari", "Andre", "Andrew", "Anthony", "Antonio", "Ashton", "Austin", "Avery", "Beau", "Ben", "Blake", "Bo", "Brady", "Brandon", "Braxton", "Brock", "Bryce", "Bryson", "Cade", "Caleb", "Cameron", "Carson", "Cedric", "Chase", "Chris", "Clayton", "Cody", "Colby", "Cole", "Connor", "Corey", "Dakota", "Damon", "Dante", "Darius", "Darnell", "DeAndre", "Demarcus", "Derek", "Desmond", "Devin", "Dillon", "Dominic", "Donovan", "Drew", "Dylan", "Easton", "Eli", "Elijah", "Emmanuel", "Eric", "Ethan", "Evan", "Gabe", "Garrett", "Gavin", "Grant", "Greg", "Hayden", "Hunter", "Ian", "Isaiah", "Jabari", "Jace", "Jackson", "Jake", "Jalen", "Jamal", "Jamar", "Jarrett", "Jason", "Javon", "Jaxon", "Jayden", "Jaylen", "Jeremiah", "Jermaine", "Jesse", "Joel", "Jonah", "Jordan", "Josiah", "Juwan", "Kade", "Kaleb", "Keenan", "Kendrick", "Keon", "Keshawn", "Kevin", "Kobe", "Kyler", "Lamar", "Lance", "Landon", "Levi", "Logan", "Luis", "Luke", "Malik", "Marcus", "Marquise", "Mason", "Mateo", "Max", "Micah", "Miles", "Nate", "Nick", "Noah", "Omar", "Owen", "Pierce", "Quincy", "Quinton", "Rashad", "Reggie", "Reid", "Roman", "Ronnie", "Ryan", "Sam", "Sean", "Shane", "Shawn", "Silas", "Spencer", "Stefon", "Tanner", "Tavion", "Teddy", "Terrell", "Travis", "Tre", "Trey", "Tristan", "Troy", "Ty", "Tyler", "Tyree", "Tyrell", "Vince", "Wade", "Wesley", "Will", "Xavier", "Zach", "Zeke", "Zion"];
const LAST = ["Adams", "Alexander", "Allen", "Anderson", "Armstrong", "Atkins", "Bailey", "Baker", "Banks", "Barnes", "Battle", "Baxter", "Bell", "Benson", "Blackwell", "Bolden", "Boyd", "Bradley", "Branch", "Bridges", "Brooks", "Brown", "Bryant", "Burke", "Butler", "Caldwell", "Campbell", "Cannon", "Carter", "Chambers", "Clark", "Cobb", "Coleman", "Collins", "Cooper", "Cox", "Crawford", "Crenshaw", "Cunningham", "Daniels", "Davis", "Dawson", "Dixon", "Douglas", "Dunn", "Edwards", "Ellis", "Evans", "Fields", "Fleming", "Fletcher", "Ford", "Foster", "Franklin", "Freeman", "Fuller", "Gaines", "Garrison", "Gibson", "Glover", "Gordon", "Graham", "Gray", "Green", "Griffin", "Hall", "Hamilton", "Hardy", "Harper", "Harris", "Hawkins", "Hayes", "Henderson", "Hill", "Holloway", "Holmes", "Howard", "Hudson", "Hughes", "Jackson", "James", "Jefferson", "Jenkins", "Johnson", "Jones", "Jordan", "Kelly", "Kimbrough", "King", "Knight", "Lawson", "Lee", "Lewis", "Lockett", "Lyons", "Marshall", "Martin", "Mason", "McCoy", "McDonald", "Meyer", "Miller", "Mitchell", "Moody", "Moore", "Morgan", "Morris", "Murphy", "Nelson", "Newton", "Norris", "Odom", "Owens", "Parker", "Patterson", "Payne", "Perry", "Phillips", "Porter", "Powell", "Price", "Pruitt", "Ramsey", "Reed", "Reynolds", "Richardson", "Rivera", "Robinson", "Ross", "Russell", "Sanders", "Scott", "Shaw", "Shelton", "Simmons", "Smith", "Snyder", "Stewart", "Stokes", "Sullivan", "Tatum", "Taylor", "Thomas", "Thompson", "Tucker", "Turner", "Vaughn", "Walker", "Wallace", "Ward", "Warren", "Washington", "Watkins", "Watson", "Webb", "Wells", "White", "Whitfield", "Wiggins", "Wilkins", "Williams", "Wilson", "Wright", "Young"];
// how many of each position a roster carries, and how many start
const POS = { QB: [4, 1, 'Two-minute assassin','Pocket magician','Film junkie','Captain material','Throws receivers open','Dual-threat nightmare'], RB: [5, 2, 'Vision like a chess master','Falls forward every time','Pass-protection rock','Cutback artist','Goal-line hammer'], WR: [9, 3, 'Toe-drag specialist','Red-zone magnet','Blocks like a tight end','Separation artist','Clutch on third down'], TE: [4, 1, 'Chain mover','Seam stretcher','Extra tackle in the run game','Red-zone mismatch'], OL: [15, 5, 'Nasty streak','Pulls like a guard should','Anchor against power','Finishes blocks','Line caller'], DE: [6, 2, 'Long arms, longer motor','Strip-sack artist','Sets a hard edge','Chases from behind'], DT: [6, 2, 'Two-gap wall','Quick off the ball','Clogs every lane','Pushes the pocket home'], LB: [9, 3, 'Tackling machine','Blitz timing','Covers backs out of the backfield','Film-room leader'], CB: [7, 3, 'Mirror feet','Press bully','Short memory','Turns his head and finds it'], S: [6, 2, 'Range for days','Box thumper','Disguises coverage','Special-teams demon'], K: [2, 1, 'Ice water in his veins','Touchback machine'], P: [2, 1, 'Coffin-corner artist','Hang-time king'] };
// star -> overall range for a freshman; players gain about 3-4 a year
const STAR_OVR = { 1: [47, 57], 2: [54, 63], 3: [60, 69], 4: [65, 74], 5: [70, 79] }; // Dec 22 audit: floor lifted, elite unchanged
const YEARS = ['FR', 'SO', 'JR', 'SR'];

function makePlayer(R, pos, stars, yr) {
  const [lo, hi] = STAR_OVR[stars];
  const ovr = Math.min(99, Math.round(lo + R() * (hi - lo) + yr * (3 + R() * 2)));
  const p = { name: FIRST[Math.floor(R() * FIRST.length)] + ' ' + LAST[Math.floor(R() * LAST.length)], pos, yr: YEARS[yr], stars, ovr, run: pos === 'QB' ? Math.round(ovr - 15 + R() * 25) : undefined, inj: 0 };
  if (pos === 'OL') p.spot = spotFor(p, R);
  return p;
}

// ---------- offensive line spots (owner, Dec 24, 2026) ----------
// No more generic OL: every lineman has a real spot -- LT, LG, C, RG, RT.
// pos stays 'OL' inside the engine (draft/portal/stats plumbing), spot is
// the truth everywhere a human looks. Natural spot comes off his body and
// ratings: pass-block feet to tackle (blindside LT first), road graders to
// guard, the line caller (awareness) to center. Playing out of spot costs
// overall -- a guard kicked to LT is a liability, a tackle sliding inside
// is fine, anybody but a natural center snapping costs the calls.
const OL_SPOTS = ['LT', 'LG', 'C', 'RG', 'RT'];
const OL_NAME = { LT: 'Left tackle', LG: 'Left guard', C: 'Center', RG: 'Right guard', RT: 'Right tackle' };
const SPOT_W = { LT: 1.15, LG: 1, C: 1.1, RG: 1, RT: 1.08 };   // blindside and the calls matter most
function spotScore(p, spot) {   // Dec 24 audit: profile scores (what makes him THIS spot, not just good) -- old formulas made every good lineman a LT/C, then RT; guards/RT were undraftable
  const a = attrs(p);
  return { LT: a.PBK * 1.5 + a.AGI + a.ACC - a.STR * .5, RT: a.PBK + a.RBK + a.STR * .5 - a.AGI * .5,
    LG: a.RBK * 1.5 + a.STR + a.AGI * .5 - a.PBK * .5, RG: a.RBK * 1.5 + a.STR * 1.2 - a.PBK * .5,
    C: a.AWR * 2 + a.RBK * .5 + a.PBK * .5 - a.STR * .5 }[spot];
}
const SPOT_SCALE = { LT: 3, RT: 2, LG: 2.5, RG: 2.2, C: 2.5 };
function spotFor(p, R) {   // a new lineman's natural spot, weighted like real classes (tackles first)
  if (R) { const x = R(); return x < .22 ? 'LT' : x < .44 ? 'RT' : x < .63 ? 'LG' : x < .82 ? 'RG' : 'C'; }
  return OL_SPOTS.slice().sort((a, b) => spotScore(p, b) / SPOT_SCALE[b] - spotScore(p, a) / SPOT_SCALE[a])[0];
}
const ADJ = { LT: ['LG'], LG: ['LT', 'C'], C: ['LG', 'RG'], RG: ['C', 'RT'], RT: ['RG'] };
function fitPen(p, spot) {   // overall points lost playing this spot instead of his own
  const nat = p.spot || spotFor(p); if (nat === spot) return 0;
  if (spot === 'C') return 4;                                  // snapping + making the calls is its own job
  if (nat === 'C') return spot === 'LT' || spot === 'RT' ? 5 : 2;
  const tack = s => s === 'LT' || s === 'RT';
  if (tack(nat) && tack(spot)) return 3;                       // flipping sides
  if (!tack(nat) && !tack(spot)) return 3;                     // guard to guard
  if (tack(nat)) return 2;                                     // tackle slides inside: fine
  return spot === 'LT' ? 6 : 5;                                // guard kicked outside: trouble, blindside worst
}
const effOvr = (p, spot) => p.ovr - fitPen(p, spot);
// assign a whole roster's linemen to spots, balanced ~3 deep each, best fits first
function assignSpots(roster) {
  const ol = roster.filter(p => p.pos === 'OL' && !p.spot);
  if (!ol.length) return;
  const quota = {}; OL_SPOTS.forEach(s => quota[s] = Math.ceil(roster.filter(p => p.pos === 'OL').length / 5));
  for (const p of roster) if (p.pos === 'OL' && p.spot) quota[p.spot]--;
  const pairs = [];   // Dec 24 audit: rank pairs by fit closeness only, never overall -- ovr-first filling gave the best linemen one spot and left LT/LG to the leftovers
  for (const p of ol) { const sc = OL_SPOTS.map(s => spotScore(p, s) / SPOT_SCALE[s]), best = Math.max(...sc);
    OL_SPOTS.forEach((s, i) => pairs.push([sc[i] - best, p, s])); }
  pairs.sort((a, b) => b[0] - a[0]);
  for (const [, p, s] of pairs) if (!p.spot && quota[s] > 0) { p.spot = s; quota[s]--; }
  for (const p of ol) if (!p.spot) p.spot = spotFor(p);
}
// the starting five, LT..RT: the AD's own five if he set them (t.oline names),
// holes (injury/redshirt) filled by the best fit left; otherwise staff picks
// the best-fitting five. Bench comes back too, best first.
function line(roster, oline) {
  const ok = roster.filter(p => p.pos === 'OL' && !p.inj && !p.rs && !p.noPost);
  const five = [null, null, null, null, null], used = new Set();
  if (oline) oline.forEach((nm, i) => { const p = ok.find(q => q.name === nm && !used.has(q)); if (p && i < 5) { five[i] = p; used.add(p); } });
  // staff fill: the best-fitting combination for the open spots (weighted --
  // blindside and center count most), searched over the top candidates
  const open = [0, 1, 2, 3, 4].filter(i => !five[i]);
  if (open.length) { const cand = ok.filter(p => !used.has(p)).sort((a, b) => b.ovr - a.ovr).slice(0, 10);
    // exact best five by DP over candidate subsets (Dec 24: the old permutation
    // search was ~30k combos per team; publish calls this for all 266 teams
    // and blew the edge worker's ~2s CPU -- DP is 5*32*10, same answer)
    let dp = new Map([[0, { score: 0, chosen: [] }]]);
    for (let k = 0; k < open.length; k++) { const nd = new Map(), spot = OL_SPOTS[open[k]], w = SPOT_W[spot];
      for (const [mask, v] of dp) for (let i = 0; i < cand.length; i++) { if (mask & (1 << i)) continue;
        const m2 = mask | (1 << i), sc = v.score + w * effOvr(cand[i], spot), cur = nd.get(m2);
        if (!cur || sc > cur.score) nd.set(m2, { score: sc, chosen: [...v.chosen, cand[i]] }); }
      dp = nd; }
    let best = null, bestScore = -1e9;
    for (const v of dp.values()) if (v.score > bestScore) { bestScore = v.score; best = v.chosen; }
    if (best) best.forEach((p, k) => { five[open[k]] = p; used.add(p); }); }
  const bench = ok.filter(p => !used.has(p)).sort((a, b) => ((a.ds ?? 1000) - (b.ds ?? 1000)) || b.ovr - a.ovr);
  return { five, bench };
}

// program stars (1-6) set the recruiting class mix
const MIX = { 1: [.35, .45, .2, 0, 0], 2: [.15, .45, .35, .05, 0], 3: [.03, .3, .5, .16, .01], 4: [0, .12, .5, .33, .05], 5: [0, .04, .36, .48, .12], 6: [0, .01, .2, .54, .25] };
function makeRoster(R, programStars) {
  const roster = [], mix = MIX[programStars];
  for (const pos in POS) for (let i = 0; i < POS[pos][0]; i++) {
    let x = R(), s = 1; for (let k = 0; k < 5; k++) { if (x < mix[k]) { s = k + 1; break; } x -= mix[k]; }
    roster.push(makePlayer(R, pos, s, Math.floor(R() * 4)));
  }
  for (const p of roster) if (p.pos === 'OL') delete p.spot;   // fresh roster: assign balanced by fit, not by dice
  assignSpots(roster);
  return roster;
}

// depth chart = healthy players, in the AD's own order where he set one (p.ds), otherwise by overall
function depth(roster, team) {
  const d = {}; for (const pos in POS) d[pos] = roster.filter((p) => p.pos === pos && !p.inj && !p.rs && !p.noPost).sort((a, b) => ((a.ds ?? 1000) - (b.ds ?? 1000)) || b.ovr - a.ovr);
  const L = line(roster, team && team.oline);   // OL depth = the five spots LT..RT, then the bench (next man up)
  d.OL = [...L.five.filter(Boolean), ...L.bench]; d._line = L;
  // emergency depth (owner, Dec 24): an ATH buried elsewhere is the next man
  // up at a thin spot -- two QBs and no QB recruit, the athlete takes snaps
  // before a 40-overall nobody does. Only when the room can't field starters.
  for (const pos in POS) { if (pos === 'OL' || d[pos].length >= POS[pos][1]) continue;
    const emg = roster.filter(p => p.ath && p.pos !== pos && !p.inj && !p.rs && !p.noPost)
      .sort((a, b) => ((b.fits || []).includes(pos) - (a.fits || []).includes(pos)) || projOvr(b, pos) - projOvr(a, pos));
    for (const p of emg) { if (d[pos].length >= POS[pos][1]) break; d[pos].push(p); } }
  return d;
}

// ---------- attributes (like the console games): what makes up a player's overall ----------
const ATTR = ['SPD', 'STR', 'AGI', 'ACC', 'AWR', 'THP', 'THA', 'CAR', 'CTH', 'RTE', 'BTK', 'RBK', 'PBK', 'TAK', 'PRS', 'COV', 'HIT', 'KPW', 'KAC'];
// weights: the attributes that make up the overall at each position
const W = {
  QB: { THP: 3, THA: 4, AWR: 3, SPD: 1 }, RB: { SPD: 3, ACC: 2, AGI: 2, CAR: 2, BTK: 2, CTH: 1 }, WR: { SPD: 3, CTH: 3, RTE: 3, ACC: 2, AGI: 1 },
  TE: { CTH: 2, RBK: 2, STR: 2, RTE: 1, SPD: 1 }, OL: { RBK: 3, PBK: 3, STR: 3, AWR: 1 }, DE: { PRS: 3, SPD: 2, ACC: 2, STR: 2, TAK: 1 }, DT: { STR: 3, PRS: 2, TAK: 2, AWR: 1 },
  LB: { TAK: 3, AWR: 2, SPD: 2, HIT: 2, COV: 1, PRS: 1 }, CB: { COV: 3, SPD: 3, AGI: 2, ACC: 2, CTH: 1 }, S: { COV: 2, TAK: 2, HIT: 2, SPD: 2, AWR: 2 }, K: { KPW: 3, KAC: 3 }, P: { KPW: 3, KAC: 3 } };
// body type: how the other physical numbers sit next to the overall
const BODY = { QB: { STR: -10, AGI: -4, ACC: -3 }, RB: { STR: -4, AWR: -4 }, WR: { STR: -12, AWR: -4 }, TE: { AGI: -8, ACC: -6, AWR: -3 }, OL: { SPD: -28, AGI: -20, ACC: -16 },
  DE: { AGI: -6, AWR: -5 }, DT: { SPD: -18, AGI: -14, ACC: -10, AWR: -4 }, LB: { STR: -2, AGI: -4, ACC: -2 }, CB: { STR: -16, AWR: -3 }, S: { STR: -8 }, K: { SPD: -25, STR: -25, AGI: -20, ACC: -20, AWR: -5 }, P: { SPD: -25, STR: -25, AGI: -20, ACC: -20, AWR: -5 } };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; };
// each player keeps his own profile (offsets from his overall); the weighted ones average out to the overall itself
function profile(p) {
  const r = hash(p.name + p.pos + p.stars), w = W[p.pos], o = {};
  for (const k of ATTR) o[k] = w[k] ? Math.round((r() - .5) * 16) : k in (BODY[p.pos] || {}) ? BODY[p.pos][k] + Math.round((r() - .5) * 10) : ['SPD', 'STR', 'AGI', 'ACC', 'AWR'].includes(k) ? Math.round((r() - .5) * 12) - 3 : -38 + Math.round((r() - .5) * 16);
  let sw = 0, sm = 0; for (const k in w) { sw += w[k]; sm += w[k] * o[k]; } const shift = Math.round(sm / sw); for (const k in w) o[k] -= shift;
  return o;
}
function attrs(p) { const o = profile(p), a = {}; for (const k of ATTR) a[k] = Math.max(15, Math.min(99, p.ovr + o[k])); return a; }
const avg = (a, n) => { const s = a.slice(0, n); return s.length ? s.reduce((t, p) => t + p.ovr, 0) / s.length : 40; };
// ---------- athletes & position changes (owner, Dec 24, 2026) ----------
// An ATH is a kid who could play two or three spots. Any player can change
// positions -- his ratings travel with him, so the projection is honest --
// but learning a new job costs overall: ATHs convert cheap (-2), a normal
// move costs -4, and the first season there he is still learning.
function projOvr(p, pos) {
  if (pos === p.pos) return p.ovr;
  const a = attrs(p), w = W[pos]; if (!w) return 40;
  let sw = 0, sm = 0; for (const k in w) { sw += w[k]; sm += w[k] * a[k]; }
  const pr = Math.round(sm / sw);
  return p.ath && p.fits && p.fits.includes(pos) ? Math.max(pr, p.ovr - 6) : pr;   // Dec 24 audit: an ATH's projected fits are real fits, not -12
}
function fits(p) {   // projected overall at every other spot, best first
  return Object.keys(POS).filter(pos => pos !== p.pos && pos !== 'K' && pos !== 'P')
    .map(pos => ({ pos, ovr: projOvr(p, pos) })).sort((a, b) => b.ovr - a.ovr);
}
function convert(p, to) {
  if (!POS[to] || to === p.pos) return null;
  const pen = p.ath ? 2 : 4;
  const from = p.pos, ovr = Math.max(40, projOvr(p, to) - pen);
  p.pos = to; p.ovr = ovr; p.conv = 1; delete p.ds;
  if (to === 'OL') p.spot = spotFor(p); else delete p.spot;
  if (to === 'QB' && p.run == null) p.run = Math.max(40, ovr - 18);
  return { from, to, ovr, pen };
}
// team ratings the game engine uses, from the starters (the top starter counts a bit more at skill spots)
function ratings(roster, team) {
  const d = depth(roster, team);
  return {
    qb: d.QB[0] ? (d.QB[0].pos === 'QB' ? d.QB[0].ovr : Math.max(40, projOvr(d.QB[0], 'QB') - 6)) : 40, qbRun: d.QB[0] ? (d.QB[0].run ?? 55) : 40,
    rb: d.RB[0] ? d.RB[0].ovr * .75 + avg(d.RB, 2) * .25 : 40,
    wr: avg(d.WR, 3) * .75 + (d.TE[0] ? d.TE[0].ovr : 40) * .25,
    ol: (() => { const f = d._line.five; let sw = 0, sm = 0; f.forEach((p, i) => { const w = SPOT_W[OL_SPOTS[i]]; sw += w; sm += w * (p ? effOvr(p, OL_SPOTS[i]) : 40); }); return sw ? sm / sw : 40; })(), dl: avg([...d.DE.slice(0, 2), ...d.DT.slice(0, 2)], 4), lb: avg(d.LB, 3), db: avg([...d.CB.slice(0, 3), ...d.S.slice(0, 2)], 5), k: d.K[0] ? d.K[0].ovr : 40,
  };
}
function returner(roster, pick) {
  const ok = roster.filter(p => !p.inj && ['RB', 'WR', 'CB', 'S'].includes(p.pos));
  return (pick && ok.find(p => p.name === pick)) || ok.sort((a, b) => attrs(b).SPD - attrs(a).SPD)[0] || null;
}
module.exports = { returner, makeRoster, makePlayer, depth, ratings, POS, ATTR, W, attrs, traits, OL_SPOTS, OL_NAME, SPOT_W, spotFor, spotScore, fitPen, effOvr, assignSpots, line, projOvr, fits, convert };

// ---------- intangibles: pros & cons (owner, Dec 16, 2026) ----------
// Deep but not too deep: every player has 2 pros and 1 con (elite 3 pros, raw kids 2 cons),
// drawn from his position and his best/worst attributes, plus one personality intangible.
// A few actually bite: Gym rat develops faster, Raw has more ceiling, Injury prone /
// Workhorse change injury odds, Hot head risks discipline trouble, Leader lifts teammates' growth.
const PRO = { QB: ['Cannon arm', 'Ice in his veins', 'Sees the whole field', 'Quick release'], RB: ['Home-run speed', 'Breaks tackles', 'Never fumbles', 'Great hands'], WR: ['Burner', 'Wins jump balls', 'Crisp routes', 'Yards after catch'], TE: ['Matchup nightmare', 'Road grader', 'Soft hands'], OL: ['Stone wall', 'Road grader', 'Never misses a call'], DE: ['Explosive first step', 'Bends the edge', 'Relentless motor'], DT: ['Immovable', 'Collapses the pocket', 'Eats double teams'], LB: ['Sideline to sideline', 'Thumper', 'Quarterback of the defense'], CB: ['Lockdown', 'Ball hawk', 'Sticky in man'], S: ['Center fielder', 'Enforcer', 'Always around the ball'], K: ['Big leg', 'Automatic inside 40'], P: ['Booming leg', 'Pins them deep'] };
const CON = { QB: ['Holds the ball too long', 'Forces throws', 'Shaky under pressure'], RB: ['Fumbles in traffic', 'Dances too much', 'Liability in protection'], WR: ['Drops the easy ones', 'Rounds his routes', 'Shies from contact'], TE: ['Blocking is a rumor', 'Slow out of breaks'], OL: ['False-start prone', 'Struggles with speed', 'Gets bull-rushed'], DE: ['Disappears for stretches', 'Undisciplined vs the run'], DT: ['Plays too high', 'Wears down late'], LB: ['Bites on play-action', 'Lost in coverage'], CB: ['Gambler — gets burned', 'Flag magnet', 'Won\'t tackle'], S: ['Takes bad angles', 'Late over the top'], K: ['Shaky from deep'], P: ['Outkicks his coverage'] };
const MIND = [['Leader', 1], ['Clutch', 1], ['Gym rat', 1], ['Workhorse', 1], ['Fan favorite', 1], ['Polished', 1], ['Student of the game', 1], ['Tough as nails', 1], ['Team-first', 1], ['Chip on his shoulder', 1], ['Coachable', 1], ['Calm under fire', 1], ['Sets the tone', 1], ['Never takes a play off', 1], ['Community guy', 1], ['Late bloomer', 1], ['Raw', 0], ['Quiet', 0], ['Injury prone', -1], ['Hot head', -1], ['Inconsistent', -1]];
function traits(p) {
  const r = hash(p.name + p.pos + 'traits'), pick = (arr, n) => { const c = [...arr], o = []; while (o.length < n && c.length) o.push(c.splice(Math.floor(r() * c.length), 1)[0]); return o; };
  const pros = pick(PRO[p.pos] || PRO.WR, p.ovr >= 88 ? 3 : 2);
  const cons = pick(CON[p.pos] || CON.WR, p.ovr < 62 ? 2 : 1);
  const mind = MIND[Math.floor(r() * MIND.length)];
  if (mind[1] > 0) pros.push(mind[0]); else if (mind[1] < 0) cons.push(mind[0]); else (r() < .5 ? pros : cons).push(mind[0]);
  return { pros, cons, mind: mind[0] };
}
