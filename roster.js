// Rosters: individual players with positions, class year, star rating and an overall (40-99).
// Team position-group ratings are built from the depth chart starters, so a great QB or LT really matters.
'use strict';
const FIRST = ['Jaylen','Marcus','Tyler','Devin','Caleb','Jalen','Brandon','Isaiah','Trey','Cole','Mason','Elijah','Darius','Logan','Xavier','Bryce','Malik','Cameron','Zion','Hunter','Jordan','Tre','Kendrick','Drew','Garrett','Jace','Quinton','Dante','Reggie','Colby','Andre','Micah','Silas','Nate','Josiah','Kobe','Landon','Terrell','Ty','Ronnie'];
const LAST = ['Williams','Johnson','Carter','Mitchell','Brooks','Hayes','Reed','Coleman','Bryant','Harris','Sanders','Foster','Walker','Price','Jenkins','Barnes','Henderson','Simmons','Bell','Gray','Wallace','Parker','Turner','Hughes','Ellis','Graham','Holloway','McCoy','Dawson','Patterson','Shaw','Moody','Lockett','Pruitt','Crenshaw','Kimbrough','Tatum','Odom','Whitfield','Benson'];
// how many of each position a roster carries, and how many start
const POS = { QB: [4, 1], RB: [5, 2], WR: [9, 3], TE: [4, 1], OL: [15, 5], DL: [12, 4], LB: [9, 3], DB: [13, 5], K: [2, 1], P: [2, 1] };
// star -> overall range for a freshman; players gain about 3-4 a year
const STAR_OVR = { 1: [45, 55], 2: [52, 61], 3: [58, 67], 4: [64, 73], 5: [70, 79] };
const YEARS = ['FR', 'SO', 'JR', 'SR'];

function makePlayer(R, pos, stars, yr) {
  const [lo, hi] = STAR_OVR[stars];
  const ovr = Math.min(99, Math.round(lo + R() * (hi - lo) + yr * (3 + R() * 2)));
  return { name: FIRST[Math.floor(R() * FIRST.length)] + ' ' + LAST[Math.floor(R() * LAST.length)], pos, yr: YEARS[yr], stars, ovr, run: pos === 'QB' ? Math.round(ovr - 15 + R() * 25) : undefined, inj: 0 };
}

// program stars (1-6) set the recruiting class mix
const MIX = { 1: [.35, .45, .2, 0, 0], 2: [.15, .45, .35, .05, 0], 3: [.03, .3, .5, .16, .01], 4: [0, .12, .5, .33, .05], 5: [0, .04, .36, .48, .12], 6: [0, .01, .2, .54, .25] };
function makeRoster(R, programStars) {
  const roster = [], mix = MIX[programStars];
  for (const pos in POS) for (let i = 0; i < POS[pos][0]; i++) {
    let x = R(), s = 1; for (let k = 0; k < 5; k++) { if (x < mix[k]) { s = k + 1; break; } x -= mix[k]; }
    roster.push(makePlayer(R, pos, s, Math.floor(R() * 4)));
  }
  return roster;
}

// depth chart = healthy players by overall
function depth(roster) {
  const d = {}; for (const pos in POS) d[pos] = roster.filter((p) => p.pos === pos && !p.inj).sort((a, b) => b.ovr - a.ovr);
  return d;
}
const avg = (a, n) => { const s = a.slice(0, n); return s.length ? s.reduce((t, p) => t + p.ovr, 0) / s.length : 40; };
// team ratings the game engine uses, from the starters (the top starter counts a bit more at skill spots)
function ratings(roster) {
  const d = depth(roster);
  return {
    qb: d.QB[0] ? d.QB[0].ovr : 40, qbRun: d.QB[0] ? d.QB[0].run : 40,
    rb: d.RB[0] ? d.RB[0].ovr * .75 + avg(d.RB, 2) * .25 : 40,
    wr: avg(d.WR, 3) * .75 + (d.TE[0] ? d.TE[0].ovr : 40) * .25,
    ol: avg(d.OL, 5), dl: avg(d.DL, 4), lb: avg(d.LB, 3), db: avg(d.DB, 5), k: d.K[0] ? d.K[0].ovr : 40,
  };
}
module.exports = { makeRoster, depth, ratings, POS };
