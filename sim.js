// The Program: college football game engine (play by play).
// Every play: offense picks a call from its scheme + situation, defense picks a front/coverage,
// the matchup of position-group ratings shifts the outcome, randomness does the rest.
'use strict';
const RS = require('./roster');

// ---------- schemes ----------
// run: share of called runs; deep/short: pass depth mix; tempo: seconds per snap; qbrun: QB carries;
// pa: play-action share; screen: screen share; rpo: run/pass option share (keeps defense honest)
const OFF = {
  'Air Raid':      { run: .38, deep: .20, short: .55, tempo: 24, qbrun: .04, pa: .08, screen: .14, rpo: .05 },
  'Spread RPO':    { run: .50, deep: .16, short: .50, tempo: 23, qbrun: .14, pa: .12, screen: .10, rpo: .22 },
  'Shotgun Spread Option': { run: .52, deep: .18, short: .48, tempo: 22, qbrun: .22, pa: .14, screen: .08, rpo: .18 },
  'Pro Style':     { run: .54, deep: .16, short: .42, tempo: 31, qbrun: .03, pa: .22, screen: .06, rpo: .04 },
  'West Coast':    { run: .48, deep: .11, short: .62, tempo: 28, qbrun: .04, pa: .16, screen: .10, rpo: .06 },
  'Pistol Power':  { run: .58, deep: .14, short: .44, tempo: 29, qbrun: .10, pa: .20, screen: .06, rpo: .10 },
  'Run and Shoot': { run: .36, deep: .22, short: .52, tempo: 25, qbrun: .03, pa: .06, screen: .12, rpo: .04 },
  'Wing-T':        { run: .70, deep: .22, short: .34, tempo: 32, qbrun: .06, pa: .34, screen: .03, rpo: .00, runBonus: .20, paBonus: .05 },
  'Triple Option': { run: .80, deep: .30, short: .30, tempo: 33, qbrun: .30, pa: .30, screen: .02, rpo: .00, runBonus: .22, paBonus: .08 },
  'Air Coryell': { run: .40, deep: .28, short: .42, tempo: 27, qbrun: .02, pa: .18, screen: .04, rpo: .00 },
  'Flexbone': { run: .78, deep: .28, short: .32, tempo: 33, qbrun: .28, pa: .32, screen: .02, rpo: .00, runBonus: .20, paBonus: .07 },
  'I-Formation': { run: .60, deep: .15, short: .40, tempo: 30, qbrun: .03, pa: .24, screen: .05, rpo: .02, runBonus: .15 },
  'Pistol Option': { run: .62, deep: .16, short: .42, tempo: 28, qbrun: .18, pa: .20, screen: .05, rpo: .08, runBonus: .20 },
  'Pistol Spread Option': { run: .54, deep: .17, short: .47, tempo: 24, qbrun: .20, pa: .13, screen: .07, rpo: .16 },
  'Power Gap': { run: .64, deep: .14, short: .38, tempo: 31, qbrun: .04, pa: .24, screen: .04, rpo: .02, runBonus: .30 },
  'Power I': { run: .68, deep: .16, short: .36, tempo: 32, qbrun: .05, pa: .28, screen: .03, rpo: .00, runBonus: .22, paBonus: .05 },
  'Power Spread': { run: .56, deep: .18, short: .44, tempo: 26, qbrun: .12, pa: .18, screen: .06, rpo: .10, runBonus: .20 },
  'RPO Spread': { run: .48, deep: .15, short: .52, tempo: 23, qbrun: .12, pa: .10, screen: .11, rpo: .26 },
  'Run and Gun': { run: .42, deep: .24, short: .50, tempo: 22, qbrun: .06, pa: .10, screen: .10, rpo: .08 },
  'Spread': { run: .47, deep: .18, short: .50, tempo: 24, qbrun: .13, pa: .12, screen: .09, rpo: .14 },
  'Spread Coast': { run: .46, deep: .12, short: .58, tempo: 25, qbrun: .08, pa: .14, screen: .12, rpo: .12 },
  'Spread Option': { run: .55, deep: .16, short: .46, tempo: 24, qbrun: .24, pa: .14, screen: .06, rpo: .12, runBonus: .15 },
  'Triple Option I Formation': { run: .74, deep: .24, short: .34, tempo: 32, qbrun: .22, pa: .30, screen: .02, rpo: .00, runBonus: .18, paBonus: .06 },
  'Veer and Shoot': { run: .50, deep: .26, short: .44, tempo: 21, qbrun: .14, pa: .16, screen: .05, rpo: .10 },
  'Wide Zone': { run: .58, deep: .15, short: .45, tempo: 28, qbrun: .06, pa: .26, screen: .07, rpo: .04, runBonus: .20, paBonus: .04 },
  'Wishbone': { run: .76, deep: .26, short: .32, tempo: 33, qbrun: .24, pa: .32, screen: .02, rpo: .00, runBonus: .20, paBonus: .07 },
};
const DEF = {
  '4-3':     { blitz: .22, man: .35, runD: 1.04, passD: .98 },
  '3-4':     { blitz: .30, man: .35, runD: 1.00, passD: 1.00 },
  '4-2-5':   { blitz: .24, man: .40, runD: .97, passD: 1.04 },
  '3-3-5':   { blitz: .34, man: .30, runD: .95, passD: 1.05 },
  'Tampa 2': { blitz: .14, man: .15, runD: .98, passD: 1.03 },
  '3-2-6':   { blitz: .20, man: .30, runD: .92, passD: 1.08 },
  'Cover 3': { blitz: .20, man: .20, runD: 1.03, passD: 1.00 },
  'Multiple':{ blitz: .27, man: .38, runD: 1.01, passD: 1.01 },
};

