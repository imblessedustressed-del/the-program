// Finance / prices / program-decisions regression checks (node finance_test.js)
'use strict';
const assert = require('assert');
const P = require('./program'), EV = require('./events'), LG = require('./league'), schools = require('./data/schools.json');
const mk = name => { const s = schools.find(x => x.school === name), p = P.newProgram(s); p.name = s.school;
  p.staff = { HC: { salary: 1e6 }, OC: { salary: 5e5 }, DC: { salary: 5e5 }, RC: { salary: 2e5 }, SC: { salary: 2e5 } };
  p.cash = P.startCash(p); p.roster = []; return p; };

// books use banked money, not today's prices/NIL re-applied to the whole season
{ const p = mk('Iowa'), att = Array(6).fill(50000);
  const banked = P.seasonBooks(p, { home: 6, att, wins: 6, losses: 6, ticketRev: 6e6, concRev: 3e6, merchRev: 2e6, nilSpend: 8e6, salarySpend: 2.4e6, opsSpend: 20e6 });
  const f = P.FAIR(p); p.prices = { ticket: f.ticket * 3, merch: f.merch * 3, conc: f.conc * 3, park: f.park * 3 }; p.nil = 0;
  const after = P.seasonBooks(p, { home: 6, att, wins: 6, losses: 6, ticketRev: 6e6, concRev: 3e6, merchRev: 2e6, nilSpend: 8e6, salarySpend: 2.4e6, opsSpend: 20e6 });
  assert.strictEqual(after.tickets, banked.tickets); assert.strictEqual(after.conc, banked.conc);
  assert.strictEqual(after.merch, banked.merch); assert.strictEqual(after.nil, 8e6);
  assert.strictEqual(P.seasonBooks(p, { home: 0, wins: 6, losses: 6 }).fill, 0); }

// our price picks do not anger fans -- every school, every demand level,
// winning, .500 or losing (owner Dec 24: "Use all our picks" made fans mad;
// the old scan priced anger in instead of avoiding it, and dollar rounding
// pushed small schools like Fordham over the line)
for (const s of schools) for (const fill of [.42, .65, .92, 1.2]) {
  const p = mk(s.school), r = P.recPrices(p, fill); p.prices = { ...r.rec };
  for (const [w, l] of [[3, 0], [6, 6], [2, 6]])
    assert.strictEqual(P.fanMood(p, w, l).anger, 0, s.school + ' fill ' + fill + ' picks anger fans: ' + JSON.stringify(r.rec));
  // fair prices themselves never anger either
  p.prices = null; assert.strictEqual(P.fanMood(p, 2, 6).anger, 0, s.school + ' fair prices anger fans');
}

// decisions: no spending cash you do not have, no repeat exploits
{ const p = mk('North Dakota State'); p.cash = 1e6; const L = { season: 1, round: 0, schedule: [[ [p, mk('Iowa')] ]], teams: [p] }; p.i = 0;
  assert.match(EV.apply(L, p, { kind: 'stadium', seats: 15000 }), /not enough cash/); assert.strictEqual(p.cash, 1e6);
  p.cash = 20e6;
  EV.apply(L, p, { kind: 'bagman', amount: 5e6 }); assert.match(EV.apply(L, p, { kind: 'bagman', amount: 5e6 }), /all the under-the-table/);
  assert.strictEqual(p.shady, 5e6);
  EV.apply(L, p, { kind: 'academics', amount: 5e6 }); const cash = p.cash;
  assert.match(EV.apply(L, p, { kind: 'academics', amount: 5e6 }), /maxed out/); assert.strictEqual(p.cash, cash);
  assert.strictEqual(EV.apply(L, p, { kind: 'neutral', round: 0 }), 'moved to a neutral site');
  assert.match(EV.apply(L, p, { kind: 'neutral', round: 0 }), /already/);
  p.roster = [{ name: 'Kid', pos: 'QB', yr: 'FR', ss: { gp: 9 } }];
  assert.match(EV.apply(L, p, { kind: 'redshirt', name: 'Kid', on: true }), /more than 5 games/);
}

// save/load keeps neutral-site games, portal season, champions and classes
{ const L = LG.create(schools, 12345); L.neutralGames = ['1|46']; L.portalSeason = L.season; L.champ = 3; L.fcsChamp = 200; L.classes = [1, 2, 3];
  const back = LG.load(JSON.parse(JSON.stringify(LG.save(L))));
  assert.deepStrictEqual(back.neutralGames, ['1|46']); assert.strictEqual(back.portalSeason, L.season);
  assert.strictEqual(back.champ, 3); assert.strictEqual(back.fcsChamp, 200); assert.deepStrictEqual(back.classes, [1, 2, 3]);
  // one regular-season step banks money instead of leaving it to the books
  LG.step(back); const t = back.teams.find(x => x.att.length);
  assert.ok(t.ticketRev > 0 && t.concRev > 0, 'gate money banked');
  assert.ok(back.teams.every(x => x.nilSpend > 0 && x.salarySpend > 0 && x.opsSpend > 0), 'season costs accrued');
}

// home playoff game = extra home game: gate + concessions/parking bank AND pay into cash that night, all hosts
{ const L = LG.create(schools, 4242);
  L.teams.forEach((t, i) => { t.w = 12 - (i % 9); t.l = i % 9; t.cw = 6 - (i % 5); t.cl = i % 5;
    t.ticketRev = 1e6; t.concRev = 2e5; t.merchRev = 3e5; t.otherRev = 4e5;
    t.nilSpend = t.salarySpend = t.opsSpend = 1e5; t.paidRev = 1.9e6; t.paidSpend = 3e5; });
  L.phase = 'post'; L.round = L.schedule.length; L.pday = 0; L.bracket = null; L.post = []; L.awards = [{ season: 1 }];
  const before = L.teams.map(t => ({ cash: t.cash, gate: t.ticketRev, conc: t.concRev, att: t.att.length }));
  LG.step(L);   // postseason day 1: seeds 9-16 host in FBS and FCS
  for (const div of ['FBS', 'FCS']) { const S = L.bracket[div].seeds;
    for (let sd = 9; sd <= 16; sd++) { const i = S[sd - 1], t = L.teams[i], b = before[i];
      const dg = t.ticketRev - b.gate, dc = t.concRev - b.conc;
      assert.ok(dg > 0 && dc > 0 && t.att.length === b.att + 1, div + ' host #' + sd + ' banks extra home gate');
      assert.ok((t.cash - b.cash) <= dg + dc + 1 && (t.cash - b.cash) > dg + dc - 2e6, div + ' host #' + sd + ' cash paid that night, no double count (same-night carousel buyout may deduct)'); }   // Dec 24 audit: host OC fired same night, buyout = shortfall
    for (let sd = 17; sd <= 24; sd++) { const i = S[sd - 1];
      assert.strictEqual(L.teams[i].ticketRev, before[i].gate, div + ' away #' + sd + ' banks no home gate'); } }
}