// ---------- helpers ----------
let R = Math.random;
const setSeed = (s) => { let t = s >>> 0; R = () => { t += 0x6D2B79F5; let x = t; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = () => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const pick = (a) => a[Math.floor(R() * a.length)];
// rating edge: ratings are 40-99; returns about -1..+1
const edge = (o, d) => (o - d) / 25;

// ---------- one play ----------
// Game plans: one offensive (team.oplan) and one defensive (team.dplan) per game
const OPLANS = {
  'Balanced':        { run: 1,    deep: 1,    tempo: 0,  go: 0, risk: 1   },
  'Ground and Pound':{ run: 1.25, deep: .9,   tempo: 2,  go: 0, risk: .75, ypc: .35 },
  'Air It Out':      { run: .7,   deep: 1.45, tempo: -2, go: 0, risk: 1.3 },
  'Ball Control':    { run: 1.15, deep: .65,  tempo: 6,  go: 0, risk: .8  },
  'Go For It':       { run: 1,    deep: 1.2,  tempo: -3, go: 1, risk: 1.05 },
  'Hurry-Up':        { run: .9,   deep: 1,    tempo: -8, go: 0, risk: 1.05 },
  'Play-Action Heavy':{ run: 1.1, deep: 1.35, tempo: 1,  go: 0, risk: 1.1 },
  'Dink and Dunk':   { run: .85,  deep: .45,  tempo: -2, go: 0, risk: .7 },
  'Deep Shots':      { run: .8,   deep: 1.9,  tempo: 0,  go: 1, risk: 1.45 },
  'QB Run Heavy':    { run: 1.05, deep: 1.25, tempo: -4, go: 0, risk: .85, ypc: .3 },
  'Smashmouth':      { run: 1.45, deep: .7,   tempo: 4,  go: 1, risk: .65, ypc: .5 },
  'Trick Plays':     { run: .95,  deep: 1.3,  tempo: 0,  go: 1, risk: 1.6 },
};
const DPLANS = {
  'Balanced':          { blitz: 1,   man: 1,   runD: 0,   passD: 0,   take: 1,   big: 1   },
  'Bring the Heat':    { blitz: 1.7, man: 1.2, runD: .02, passD: 0,   take: 1.15, big: 1.12 },
  'Stop the Run':      { blitz: 1.1, man: 1,   runD: .1,  passD: -.1, take: 1,   big: 1.1 },
  'Bend Don\'t Break': { blitz: .6,  man: .7,  runD: -.06, passD: .06, take: .9,  big: .82 },
  'Lock Down':         { blitz: .9,  man: 1.6, runD: -.04, passD: .06, take: 1,  big: 1.1 },
  'Take It Away':      { blitz: 1.1, man: 1,   runD: -.02, passD: -.02, take: 1.5, big: 1.12 },
  'Zone Coverage':     { blitz: .7,  man: .45, runD: -.02, passD: .05,  take: 1.1,  big: .9 },
  'Man Coverage':      { blitz: 1,   man: 1.9, runD: 0,    passD: .03,  take: 1.05, big: 1.15 },
  'Spy the QB':        { blitz: .8,  man: 1,   runD: .06,  passD: -.02, take: .9,   big: .95 },
  'Prevent':           { blitz: .35, man: .5,  runD: -.08, passD: .1,   take: .8,   big: .7 },
  'Goal Line Stand':   { blitz: 1.3, man: 1.2, runD: .14,  passD: -.06, take: 1,    big: 1.05 },
  'Nickel and Dime':   { blitz: .9,  man: 1.1, runD: -.07, passD: .09,  take: 1.1,  big: .92 },
};
const PLANS = OPLANS;
const planOf = t => { const base = OPLANS[t.oplan || t.plan] || OPLANS.Balanced; const td = { 'Up-tempo (no huddle, defense cannot rest)': -8, Fast: -4, 'Traditional huddle': 0, 'Slow (eat the clock)': 7 }[t.tempo] || 0; return { ...base, tempo: (base.tempo || 0) + td }; };
const dplanOf = t => DPLANS[t.dplan] || DPLANS.Balanced;
function callPlay(g, off, def) {
  const s = OFF[off.off], d = g.down, togo = g.togo, lead = g.score[g.pos] - g.score[1 - g.pos], q = g.q, sec = g.clock;
  let run = s.run;
  if (d === 3 && togo >= 7) run *= .35; else if (d === 3 && togo <= 2) run *= 1.4; else if (d === 2 && togo >= 9) run *= .8;
  if (q >= 4 && lead < 0 && sec < 360) run *= .45;           // behind late: throw
  if (q >= 4 && lead > 0 && sec < 420) run *= 1.6;           // ahead late: grind the clock
  if (q === 2 && sec < 120) run *= .5;
  run = clamp(run * 1.08 * planOf(off).run, .05, .92);
  if (R() < run) {
    if (R() < s.rpo && !(q >= 4 && lead > 0)) return R() < .45 ? 'rpo-pass' : 'rpo-run';
    return R() < s.qbrun ? 'qb-run' : (R() < .55 ? 'inside-run' : 'outside-run');
  }
  if (R() < s.screen) return 'screen';
  let deep = s.deep * (togo >= 15 ? 1.6 : 1) * (q >= 4 && lead < -8 ? 1.5 : 1) * planOf(off).deep;
  if (R() < deep) return R() < s.pa * 1.8 ? 'pa-deep' : 'deep';
  return R() < s.short ? 'short' : (R() < s.pa ? 'pa-medium' : 'medium');
}

function defCall(g, def) { const s = DEF[def.def]; return { blitz: R() < s.blitz * dplanOf(def).blitz * (g.down === 3 ? 1.4 : 1), man: R() < s.man * dplanOf(def).man }; }

function runPlay(g, off, def, call) {
  const dc = defCall(g, def), D = DEF[def.def], O = off.r, X = def.r;
  const fat = Math.max(0, (g.q - 1) * 900 + (900 - g.clock) - 1800) / 1800;   // 0 in first half, 1 by late 4th: skill guys and defense tire, QB/OL don't
  const out = { call, yds: 0, comp: false, pass: false, sack: false, int: false, fum: false, td: false, inc: false, who: '' };
  const isRun = /run/.test(call) && call !== 'rpo-pass';
  if (isRun) {
    const ed = (call === 'inside-run' ? edge(O.ol * .6 + O.rb * .4, X.dl * .6 + X.lb * .4)
      : call === 'outside-run' ? edge(O.rb * .55 + O.ol * .25 + O.wr * .2, X.lb * .5 + X.db * .3 + X.dl * .2)
      : call === 'qb-run' ? edge(O.qbRun * .6 + O.ol * .4, X.lb * .6 + X.dl * .4)
      : edge(O.ol * .5 + O.rb * .5, X.dl * .5 + X.lb * .5)) / D.runD - dplanOf(def).runD * 2.5 + (dc.blitz ? -.08 : .05);
    // run yards: lumpy, mostly 0-6, some losses, a long tail
    let y = 3.0 - (call === 'qb-run' ? Math.max(0, (g.qbCar[g.pos] || 0) - 8) * .12 : 0) + (OFF[off.off].runBonus || 0)   // a QB carrying it 15x tires a little, but stays in + (planOf(off).ypc || 0) + ed * 2.1 + fat * .55 + gauss() * 3.1;   // tired defense gives up more late
    if (R() < (.10 + ed * .03) * dplanOf(def).big) y += 8 + R() * 26 * (1 + ed * .5);       // breakaway
    if (R() < .11 - ed * .03) y = -1 - R() * 3;                          // stuffed
    if (g.ball >= 85) y += 2;   // goal line push
    out.yds = Math.round(y);
    out.who = call === 'qb-run' ? 'QB' : 'RB';
    if (R() < .013 - ed * .003) out.fum = true;
  } else {
    out.pass = true; out.who = 'QB';
    const depth = /deep/.test(call) ? 'deep' : /medium/.test(call) ? 'med' : call === 'screen' ? 'screen' : 'short';
    const pa = /^pa/.test(call) ? .04 + (OFF[off.off].paBonus || 0) : 0;
    const prot = edge(O.ol, X.dl) + (dc.blitz ? -.35 : .05);
    const cover = edge(O.wr * .6 + O.qb * .4, X.db * .75 + X.lb * .25) / D.passD - dplanOf(def).passD * 2.5 + (dc.man ? (O.wr > X.db ? .07 : -.07) : 0);
    const sackP = clamp((depth === 'deep' ? .095 : depth === 'screen' ? .012 : .06) - prot * .025 - pa * .2, .005, .16);
    if (R() < sackP) { out.sack = true; out.yds = -Math.round(5 + R() * 5); if (R() < .1) out.fum = true; return out; }
    if (call === 'rpo-pass' || depth === 'short') out.depth = 'short';
    const base = { short: .72, med: .57, deep: .37, screen: .82 }[depth] + fat * .018;   // DBs a step slow late
    const compP = clamp(base + cover * .14 + edge(O.qb, 70) * .06 + pa + (dc.blitz ? .04 : 0) + (g.ball >= 80 ? .05 : 0), .15, .92);
    const intP = clamp({ short: .013, med: .021, deep: .04, screen: .005 }[depth] - edge(O.qb, X.db) * .012, .003, .08) * planOf(off).risk * dplanOf(def).take;
    if (R() < intP) { out.int = true; out.yds = 0; return out; }
    if (R() < compP) {
      out.comp = true;
      // Who catches it, calibrated to 2025 FBS: the national RB leader had 51 catches, only a
      // handful of backs topped 40, and most starters caught 15-30 for 100-250 yards (~7 a catch).
      // So backs live on screens and checkdowns, almost never on medium/deep balls -- unless the
      // back is a rare receiving talent (the McCaffrey easter egg: elite overall + hands), who
      // gets schemed targets like a receiver.
      const elite = off.rbElite || 0;
      const rbP = { screen: .7 + .25 * elite, short: .06 + .12 * elite, med: .015 + .04 * elite, deep: .002 + .012 * elite }[depth];
      out.who = R() < rbP ? 'RB' : (R() < .32 ? 'TE' : 'WR');
      const air = { short: 2 + R() * 5, med: 7 + R() * 7, deep: 16 + R() * 15, screen: -2 + R() * 3 }[depth];
      let yac = Math.max(0, 1.2 + edge(O.wr, X.db) * 1.6 + gauss() * 2.4 + (R() < (.05 + (dc.blitz ? .05 : 0)) * dplanOf(def).big ? 10 + R() * 30 : 0));
      if (depth === 'screen') yac += 3 + gauss() * 3;
      if (out.who === 'RB') yac *= .9 + .35 * elite;   // checkdowns end quicker; a receiving back makes men miss
      let air2 = air;
      if (g.down >= 3 && depth !== 'screen' && depth !== 'deep' && out.who !== 'RB') air2 = Math.max(air2, g.togo * (.7 + R() * .4)); // throw to the sticks
      out.yds = Math.round(air2 + yac);
      if (R() < .006) out.fum = true;
    } else out.inc = true;
  }
  return out;
}

// ---------- game ----------
function newTeamStats() { return { pts: 0, plays: 0, yds: 0, passA: 0, passC: 0, passY: 0, passTD: 0, int: 0, rushA: 0, rushY: 0, rushTD: 0, sacks: 0, fumL: 0, third: 0, thirdC: 0, fourth: 0, fourthC: 0, fga: 0, fgm: 0, punts: 0, pen: 0, penY: 0, fd: 0, top: 0, drives: 0, rz: 0, rzTD: 0 }; }

function playGame(home, away, opts = {}) {
  const DEFK = new Set(['dl', 'lb', 'db']);
  // game-day form, coaching staff (team.bonus = {off, def} from program.staffBonus) and home field (+1 rating, about 2.5 points; none at a neutral site)
  const form = (t, home) => { const b = t.bonus || { off: 0, def: 0 }, hf = home && !opts.neutral ? 1 : 0; const f = gauss() * 2.5, base = t.roster ? RS.ratings(t.roster) : t.r, r = {}; for (const k in base) r[k] = base[k] + f + gauss() * 1.2 + (DEFK.has(k) ? b.def : b.off) + hf; return { ...t, r, f: f + hf }; };
  const T = [form(home, 1), form(away, 0)];
  const PS = new Map(); // player -> stat line
  const ps = (p) => { if (!PS.has(p)) PS.set(p, { cmp: 0, att: 0, py: 0, ptd: 0, int: 0, car: 0, ry: 0, rtd: 0, rec: 0, recy: 0, rectd: 0, sk: 0, defint: 0, tk: 0, solo: 0, tfl: 0, pbu: 0, fga: 0, fgm: 0, fgLong: 0, xpa: 0, xpm: 0, punts: 0, puntY: 0, in20: 0, pan: 0, ska: 0, pen: 0, passLong: 0, rushLong: 0, recLong: 0 }); return PS.get(p); };
  const D = [0, 1].map((i) => T[i].roster ? RS.depth(T[i].roster) : null);
  // a receiving back is rare: it takes an elite overall AND elite hands (CTH) at once
  for (const i of [0, 1]) { const rb = D[i] && D[i].RB[0]; T[i].rbElite = rb ? clamp((RS.attrs(rb).CTH - 80) / 10, 0, 1) * clamp((rb.ovr - 82) / 8, 0, 1) : 0; }
  const injuries = [];
  const hurt = (i, p) => { if (!p) return; const mind = RS.traits(p).mind; if (R() > .006 * (mind === 'Injury prone' ? 1.9 : mind === 'Workhorse' ? .55 : 1)) return; p.inj = 1 + Math.floor(R() * R() * 6); injuries.push(`${p.name} (${T[i].abbr} ${p.pos}) hurt, out ${p.inj} wk`); D[i] = RS.depth(T[i].roster); const nr = RS.ratings(T[i].roster); for (const k in nr) T[i].r[k] = nr[k] + T[i].f; };
  const pickFrom = (od, mix) => { let x = R(); for (const [pos, w] of mix) { if ((x -= w) <= 0) { const a = od[pos]; if (!a) return a; const m = Math.min(a.length, pos === 'OL' ? 6 : 4), x2 = R(); return a[pos === 'OL' ? Math.floor(x2 * m) : x2 < .38 ? 0 : x2 < .68 ? Math.min(1, m - 1) : x2 < .88 ? Math.min(2, m - 1) : Math.min(3, m - 1)]; } } return od.LB && od.LB[0]; };
  // rotations: starters rest, backups get real snaps in packages (owner check Dec 17)
  const rot = (a, w) => { if (!a || !a.length) return null; let x = R(); for (let k = 0; k < Math.min(a.length, w.length); k++) { if ((x -= w[k]) <= 0) return a[k]; } return a[Math.min(a.length - 1, w.length - 1)]; };
  const tackle = (od, kind, yds) => { if (!od) return;
    const mix = kind === 'run' ? [['LB', .42], ['DT', .16], ['DE', .16], ['S', .16], ['CB', .10]] : [['CB', .34], ['S', .30], ['LB', .24], ['DE', .06], ['DT', .06]];
    const a = pickFrom(od, mix); if (!a) return; const A = ps(a); A.tk++;
    if (yds <= -2 || (yds < 0 && R() < .5)) A.tfl++;
    if (R() < .78) A.solo++; else { const b = pickFrom(od, mix); if (b && b !== a) ps(b).tk++; else A.solo++; } };
  const pancakes = (d, yds) => { if (!d || !d.OL) return; const n = yds >= 15 ? (R() < .6 ? 2 : 1) : yds >= 5 ? (R() < .7 ? 1 : 0) : R() < .12 ? 1 : 0;
    for (let k = 0; k < n; k++) { const o = R() < .95 || !d.OL[5] ? d.OL[Math.floor(R() * Math.min(5, d.OL.length))] : d.OL[5]; if (o) ps(o).pan++; } };   // OL plays ~95% of snaps, like the QB };
  const credit = (i, r) => {
    const d = D[i], od = D[1 - i]; if (!d) return;
    const qb = (g.q >= 4 && Math.abs(g.score[i] - g.score[1 - i]) >= 28 && d.QB[1]) ? d.QB[1] : d.QB[0];   // QB plays every snap -- except garbage time in a blowout
    if (r.sack) { const s = R() < .7 ? d && od && [...od.DE.slice(0, 2), ...od.DT.slice(0, 2)][Math.floor(R() * 4)] : od && od.LB[Math.floor(R() * 3)];
      if (s) { const S = ps(s); S.sk++; S.tk++; S.solo++; S.tfl++; }
      const o = d.OL && d.OL[Math.floor(R() * Math.min(5, d.OL.length))]; if (o) ps(o).ska++; return; }
    if (r.pass) {
      const q = ps(qb); q.att++; if (r.int) { q.int++; const t = R() < .8 ? [...od.CB.slice(0, 3), ...od.S.slice(0, 2)][Math.floor(R() * 5)] : od.LB[Math.floor(R() * 3)]; if (t) ps(t).defint++; return; }
      if (!r.comp) { if (od && R() < .45) { const b = R() < .22 ? pickFrom(od, [['DE', .6], ['DT', .4]]) : pickFrom(od, [['CB', .5], ['S', .3], ['LB', .2]]);
        if (b) ps(b).pbu++; } return; }
      const tgt = r.who === 'RB' ? rot(d.RB, [.72, .22, .06]) : r.who === 'TE' ? rot(d.TE, [.68, .24, .08]) : rot(d.WR, [.34, .26, .20, .12, .08]);
      q.cmp++; q.py += r.yds; q.passLong = Math.max(q.passLong, r.yds); if (tgt) { const t = ps(tgt); t.rec++; t.recy += r.yds; t.recLong = Math.max(t.recLong, r.yds); if (r.td) { t.rectd++; } } if (r.td) q.ptd++; if (!r.td) tackle(od, 'pass', r.yds);
      hurt(i, tgt); return;
    }
    const c = r.who === 'QB' ? qb : rot(d.RB, [.58, .28, .14]); if (r.who === 'QB') g.qbCar[i] = (g.qbCar[i] || 0) + 1; if (!c) return;
    const t = ps(c); t.car++; t.ry += r.yds; t.rushLong = Math.max(t.rushLong, r.yds); if (r.td) t.rtd++; if (!r.td) tackle(od, 'run', r.yds); pancakes(d, r.yds); hurt(i, c);
  };
  const g = { q: 1, clock: 900, pos: R() < .5 ? 0 : 1, score: [0, 0], down: 1, togo: 10, ball: 25, st: [newTeamStats(), newTeamStats()], log: [], ot: 0, qbCar: [0, 0] };
  const firstRecv = g.pos;
  const L = (t) => opts.log && g.log.push(`Q${g.q} ${Math.floor(g.clock / 60)}:${String(Math.round(g.clock % 60)).padStart(2, '0')} ${t}`);
  const retMul = (i, kind) => { if (!T[i].roster) return 1; const p = RS.returner(T[i].roster, T[i][kind]); return p ? clamp(1 + (RS.attrs(p).SPD - 82) / 25, .6, 1.6) : 1; };
  const kickoff = (to) => { g.inRz = false; g.pos = to; g.down = 1; g.togo = 10; g.ball = R() < .62 ? 25 : Math.round(clamp(22 + gauss() * 7 + (R() < .015 * retMul(to, 'kr') ? 60 : 0), 5, 100)); if (g.ball >= 100) score(6, 'kick return TD'); else { g.st[g.pos].drives++; } };
  const score = (pts, what) => {
    const t = g.pos; g.score[t] += pts; g.st[t].pts += pts;
    if (pts === 6) {
      // XP or 2 (go for 2 when down by 2 / 5 / 9 late)
      const diff = g.score[t] - g.score[1 - t];
      const two = g.q >= 4 && [-2, -5, -9, 1, -10].includes(diff);
      if (two) { if (R() < .45) { g.score[t] += 2; g.st[t].pts += 2; } }
      else { const k = D[t] && D[t].K && D[t].K[0]; if (k) { ps(k).xpa++; } if (R() < .97) { g.score[t] += 1; g.st[t].pts += 1; if (k) ps(k).xpm++; } }
    }
    L(`${T[t].name} ${what}. ${T[0].abbr} ${g.score[0]}, ${T[1].abbr} ${g.score[1]}`);
    kickoff(1 - t);
  };
  const turnover = (spot) => { g.inRz = false; g.pos = 1 - g.pos; g.ball = clamp(100 - spot, 1, 99); g.down = 1; g.togo = Math.min(10, 100 - g.ball); g.st[g.pos].drives++; };
  kickoff(firstRecv);
  const endQuarter = () => {
    if (g.q === 2) { L('Halftime'); g.q = 3; g.clock = 900; kickoff(1 - firstRecv); return; }
    g.q++; g.clock = 900;
  };
  let guard = 0;
  while (guard++ < 400) {
    if (g.clock <= 0) {
      if (g.q < 4) { endQuarter(); continue; }
      if (g.score[0] !== g.score[1] || g.ot >= 6) break;
      // college OT: each team gets the ball at the 25 (simplified, alternating, 2-pt tries from OT3)
      g.ot++; const a = [0, 0];
      for (const t of [0, 1]) {
        let ball = 75, down = 1, togo = 10, done = false, p = 0;
        while (!done && p++ < 30) {
          const off = T[t], def = T[1 - t]; g.pos = t; g.down = down; g.togo = togo; g.ball = ball; g.clock = 600;
          const call = callPlay(g, off, def), r = runPlay(g, off, def, call);
          if (r.int || r.fum) { done = true; break; }
          ball += r.yds; togo -= r.yds;
          if (ball >= 100) { a[t] += g.ot >= 3 ? (R() < .45 ? 2 : 0) : 7; done = true; break; }
          if (togo <= 0) { down = 1; togo = Math.min(10, 100 - ball); } else down++;
          if (down === 4) { if (100 - ball <= 3 && togo <= 2 && R() < .5) continue; const dist = 117 - ball; if (R() < fgProb(dist, off.r.k)) a[t] += 3; done = true; }
        }
      }
      g.score[0] += a[0]; g.score[1] += a[1]; g.st[0].pts += a[0]; g.st[1].pts += a[1]; L(`OT${g.ot}: ${a[0]}-${a[1]}`);
      continue;
    }
    const off = T[g.pos], def = T[1 - g.pos], S = g.st[g.pos], lead = g.score[g.pos] - g.score[1 - g.pos];
    // 4th down
    if (g.down === 4) {
      const dist = 117 - g.ball, late = g.q === 4 && g.clock < 300;
      const goFor = (g.togo <= 1 && g.ball >= 40) || (g.togo <= 3 && g.ball >= 55 && g.ball <= 70) || (late && lead < 0 && (lead >= -8 || g.clock < 120)) || (g.togo <= 2 && g.ball >= 75) || (g.togo <= 4 && g.ball >= 92) || (planOf(off).go && g.togo <= 3 && g.ball >= 35);
      if (!goFor && dist <= 53 && g.ball >= 58) {
        S.fga++; const ok = R() < fgProb(dist, off.r.k); g.clock -= 5; { const k = D[g.pos] && D[g.pos].K && D[g.pos].K[0]; if (k) { const K = ps(k); K.fga++; if (ok) { K.fgm++; K.fgLong = Math.max(K.fgLong, dist); } } }
        if (ok) { S.fgm++; score(3, `${dist}-yard field goal`); } else { L(`${off.name} misses a ${dist}-yard field goal`); turnover(Math.max(g.ball - 7, 20)); }
        continue;
      }
      if (!goFor) {
        S.punts++; g.clock -= 8; const net = Math.round(clamp(39 + gauss() * 7, 20, 60)); { const pu = D[g.pos] && D[g.pos].P && D[g.pos].P[0]; if (pu) { const PU = ps(pu); PU.punts++; PU.puntY += net + 5; if (g.ball + net >= 80 && g.ball + net < 100) PU.in20++; } }
        let spot = g.ball + net; spot = spot >= 100 ? 80 : spot;
        L(`${off.name} punts`); turnover(spot); if (R() < .008 * retMul(g.pos, 'pr')) score(6, 'punt return TD'); continue;
      }
      S.fourth++;
    }
    if (g.down === 3) S.third++;
    // penalties (~6 per team per game, ~50 yards, real mix of fouls)
    if (R() < .083) {
      const pr = R(), offFoul = pr < .52, P = offFoul ? S : g.st[1 - g.pos];
      let y, name, auto = false;
      if (offFoul) { if (pr < .22) { y = -5; name = 'false start'; } else if (pr < .44) { y = -10; name = 'holding'; } else { y = -15; name = 'personal foul'; } y = Math.max(y, -Math.floor(g.ball / 2)); }
      else if (pr < .74) { y = 5; name = 'offside'; } else if (pr < .9) { y = 15; name = 'pass interference'; auto = true; } else { y = 15; name = 'roughing / personal foul'; auto = true; }
      if (!offFoul) y = Math.min(y, Math.floor((100 - g.ball) / 2) || 1);
      P.pen++; P.penY += Math.abs(y); g.clock -= 4;
      let culprit = '';
      if (offFoul && name !== 'personal foul') { const d = D[g.pos], o = d && d.OL && d.OL[Math.floor(R() * Math.min(5, d.OL.length))]; if (o) { ps(o).pen++; culprit = ' #' + (50 + (o.name.charCodeAt(0) % 29)) + ' ' + o.name; } }
      L(`PENALTY ${offFoul ? off.name : def.name}: ${name}${culprit}`);
      g.ball += y; g.togo -= y;
      if (g.down === 3) S.third--; if (g.down === 4) S.fourth--;
      if (g.togo <= 0 || auto) { if (g.down === 3) { S.third++; S.thirdC++; } if (g.down === 4) { S.fourth++; S.fourthC++; } g.down = 1; g.togo = Math.min(10, 100 - g.ball); }
      continue;
    }
    const call = callPlay(g, off, def), r = runPlay(g, off, def, call), was = { down: g.down, togo: g.togo };
    S.plays++;
    r.td = !r.int && !r.sack && !(r.fum) && g.ball + r.yds >= 100;
    credit(g.pos, r);
    // clock: runoff by tempo, hurry-up when behind late / two-minute drill
    let run = OFF[off.off].tempo + 2 + planOf(off).tempo + gauss() * 4;
    if ((g.q === 2 || g.q === 4) && g.clock < 120 && lead <= 0) run = 14;
    if (g.q === 4 && lead > 0 && g.clock < 360) run = 40;
    if (r.inc || r.int) run = 7;
    g.clock -= clamp(run, 5, 42); S.top += clamp(run, 5, 42);
    if (r.int) { S.int++; S.passA++; L(`${off.name} INTERCEPTED (${call})`); turnover(clamp(g.ball + 8 + Math.round(R() * 10), 1, 99)); if (R() < .09) { g.ball = 100; score(6, 'pick-six'); } continue; }
    if (r.sack) { S.sacks++; S.yds += r.yds; S.rushA += 0; }
    if (r.pass && !r.sack) { S.passA++; if (r.comp) { S.passC++; S.passY += r.yds; } }
    if (!r.pass) { S.rushA++; S.rushY += r.yds; }
    if (!r.sack) S.yds += r.yds;
    if (r.fum && R() < .55) { S.fumL++; L(`${off.name} FUMBLE lost`); turnover(clamp(g.ball + r.yds, 1, 99)); if (R() < .07) score(6, 'fumble return TD'); continue; }
    g.ball += r.yds; g.togo -= r.yds;
    if (g.ball >= 80 && !g.inRz) { g.inRz = true; S.rz++; }
    if (g.ball >= 100) { if (g.inRz) S.rzTD++; if (r.pass) S.passTD++; else S.rushTD++; score(6, `${r.who} ${r.pass ? 'TD catch' : 'TD run'}`); continue; }
    if (g.ball <= 0) { g.score[1 - g.pos] += 2; g.st[1 - g.pos].pts += 2; L('Safety'); kickoff(1 - g.pos); continue; } // simplified free kick
    if (g.togo <= 0) { S.fd++; if (was.down === 3) S.thirdC++; if (was.down === 4) S.fourthC++; g.down = 1; g.togo = Math.min(10, 100 - g.ball); }
    else if (++g.down > 4) { L(`${off.name} turned over on downs`); turnover(g.ball); }
  }
  return { score: g.score, st: g.st, log: g.log, ot: g.ot, players: PS, injuries, teams: T };
}
function fgProb(dist, k) { return clamp(1.02 - Math.max(0, dist - 22) * .0115 - Math.max(0, dist - 45) * .012 + edge(k, 70) * .05, .05, .99); }

module.exports = { PLANS, OPLANS, DPLANS, playGame, OFF, DEF, setSeed };