// TV rights 75/25 pool by stars (owner Dec 24, option A): totals unchanged at
// Season 3 prices, brands paid more than mates, floor covers revenue share,
// +3%/yr, kicker recentered
{ const all = schools.map(s => mk(s.school));
  const pools = P.repriceTv(all, 3);
  const fbs = all.filter(t => t.division === 'FBS'), fcs = all.filter(t => t.division === 'FCS');
  const tot = ts => ts.reduce((a, t) => a + t.tv, 0);
  assert.ok(Math.abs(tot(fbs) - 5.71e9) < .02e9, 'FBS TV total unchanged: ' + tot(fbs));
  assert.ok(Math.abs(tot(fcs) - 102e6) < 2e6, 'FCS TV total unchanged: ' + tot(fcs));
  const get = n => all.find(t => t.name === n);
  assert.ok(Math.abs(get('Oklahoma').tv - 52.1e6) < .3e6, 'Oklahoma ~$52.1M: ' + get('Oklahoma').tv);   // Perfection 2.0 base+points pool
  assert.ok(Math.abs(get('James Madison').tv - 41.4e6) < .3e6, 'James Madison ~$41.4M: ' + get('James Madison').tv);   // 4-star in Atlantic South, base lifts small-pool leagues
  assert.ok(get('Michigan').tv > get('Kent State').tv, 'brand paid more than 1-star mate');
  assert.ok(Math.min(...fbs.map(t => t.tv)) >= 33e6, 'FBS floor $33M covers $21.7M Season 3 revenue share');
  for (const t of all) assert.strictEqual(t.tv, t.tvEqual + t.tvBrand, t.name + ' equal+brand = payout');
  for (const [key, p] of Object.entries(pools)) {
    const ts = all.filter(t => t.division + '|' + t.conference === key);
    assert.ok(Math.abs(tot(ts) - p.pool) <= ts.length, key + ' payouts sum to pool');
    assert.ok(ts.every(t => t.tvAvg === Math.round(p.pool / ts.length)), key + ' pool average');
  }
  const ok3 = get('Oklahoma').tv; P.repriceTv(all, 4);
  assert.ok(Math.abs(get('Oklahoma').tv / ok3 - 1.03) < .001, 'TV grows 3%/yr');
  // earning a star lifts the school and its mates
  P.repriceTv(all, 3); const jmu = get('James Madison'), mate = all.find(t => t.conference === jmu.conference && t !== jmu);
  const j0 = jmu.tv, m0 = mate.tv; jmu.stars = 5; P.repriceTv(all, 3);   // JMU already 4-star (Dec 24 bump)
  assert.ok(jmu.tv > j0 + 2e6 && mate.tv > m0, 'star earned: JMU and mates eat better');
  assert.strictEqual(P.tvKicker(0, 0), .90); assert.strictEqual(P.tvKicker(4, 3), 1.05);
  assert.strictEqual(P.tvKicker(10, 8), 1.15, 'kicker capped');
}


// Dec 24 economy audit: revenue share indexes with cap, sponsors buy eyeballs,
// university support smooth, FCS not starving at .500
{ const ou = mk('Oklahoma'), jmu = mk('James Madison'), kent = mk('Kent State');
  assert.strictEqual(P.revShare(ou, 1), 20.5e6);
  assert.ok(Math.abs(P.revShare(ou, 10) / 20.5e6 - Math.pow(1.03, 9)) < .001, 'share indexes 3%/yr');
  assert.ok(Math.abs((P.revShare(ou, 5) + P.nilMax(ou, 5)) - P.payCap(ou, 5)) < 2, 'share + NIL max = cap');
  assert.ok(P.sponsIncome(ou, 6, 570000) > P.sponsIncome(ou, 6, 200000), 'sponsors pay for crowds');
  assert.ok(P.sponsIncome(ou, 10) > P.sponsIncome(ou, 6) && P.sponsIncome(jmu, 6) > P.sponsIncome(kent, 6), 'sponsors pay for winning/brand');
  assert.ok(P.schoolSupport(kent) > P.schoolSupport(jmu) && P.schoolSupport(jmu) > P.schoolSupport(ou), 'support smooth by size');
  const all = schools.map(s => mk(s.school)); P.repriceTv(all, 3);
  const fcs = all.filter(t => t.division === 'FCS');
  const red = fcs.filter(t => P.seasonBooks(t, { home: 6, wins: 6, losses: 6, season: 3 }).net < 0).length;
  assert.ok(red < 65, 'FCS red at 6-6 down from 73: ' + red);
  const fbs = all.filter(t => t.division === 'FBS');
  // Perfection 2.0: 137/138 positive at 6-6 before postseason money; the one
  // exception is 4-star James Madison in the small Atlantic South pool, and
  // its bowl-pool check (~$0.9M) puts it positive like every other 6-6 team.
  assert.ok(fbs.filter(t => P.seasonBooks(t, { home: 6, wins: 6, losses: 6, season: 3 }).net < 0).length <= 1, 'at most one FBS red at 6-6 pre-bowl');
  assert.strictEqual(fbs.filter(t => P.seasonBooks(t, { home: 6, wins: 6, losses: 6, season: 3, postPay: .9e6 }).net < 0).length, 0, 'no FBS red at 6-6 with bowl pool check');
}

// playoff/bowl conference pool (owner Dec 24): total unchanged, earner keeps
// half + equal share, mate who stayed home still gets paid, FCS own scale
{ const all = schools.map(s => mk(s.school));
  const entries = all.map(t => ({ t, s: { season: 2 } }));
  const set = (name, s) => { entries.find(e => e.t.name === name).s = { season: 2, ...s }; };
  set('Oklahoma', { inPlayoff: 1, playoffWins: 4 });          // champion run
  set('Texas', { inPlayoff: 1, playoffWins: 1 });
  set('Texas A&M', { inPlayoff: 1, playoffWins: 0 });
  for (const n of ['TCU','Baylor','Houston','Texas Tech','Oklahoma State','SMU']) set(n, { bowl: 1 });
  // James Madison's Atlantic South mates (Perfection 2.0) make bowls; JMU stays home
  for (const n of ['Liberty','East Carolina','Appalachian State','Marshall','Coastal Carolina','Troy','UAB','Southern Miss']) set(n, { bowl: 1 });
  set('Montana', { inPlayoff: 1, playoffWins: 4 });
  set('Montana State', { inPlayoff: 1, playoffWins: 2 });
  const pools = P.postPool(entries);
  const get = n => entries.find(e => e.t.name === n);
  const earnedTot = entries.reduce((a, e) => a + e.earned, 0), payTot = entries.reduce((a, e) => a + e.pay, 0);
  assert.ok(Math.abs(earnedTot - payTot) < 1, 'pool total unchanged: ' + earnedTot + ' vs ' + payTot);
  for (const [key, pl] of Object.entries(pools)) {
    const es = entries.filter(e => e.t.division + '|' + e.t.conference === key);
    assert.ok(Math.abs(es.reduce((a, e) => a + e.pay, 0) - pl.pool) < 1, key + ' payouts sum to pool');
  }
  const ou = get('Oklahoma'), jmu = get('James Madison'), kent = get('Kent State'), mont = get('Montana');
  assert.ok(ou.pay > 11e6 && ou.pay < ou.earned, 'champion biggest cut, not all: ' + ou.pay);
  assert.ok(entries.filter(e => e.t.conference === ou.t.conference).every(e => e === ou || e.pay < ou.pay), 'earner paid most in conference');
  assert.ok(jmu.earned === 0 && jmu.pay > .15e6, 'JMU stayed home, still gets pool check: ' + jmu.pay);
  assert.strictEqual(kent.pay, 0, 'conference with no earners pays nothing');
  assert.ok(mont.pay > 1.5e6 && mont.pay < mont.earned, 'FCS pool own scale: ' + mont.pay);
  // books settle the pool share, not the raw earned amount
  const b = P.seasonBooks(ou.t, { home: 6, wins: 14, losses: 0, season: 2, inPlayoff: 1, playoffWins: 4, postPay: ou.pay });
  assert.strictEqual(b.post, ou.pay); assert.ok(b.postEarned > b.post, 'earned shown separately');
  console.log('post pool: OU champ $' + (ou.pay/1e6).toFixed(2) + 'M (earned $' + (ou.earned/1e6).toFixed(1) + 'M), Red River mate $' + (get('Rice').pay/1e6).toFixed(2) + 'M, JMU home $' + (jmu.pay/1e6).toFixed(2) + 'M, Montana $' + (mont.pay/1e6).toFixed(2) + 'M');
}
console.log('finance_test: all checks passed');
