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
const edge = (o, d) => (o - d) / 32;   // Dec 22 audit: talent slope flattened a touch (+1 ovr was ~2.4 pts); climb still hard, calibration re-checked

// ---------- one play ----------
// Game plans: one offensive (team.oplan) and one defensive (team.dplan) per game
const OPLANS = {
  // Dec 22 full-power audit: a plan is an emphasis inside the OC's scheme, not a second
  // scheme and not a second tempo control. Pace lives only in the Tempo pick below.
  // `fit` scales the plan's special sauce by how well it matches the coordinator's
  // scheme, so Ground and Pound sings in Power Gap and merely survives in Air Raid.
  'Balanced':        { run: 1,    deep: 1,    risk: 1 },
  'Ground and Pound':{ run: 1.18, deep: .88,  risk: .82, ypc: .16, fit: 'run' },
  'Smashmouth':      { run: 1.28, deep: .74,  risk: .90, ypc: .08, go: 1, fit: 'run' },   // Dec 22: Smashmouth+Slow stacking brought in line
  'Air It Out':      { run: .74,  deep: 1.38, short: .9, risk: 1.24, fit: 'pass' },
  'Deep Shots':      { run: .88,  deep: 1.62, risk: 1.0, yac: 1.06, fit: 'pass' },   // Dec 22: was a trap plan (46-48%); viable now, not dominant
  'Quick Game':      { run: .88,  deep: .5,   short: 1.45, screen: 1.35, risk: .78, yac: .84, fit: 'quick' },
  'Play-Action Shots':{ run: 1.06, deep: 1.22, pa: 1.7, risk: 1.08, fit: 'pa' },
  'Designed QB Runs':{ run: 1.04, deep: 1.18, qbAdd: .11, qbYpc: .28, risk: .92, fum: 1.25, fit: 'qb' },
  'Ball Control':    { run: 1.1,  deep: .68,  short: 1.22, risk: .82, yac: .97, fit: 'control' },
  'No-Huddle Attack':{ run: .96,  deep: 1.05, short: 1.08, screen: 1.2, rpo: 1.15, risk: 1.08, fat: .35, fit: 'tempo' },
  'Go For It':       { run: 1,    deep: 1,    risk: 1.18, go: 2 },
  'Gadget Plays':    { run: .97,  deep: 1.15, risk: 1.35, trick: .04 },
};
const DPLANS = {
  'Balanced':          { blitz: 1,    man: 1,    runD: 0,     passD: 0,     take: 1,    big: 1 },
  'Bring the Heat':    { blitz: 1.65, man: 1.15, runD: .01,   passD: -.01,  take: 1.12, big: 1.1,  sack: 1.25, fit: 'blitz' },
  'Stop the Run':      { blitz: 1.05, man: .95,  runD: .04,   passD: -.035, take: .96,  big: 1.06, fit: 'box' },
  'Stack the Box':     { blitz: 1.25, man: 1.1,  runD: .062,  passD: -.055,  take: .94,  big: 1.08, fit: 'box' },
  "Bend Don't Break":  { blitz: .65,  man: .7,   runD: -.03,  passD: .022,  take: .94,  big: .88,  rz: .03, fit: 'zone' },
  'Press Man':         { blitz: .95,  man: 1.65, runD: -.02,  passD: .046,  take: 1.02, big: 1.1, fit: 'man' },
  'Man-Free':          { blitz: .85,  man: 1.35, runD: -.035, passD: .023,  take: 1.06, big: .94,  fit: 'man' },
  'Zone Blitz':        { blitz: 1.35, man: .55,  runD: -.01,  passD: .012,  take: 1.14, big: 1.04, sack: 1.12, fit: 'zoneblitz' },
  'Extra DBs':         { blitz: .9,   man: 1.05, runD: -.04,  passD: .03,   take: 1.06, big: .94,  fit: 'nickel' },
  'Spy the QB':        { blitz: .8,   man: .95,  runD: .008,  passD: -.02,  take: .94,  big: .96,  spy: .45 },
  'Take It Away':      { blitz: 1.08, man: 1.05, runD: -.02,  passD: -.018, take: 1.42, big: 1.12, strip: 1.3 },
  'Shell Coverage':    { blitz: .45,  man: .55,  runD: -.05,  passD: .044,  take: .88,  big: .8,   fit: 'shell' },
};
// Saved picks from before the Dec 22 renames keep working.
const PLAN_ALIASES = { 'Hurry-Up': 'No-Huddle Attack', 'Dink and Dunk': 'Quick Game', 'QB Run Heavy': 'Designed QB Runs',
  'Play-Action Heavy': 'Play-Action Shots', 'Trick Plays': 'Gadget Plays', 'Goal Line Stand': 'Stack the Box',
  'Lock Down': 'Press Man', 'Man Coverage': 'Man-Free', 'Zone Coverage': 'Zone Blitz',
  'Nickel and Dime': 'Extra DBs', 'Prevent': 'Shell Coverage' };
const planName = n => PLAN_ALIASES[n] || n;
// Tempo pick: the ONE pace control. Seconds added per snap on top of the OC scheme's
// own pace, plus the execution/fatigue trade that comes with snapping it fast.
const TEMPOS = {
  'Blistering (no huddle)': { sec: -7, risk: 1.06, fat: .3 },
  'Up-tempo (no huddle, defense cannot rest)': { sec: -7, risk: 1.06, fat: .3 },
  'Fast': { sec: -3.5, risk: 1.05, fat: .1 },
  'Traditional huddle': { sec: 0, risk: 1, fat: 0 },
  'Slow (eat the clock)': { sec: 6, risk: .97, fat: 0 },
};
const fitOf = (kind, s) => {
  if (!kind || !s) return 1;
  const c = v => clamp(v, 0, 1);
  return { run: .55 + .75 * c((s.run - .4) / .3), pass: .55 + .75 * c((.58 - s.run) / .22),
    control: .7 + .45 * c((s.short - .35) / .25), tempo: .55 + .8 * c((29 - s.tempo) / 8),
    pa: .55 + .8 * c((s.pa - .06) / .24), quick: .55 + .8 * c((s.short + s.screen - .45) / .3),
    qb: .6 + .7 * c(s.qbrun / .22) }[kind] ?? 1;
};
const dfitOf = (kind, s) => {
  if (!kind || !s) return 1;
  const c = v => clamp(v, 0, 1);
  return { blitz: .6 + .7 * c((s.blitz - .14) / .2), box: .65 + .6 * c((s.runD - .92) / .12),
    zone: .6 + .7 * c((.45 - s.man) / .3), man: .55 + .8 * c((s.man - .15) / .25),
    zoneblitz: .6 + .7 * c(((s.blitz - .14) / .2 + (.45 - s.man) / .3) / 2),
    nickel: .55 + .8 * c((s.passD - .98) / .1), shell: .6 + .7 * c((s.passD - .98) / .1) }[kind] ?? 1;
};
const PLANS = OPLANS;
const planOf = t => { const base = OPLANS[planName(t.oplan || t.plan)] || OPLANS.Balanced;
  const tp = TEMPOS[t.tempo] || TEMPOS['Traditional huddle'], fit = fitOf(base.fit, OFF[t.off]);
  // A mismatched plan only partly takes: the OC's scheme stays the identity, the
  // plan is an emphasis inside it. A matched plan takes fully (and a little more).
  const k = base.fit ? .25 + .6 * fit : 1, sc = v => 1 + ((v || 1) - 1) * k;
  return { ...base, fit, run: sc(base.run), deep: sc(base.deep), short: sc(base.short), screen: sc(base.screen),
    rpo: sc(base.rpo), pa: sc(base.pa), tempo: tp.sec,
    risk: (base.risk || 1) * tp.risk * (fit < .75 && base.fit ? 1.05 : 1),
    ypc: (base.ypc || 0) * fit, qbYpc: (base.qbYpc || 0) * fit, qbAdd: (base.qbAdd || 0) * (.4 + .6 * fit),
    fat: (base.fat || 0) * fit + tp.fat, exec: base.fit ? (fit - 1) * .1 : 0 }; };
const dplanOf = t => { const base = DPLANS[planName(t.dplan)] || DPLANS.Balanced, fit = dfitOf(base.fit, DEF[t.def]), k = .65 + .5 * fit;
  const sc = v => 1 + ((v || 1) - 1) * (base.fit ? .35 + .55 * fit : 1);
  return { ...base, fit, blitz: sc(base.blitz), man: sc(base.man), runD: (base.runD || 0) * k, passD: (base.passD || 0) * k,
    take: 1 + ((base.take || 1) - 1) * k, big: 1 + ((base.big || 1) - 1) * k, sack: 1 + ((base.sack || 1) - 1) * k,
    exec: base.fit ? (fit - 1) * .015 : 0 }; };
function callPlay(g, off, def) {
  const s = OFF[off.off], d = g.down, togo = g.togo, lead = g.score[g.pos] - g.score[1 - g.pos], q = g.q, sec = g.clock;
  let run = s.run;
  if (d === 3 && togo >= 7) run *= .35; else if (d === 3 && togo <= 2) run *= 1.4; else if (d === 2 && togo >= 9) run *= .8;
  if (q >= 4 && lead < 0 && sec < 360) run *= .45;           // behind late: throw
  if (q >= 4 && lead > 0 && sec < 420) run *= 1.6;           // ahead late: grind the clock
  if (q === 2 && sec < 120) run *= .5;
  const plan = planOf(off);
  if (plan.trick && R() < plan.trick && d <= 2) return 'gadget';
  run = clamp(run * 1.08 * plan.run, .05, .92);
  if (R() < run) {
    if (R() < s.rpo * (plan.rpo || 1) && !(q >= 4 && lead > 0)) return R() < .45 ? 'rpo-pass' : 'rpo-run';
    return R() < clamp(s.qbrun + (plan.qbAdd || 0), 0, .42) ? 'qb-run' : (R() < .55 ? 'inside-run' : 'outside-run');
  }
  if (R() < s.screen * (plan.screen || 1)) return 'screen';
  let deep = s.deep * (togo >= 15 ? 1.6 : 1) * (q >= 4 && lead < -8 ? 1.5 : 1) * plan.deep;
  const pa = clamp(s.pa * (plan.pa || 1), 0, .75);
  if (R() < deep) return R() < pa * 1.8 ? 'pa-deep' : 'deep';
  return R() < clamp(s.short * (plan.short || 1), .12, .88) ? 'short' : (R() < pa ? 'pa-medium' : 'medium');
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
      : edge(O.ol * .5 + O.rb * .5, X.dl * .5 + X.lb * .5)) / D.runD - dplanOf(def).runD * 2.5 + (dc.blitz ? -.08 : .05)
      - (call === 'qb-run' ? (dplanOf(def).spy || 0) * .22 : 0) + (planOf(off).exec || 0) - (dplanOf(def).exec || 0) * 2.5;   // a spy actually spies; scheme fit executes
    // run yards: lumpy, mostly 0-6, some losses, a long tail
    let y = 3.18 - (call === 'qb-run' ? Math.max(0, (g.qbCar[g.pos] || 0) - 8) * .12 : 0) + (OFF[off.off].runBonus || 0)   // a QB carrying it 15x tires a little, but stays in
      + (planOf(off).ypc || 0) + (call === 'qb-run' ? (planOf(off).qbYpc || 0) : 0)
      + ed * 2.1 + fat * (.55 + (planOf(off).fat || 0)) + gauss() * 3.1;   // tired defense gives up more late; no-huddle gases it faster
    if (R() < (.10 + ed * .03) * dplanOf(def).big) y += 8 + R() * 26 * (1 + ed * .5);       // breakaway
    if (R() < .11 - ed * .03) y = -1 - R() * 3;                          // stuffed
    if (g.ball >= 85) y += 0;   // goal line push (Dec 22: was +2, red-zone TD% ran 76% vs real ~63%)
    out.yds = Math.round(y);
    out.who = call === 'qb-run' ? 'QB' : 'RB';
    if (R() < (.013 - ed * .003) * (planOf(off).fum || 1) * (dplanOf(def).strip || 1)) out.fum = true;
  } else {
    out.pass = true; out.who = 'QB';
    const depth = call === 'gadget' ? 'deep' : /deep/.test(call) ? 'deep' : /medium/.test(call) ? 'med' : call === 'screen' ? 'screen' : 'short';
    const pa = /^pa/.test(call) ? .04 + (OFF[off.off].paBonus || 0) + ((planOf(off).pa || 1) - 1) * .025 * planOf(off).fit : 0;
    const prot = edge(O.ol, X.dl) + (dc.blitz ? -.35 : .05);
    const cover = edge(O.wr * .6 + O.qb * .4, X.db * .75 + X.lb * .25) / D.passD - dplanOf(def).passD * 2.5 - (g.ball >= 80 ? (dplanOf(def).rz || 0) * 2.5 : 0) + (dc.man ? (O.wr > X.db ? .07 : -.07) : 0) + (planOf(off).exec || 0) - (dplanOf(def).exec || 0) * 2.5;
    const sackP = clamp(((depth === 'deep' ? .095 : depth === 'screen' ? .012 : .06) - prot * .025 - pa * .2) * (dplanOf(def).sack || 1) * (call === 'gadget' ? 1.5 : 1), .005, .18);
    if (R() < sackP) { out.sack = true; out.yds = -Math.round(5 + R() * 5); if (R() < .1) out.fum = true; return out; }
    if (call === 'rpo-pass' || depth === 'short') out.depth = 'short';
    const base = (call === 'gadget' ? .46 : { short: .72, med: .57, deep: .37, screen: .82 }[depth]) + fat * (.018 + (planOf(off).fat || 0) * .02);   // DBs a step slow late
    const compP = clamp(base + .042 + cover * .14 + edge(O.qb, 70) * .06 + pa + (dc.blitz ? .04 : 0) + (g.ball >= 80 ? -.08 : 0), .15, .92);   // compressed field in the red zone; tiny base lift keeps scoring calibrated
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
      let yac = Math.max(0, (1.2 + edge(O.wr, X.db) * 1.6 + gauss() * 2.4) * (planOf(off).yac || 1) + (R() < (.05 + (dc.blitz ? .05 : 0)) * dplanOf(def).big ? 10 + R() * 30 : 0));
      if (depth === 'screen') yac += 3 + gauss() * 3;
      if (g.ball >= 80) yac *= .55;   // no room to run after the catch inside the 20
      if (out.who === 'RB') yac *= .9 + .35 * elite;   // checkdowns end quicker; a receiving back makes men miss
      let air2 = air;
      if (g.down >= 3 && depth !== 'screen' && depth !== 'deep' && out.who !== 'RB') air2 = Math.max(air2, g.togo * (.7 + R() * .4)); // throw to the sticks
      out.yds = Math.round(air2 + yac);
      if (R() < .006 * (dplanOf(def).strip || 1)) out.fum = true;
    } else out.inc = true;
  }
  return out;
}

// ---------- game ----------
function newTeamStats() { return { pts: 0, plays: 0, yds: 0, passA: 0, passC: 0, passY: 0, passTD: 0, int: 0, rushA: 0, rushY: 0, rushTD: 0, sacks: 0, fumL: 0, third: 0, thirdC: 0, fourth: 0, fourthC: 0, fga: 0, fgm: 0, punts: 0, pen: 0, penY: 0, fd: 0, top: 0, drives: 0, rz: 0, rzTD: 0 }; }

function playGame(home, away, opts = {}) {
  const DEFK = new Set(['dl', 'lb', 'db']);
  // game-day form, coaching staff (team.bonus = {off, def} from program.staffBonus) and home field.
  // Home field (owner, Dec 30 2026: "We call it 3.5 point"): crowd-scaled in POINTS, typical
  // ~20k crowd at ~75% full = 3.5 pts; log attendance so 25k packed ~3.9 pts and a packed 102k
  // ~5.0 pts (clamp), small/quiet buildings down to 1.8-pt floor. Fill matters: a half-empty big
  // stadium does not get the full edge. Neutral site = 0; missing attendance (demo/test callers)
  // defaults to the typical 3.5. Points convert to rating at /1.63 -- Dec 30 even-team sim
  // (4,000 games/setting) measured ~1.63 pts of margin per +1 rating, so 3.5 rating was 5.4 pts.
  const hfPts = opts.neutral ? 0 : (opts.att > 0 ? clamp(3.5 + 0.65 * Math.log2(opts.att / 20000) + 0.6 * ((opts.seats > 0 ? opts.att / opts.seats : 0.75) - 0.75), 1.8, 5.0) : 3.5);
  const hfHome = hfPts / 1.63;
  const form = (t, home) => { const b = t.bonus || { off: 0, def: 0 }, hf = home ? hfHome : 0;
    const f = gauss() * 2.5, base = t.roster ? RS.ratings(t.roster, t) : t.r, r = {}; for (const k in base) r[k] = base[k] + f + gauss() * 1.2 + (DEFK.has(k) ? b.def : b.off) + hf; const offAdj = {}; for (const k in base) offAdj[k] = r[k] - base[k]; return { ...t, r, f: f + hf, offAdj }; };   // NOTE: t.off is the scheme name -- never overwrite it
  const T = [form(home, 1), form(away, 0)];
  const PS = new Map(); // player -> stat line
  const ps = (p) => { if (!PS.has(p)) PS.set(p, { cmp: 0, att: 0, py: 0, ptd: 0, int: 0, car: 0, ry: 0, rtd: 0, rec: 0, recy: 0, rectd: 0, sk: 0, defint: 0, tk: 0, solo: 0, tfl: 0, pbu: 0, fga: 0, fgm: 0, fgLong: 0, xpa: 0, xpm: 0, punts: 0, puntY: 0, in20: 0, pan: 0, ska: 0, pen: 0, passLong: 0, rushLong: 0, recLong: 0 }); return PS.get(p); };
  const D = [0, 1].map((i) => T[i].roster ? RS.depth(T[i].roster, T[i]) : null);
  // a receiving back is rare: it takes an elite overall AND elite hands (CTH) at once
  for (const i of [0, 1]) { const rb = D[i] && D[i].RB[0]; T[i].rbElite = rb ? clamp((RS.attrs(rb).CTH - 80) / 10, 0, 1) * clamp((rb.ovr - 82) / 8, 0, 1) : 0; }
  const injuries = [];
  const hurt = (i, p, mul = 1) => { if (!p || p.inj) return; const mind = RS.traits(p).mind; if (R() > .006 * mul * (mind === 'Injury prone' ? 1.9 : mind === 'Workhorse' ? .55 : 1)) return; p.inj = 1 + Math.floor(R() * R() * 6); injuries.push(`${p.name} (${T[i].abbr} ${p.pos === 'OL' ? (p.spot || 'OL') : p.pos}) hurt, out ${p.inj} wk`); D[i] = RS.depth(T[i].roster, T[i]); const nr = RS.ratings(T[i].roster, T[i]); for (const k in nr) T[i].r[k] = nr[k] + ((T[i].offAdj && T[i].offAdj[k]) || T[i].f); };   // keep staff bonus + form after injury
  const pickFrom = (od, mix) => { let x = R(); for (const [pos, w] of mix) { if ((x -= w) <= 0) { const a = od[pos]; if (!a) return a; const m = Math.min(a.length, pos === 'OL' ? 6 : 4), x2 = R(); return a[pos === 'OL' ? Math.floor(x2 * m) : x2 < .38 ? 0 : x2 < .68 ? Math.min(1, m - 1) : x2 < .88 ? Math.min(2, m - 1) : Math.min(3, m - 1)]; } } return od.LB && od.LB[0]; };
  // rotations: starters rest, backups get real snaps in packages (owner check Dec 17)
  const rot = (a, w) => { if (!a || !a.length) return null; let x = R(); for (let k = 0; k < Math.min(a.length, w.length); k++) { if ((x -= w[k]) <= 0) return a[k]; } return a[Math.min(a.length - 1, w.length - 1)]; };
  const tackle = (od, kind, yds) => { if (!od) return;
    const mix = kind === 'run' ? [['LB', .42], ['DT', .16], ['DE', .16], ['S', .16], ['CB', .10]] : [['CB', .34], ['S', .30], ['LB', .24], ['DE', .06], ['DT', .06]];
    const a = pickFrom(od, mix); if (!a) return; const A = ps(a); A.tk++;
    if (yds <= -2 || (yds < 0 && R() < .5)) A.tfl++;
    if (R() < .78) A.solo++; else { const b = pickFrom(od, mix); if (b && b !== a) ps(b).tk++; else A.solo++; } return a; };
  const spotPick = (d, w) => { let x = R(); for (let k = 0; k < Math.min(5, d.OL.length); k++) { if ((x -= w[k]) <= 0) return d.OL[k]; } return d.OL[4] || d.OL[0]; };
  const pancakes = (d, yds, ti) => { if (!d || !d.OL) return; const n = yds >= 15 ? (R() < .6 ? 2 : 1) : yds >= 5 ? (R() < .7 ? 1 : 0) : R() < .12 ? 1 : 0;
    for (let k = 0; k < n; k++) { const o = R() < .95 || !d.OL[5] ? spotPick(d, [.18, .22, .20, .22, .18]) : d.OL[5]; if (o) { ps(o).pan++; hurt(ti, o, .18); } } };   // interior mauls in the run game; OL plays ~95% of snaps (Dec 22/24) };
  const credit = (i, r) => {
    const d = D[i], od = D[1 - i]; if (!d) return;
    const qb = (g.q >= 4 && Math.abs(g.score[i] - g.score[1 - i]) >= 28 && d.QB[1]) ? d.QB[1] : d.QB[0];   // QB plays every snap -- except garbage time in a blowout
    if (r.sack) { const s = R() < .7 ? d && od && [...od.DE.slice(0, 2), ...od.DT.slice(0, 2)][Math.floor(R() * 4)] : od && od.LB[Math.floor(R() * 3)];
      if (s) { const S = ps(s); S.sk++; S.tk++; S.solo++; S.tfl++; }
      const o = d.OL && spotPick(d, [.30, .16, .14, .16, .24]); if (o) { ps(o).ska++; hurt(i, o, .3); }   // blindside LT gives up the most sacks, center the fewest
      if (qb) { const Q = ps(qb); Q.car++; Q.ry += r.yds; } hurt(i, qb, .45); if (s) hurt(1 - i, s, .35); return { def: s && s.name, qb: qb && qb.name }; }
    if (r.pass) {
      const q = ps(qb); q.att++; if (r.int) { q.int++; const t = R() < .8 ? [...od.CB.slice(0, 3), ...od.S.slice(0, 2)][Math.floor(R() * 5)] : od.LB[Math.floor(R() * 3)]; if (t) ps(t).defint++; return { def: t && t.name, qb: qb && qb.name }; }
      if (!r.comp) { if (od && R() < .45) { const b = R() < .22 ? pickFrom(od, [['DE', .6], ['DT', .4]]) : pickFrom(od, [['CB', .5], ['S', .3], ['LB', .2]]);
        if (b) ps(b).pbu++; } return { qb: qb && qb.name }; }
      const tgt = r.who === 'RB' ? rot(d.RB, [.72, .22, .06]) : r.who === 'TE' ? rot(d.TE, [.68, .24, .08]) : rot(d.WR, [.34, .26, .20, .12, .08]);
      q.cmp++; q.py += r.yds; q.passLong = Math.max(q.passLong, r.yds); if (tgt) { const t = ps(tgt); t.rec++; t.recy += r.yds; t.recLong = Math.max(t.recLong, r.yds); if (r.td) { t.rectd++; } } if (r.td) q.ptd++; if (!r.td) { const tk = tackle(od, 'pass', r.yds); if (tk) hurt(1 - i, tk, .45); }
      hurt(i, tgt); return { name: tgt && tgt.name, qb: qb && qb.name };
    }
    const c = r.who === 'QB' ? qb : rot(d.RB, [.58, .28, .14]); if (r.who === 'QB') g.qbCar[i] = (g.qbCar[i] || 0) + 1; if (!c) return { qb: qb && qb.name };
    const t = ps(c); t.car++; t.ry += r.yds; t.rushLong = Math.max(t.rushLong, r.yds); if (r.td) t.rtd++; if (!r.td) { const tk = tackle(od, 'run', r.yds); if (tk) hurt(1 - i, tk, .45); } pancakes(d, r.yds, i); hurt(i, c); return { name: c.name, qb: qb && qb.name };
  };
  const g = { q: 1, clock: 900, pos: R() < .5 ? 0 : 1, score: [0, 0], down: 1, togo: 10, ball: 25, st: [newTeamStats(), newTeamStats()], log: [], events: [], pbp: [], pbpNames: [], ot: 0, qbCar: [0, 0] };
  // Simbot View highlights (owner Dec 22): scoring plays, turnovers and big plays, recorded as they happen.
  // Compact rows [quarter, clock, creditedTeam, type, text, homeScore, awayScore, ball, yards,
  // offenseTeam, down, togo, preHomeScore, preAwayScore]. Credited team is who made the play
  // (scorer / interceptor / sacker / recoverer); offenseTeam is who had the ball at the snap.
  // They differ on sacks, picks, fumbles and safeties -- Simbot must never draw the credited
  // defense as the offense. Recording only -- no RNG use.
  const ev = (type, team, txt, ball, yds, x) => { x = x || {}; if (g.events.length < 80) g.events.push([g.q, Math.max(0, Math.round(g.clock)), team, type, txt,
    x.hs == null ? g.score[0] : x.hs, x.aws == null ? g.score[1] : x.aws,
    Math.round(ball == null ? g.ball : ball), Math.round(yds || 0),
    x.off == null ? g.pos : x.off, x.down == null ? g.down : x.down, x.togo == null ? g.togo : x.togo,
    x.preHs == null ? g.score[0] : x.preHs, x.preAws == null ? g.score[1] : x.preAws]); };
  // Every-play recording (owner Dec 26: "a version that shows the whole game, every play").
  // Compact rows [quarter, clock, offense, down, togo, ball, type, yards, homeScore, awayScore,
  // nameIdx, auxIdx] with a per-game name dictionary -- ~35 bytes a snap in JSON instead of
  // ~90 with text, so a full game day of play-by-play stays under a megabyte. Score fields are
  // finalized after the play resolves (TD row = score after the TD, before the try; the try is
  // its own row). Recording only -- no RNG use, sim outcomes unchanged.
  const CALLS = ['inside-run', 'outside-run', 'qb-run', 'rpo-run', 'rpo-pass', 'screen', 'short', 'medium', 'deep', 'pa-medium', 'pa-deep', 'gadget'];
  const pbpNameMap = new Map();
  const pn = n => { if (!n) return -1; if (!pbpNameMap.has(n)) { pbpNameMap.set(n, g.pbpNames.length); g.pbpNames.push(n); } return pbpNameMap.get(n); };
  let lastPbp = null;
  const pbp = (type, off, ball, yds, down, togo, name, aux) => {
    const row = [g.q, Math.max(0, Math.round(g.clock)), off, down || 0, Math.max(0, Math.round(togo || 0)),
      Math.max(0, Math.min(100, Math.round(ball == null ? g.ball : ball))), type, Math.round(yds || 0), g.score[0], g.score[1], pn(name), pn(aux)];
    g.pbp.push(row); lastPbp = row; return row; };
  const pbpScore = () => { if (lastPbp) { lastPbp[8] = g.score[0]; lastPbp[9] = g.score[1]; } };
  const firstRecv = g.pos;
  const L = (t) => opts.log && g.log.push(`Q${g.q} ${Math.floor(g.clock / 60)}:${String(Math.round(g.clock % 60)).padStart(2, '0')} ${t}`);
  const retMul = (i, kind) => { if (!T[i].roster) return 1; const p = RS.returner(T[i].roster, T[i][kind]); return p ? clamp(1 + (RS.attrs(p).SPD - 82) / 25, .6, 1.6) : 1; };
  const kickoff = (to) => { g.inRz = false; g.pos = to; g.down = 1; g.togo = 10; g.ball = R() < .62 ? 25 : Math.round(clamp(22 + gauss() * 7 + (R() < .015 * retMul(to, 'kr') ? 60 : 0), 5, 100)); if (g.ball >= 100) { g.lastPlay = { name: null, yds: 100, ball: 2, off: to, down: 0, togo: 0 }; score(6, 'kick return TD'); } else { pbp('ko', to, g.ball, g.ball, 0, 0); g.st[g.pos].drives++; } };
  const score = (pts, what) => {
    const t = g.pos, preHs = g.score[0], preAws = g.score[1];
    // return TDs arrive here without a scrimmage row yet (kick/punt return, pick-six and
    // fumble-return rows were already recorded and re-typed by their branches)
    if (pts === 6 && !(lastPbp && ['td-pass', 'td-run', 'td-ret', 'pick6', 'fumtd'].includes(lastPbp[6]))) {
      const lp = g.lastPlay || {}; pbp('td-ret', t, lp.ball, lp.yds, lp.down, lp.togo, lp.name); }
    g.score[t] += pts; g.st[t].pts += pts; pbpScore();
    if (pts === 6) {
      // XP or 2 (go for 2 when down by 2 / 5 / 9 late) -- the try is its own play on the reel
      const diff = g.score[t] - g.score[1 - t];
      const two = g.q >= 4 && [-2, -5, -9, 1, -10].includes(diff);
      if (two) { const ok = R() < .45; if (ok) { g.score[t] += 2; g.st[t].pts += 2; } pbp(ok ? '2pt' : '2pt-miss', t, 97, 3, 0, 0); }
      else { const k = D[t] && D[t].K && D[t].K[0]; if (k) { ps(k).xpa++; } const ok = R() < .97; if (ok) { g.score[t] += 1; g.st[t].pts += 1; if (k) ps(k).xpm++; } pbp(ok ? 'xp' : 'xp-miss', t, 97, 20, 0, 0, k && k.name); }
      pbpScore();
    }
    L(`${T[t].name} ${what}. ${T[0].abbr} ${g.score[0]}, ${T[1].abbr} ${g.score[1]}`);
    { const lp = g.lastPlay || {}; const type = pts === 3 ? 'fg' : /TD catch/.test(what) ? 'td-pass' : /TD run/.test(what) ? 'td-run' : 'td-ret';
      const who = lp.name && (type === 'fg' || type.startsWith('td-')) ? lp.name + ' ' : '';
      const eff = (type === 'td-pass' || type === 'td-run') && lp.ball != null ? Math.max(1, Math.min(lp.yds || 1, 100 - lp.ball)) : lp.yds;
      const txt = type === 'td-pass' ? `${who}${eff}-yard TD catch${lp.qb && lp.qb !== lp.name ? ' from ' + lp.qb : ''}` : type === 'td-run' ? `${who}${eff}-yard TD run` : `${who}${what}`;
      ev(type, t, txt.replace(/\s+/g, ' ').trim(), lp.ball, eff, { off: lp.off == null ? t : lp.off, down: lp.down, togo: lp.togo, preHs, preAws }); g.lastPlay = null; }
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
    pbpScore();   // previous play's score is settled by now (try/kickoff rows included)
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
          { const otType = r.int ? 'int' : r.fum ? 'fum' : r.sack ? 'sack' : ball + r.yds >= 100 ? (r.pass ? 'td-pass' : 'td-run') : r.pass ? (r.comp ? 'pass' : 'inc') : 'run';
            const row = pbp(otType, t, ball, r.yds, down, togo); row[0] = 4 + g.ot; row[1] = 0;
            row[12] = CALLS.indexOf(call); row[13] = Object.keys(OFF).indexOf(off.off);
            row[8] = g.score[0] + a[0]; row[9] = g.score[1] + a[1]; }
          if (r.int || r.fum) { done = true; break; }
          const otBall = ball; ball += r.yds; togo -= r.yds;
          if (ball >= 100) { const got = g.ot >= 3 ? 6 + (R() < .45 ? 2 : 0) : 7; /* Dec 28 OT3 fix */ a[t] += got;
            if (lastPbp) { lastPbp[8] = g.score[0] + a[0]; lastPbp[9] = g.score[1] + a[1]; }
            ev(r.pass ? 'td-pass' : 'td-run', t, `Overtime ${r.pass ? 'TD catch' : 'TD run'}`, otBall, 100 - otBall,
              { off: t, down, togo: togo + r.yds, hs: g.score[0] + (t === 0 ? a[0] : 0), aws: g.score[1] + (t === 1 ? a[1] : 0),
                preHs: g.score[0] + (t === 0 ? a[0] - got : 0), preAws: g.score[1] + (t === 1 ? a[1] - got : 0) });
            done = true; break; }
          if (togo <= 0) { down = 1; togo = Math.min(10, 100 - ball); } else down++;
          if (down === 4) { if (100 - ball <= 3 && togo <= 2 && R() < .5) continue; const dist = 117 - ball;
            { const ok = R() < fgProb(dist, off.r.k); if (ok) a[t] += 3;
              const row = pbp(ok ? 'fg' : 'fg-miss', t, ball, dist, 4, togo); row[0] = 4 + g.ot; row[1] = 0;
              row[8] = g.score[0] + a[0]; row[9] = g.score[1] + a[1];
              if (ok) {
              ev('fg', t, `Overtime ${dist}-yard field goal`, ball, dist,
                { off: t, down: 4, togo, hs: g.score[0] + (t === 0 ? a[0] : 0), aws: g.score[1] + (t === 1 ? a[1] : 0),
                  preHs: g.score[0] + (t === 0 ? a[0] - 3 : 0), preAws: g.score[1] + (t === 1 ? a[1] - 3 : 0) }); } }
            done = true; }
        }
      }
      g.score[0] += a[0]; g.score[1] += a[1]; g.st[0].pts += a[0]; g.st[1].pts += a[1]; L(`OT${g.ot}: ${a[0]}-${a[1]}`);
      continue;
    }
    const off = T[g.pos], def = T[1 - g.pos], S = g.st[g.pos], lead = g.score[g.pos] - g.score[1 - g.pos];
    // 4th down
    if (g.down === 4) {
      const dist = 117 - g.ball, late = g.q === 4 && g.clock < 300;
      const goFor = (g.togo <= 1 && g.ball >= 40) || (g.togo <= 3 && g.ball >= 55 && g.ball <= 70) || (late && lead < 0 && (lead >= -8 || g.clock < 120)) || (g.togo <= 2 && g.ball >= 75) || (g.togo <= 4 && g.ball >= 92) || ((planOf(off).go >= 2 && ((g.togo <= 3 && g.ball >= 35) || (g.togo <= 1 && g.ball >= 25))) || (planOf(off).go === 1 && g.togo <= 3 && g.ball >= 35));
      if (!goFor && dist <= 53 && g.ball >= 58) {
        S.fga++; const ok = R() < fgProb(dist, off.r.k); g.clock -= 5; { const k = D[g.pos] && D[g.pos].K && D[g.pos].K[0]; if (k) { const K = ps(k); K.fga++; if (ok) { K.fgm++; K.fgLong = Math.max(K.fgLong, dist); } } }
        { const kk = D[g.pos] && D[g.pos].K && D[g.pos].K[0]; pbp(ok ? 'fg' : 'fg-miss', g.pos, g.ball, dist, 4, g.togo, kk && kk.name); }
        if (ok) { S.fgm++; const kk = D[g.pos] && D[g.pos].K && D[g.pos].K[0]; g.lastPlay = { name: kk && kk.name, yds: dist, ball: g.ball, off: g.pos, down: 4, togo: g.togo }; score(3, `${dist}-yard field goal`); } else { L(`${off.name} misses a ${dist}-yard field goal`); turnover(Math.max(g.ball - 7, 20)); }
        continue;
      }
      if (!goFor) {
        S.punts++; g.clock -= 8; const net = Math.round(clamp(39 + gauss() * 7, 20, 60)); { const pu = D[g.pos] && D[g.pos].P && D[g.pos].P[0]; if (pu) { const PU = ps(pu); PU.punts++; PU.puntY += net + 5; if (g.ball + net >= 80 && g.ball + net < 100) PU.in20++; } }
        let spot = g.ball + net; spot = spot >= 100 ? 80 : spot;
        const puntFrom = g.pos, puntBall = g.ball, punter = D[g.pos] && D[g.pos].P && D[g.pos].P[0];
        L(`${off.name} punts`); const puntRow = pbp('punt', puntFrom, puntBall, net + 5, 4, g.togo, punter && punter.name); turnover(spot);
        if (R() < .008 * retMul(g.pos, 'pr')) { g.lastPlay = { name: null, yds: g.ball, ball: Math.max(2, 100 - g.ball), off: g.pos, down: 0, togo: 0 };
          puntRow[6] = 'td-ret'; puntRow[2] = g.pos; puntRow[3] = 0; puntRow[4] = 0; puntRow[5] = Math.max(2, 100 - g.ball); puntRow[7] = g.ball; lastPbp = puntRow;
          score(6, 'punt return TD'); }
        else if (net >= 52 || (spot >= 88 && spot < 100)) ev('punt', puntFrom, `${punter ? punter.name + ' ' : ''}${net + 5}-yard punt${spot >= 80 && spot < 100 ? ', downed inside the 20' : ''}`, puntBall, net, { off: puntFrom, down: 4, togo: g.togo });
        continue;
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
      pbp('pen', g.pos, g.ball, y, g.down, g.togo, name, offFoul ? off.name : def.name);
      g.ball += y; g.togo -= y;
      if (g.down === 3) S.third--; if (g.down === 4) S.fourth--;
      if (g.togo <= 0 || auto) { if (g.down === 3) { S.third++; S.thirdC++; } if (g.down === 4) { S.fourth++; S.fourthC++; } g.down = 1; g.togo = Math.min(10, 100 - g.ball); }
      continue;
    }
    const call = callPlay(g, off, def), r = runPlay(g, off, def, call), was = { down: g.down, togo: g.togo }, ballAt = g.ball;
    if (r.yds > 0) r.yds = Math.min(r.yds, 100 - g.ball); else if (r.yds < 0) r.yds = Math.max(r.yds, -g.ball);   // Dec 28: no phantom yards past the goal line in player/team stats
    S.plays++;
    r.td = !r.int && !r.sack && !(r.fum) && g.ball + r.yds >= 100;
    const who = credit(g.pos, r) || {};
    const playRow = pbp(r.sack ? 'sack' : r.int ? 'int' : r.td ? (r.pass ? 'td-pass' : 'td-run')
      : r.pass ? (r.comp ? 'pass' : 'inc') : 'run', g.pos, ballAt, r.yds, was.down, was.togo,
      who.name || who.def || who.qb, r.pass && who.name && who.qb !== who.name ? who.qb : who.def);
    playRow[12] = CALLS.indexOf(call); playRow[13] = Object.keys(OFF).indexOf(off.off);
    g.lastPlay = { name: who.name, qb: who.qb, yds: Math.max(0, Math.round(r.yds)), ball: ballAt, off: g.pos, down: was.down, togo: was.togo };
    if (!r.td && r.sack) ev('sack', 1 - g.pos, `${who.def ? who.def + ' ' : ''}sacks ${who.qb || off.name} for ${Math.abs(Math.round(r.yds))}`, ballAt, r.yds, { off: g.pos, down: was.down, togo: was.togo });
    else if (!r.td && !r.int && !r.fum && r.pass && r.comp && r.yds >= 35) ev('big-pass', g.pos, `${who.qb ? who.qb + ' to ' : ''}${who.name || r.who} for ${Math.round(r.yds)}`, ballAt, r.yds);
    else if (!r.td && !r.fum && !r.pass && r.yds >= 30) ev('big-run', g.pos, `${who.name || r.who} breaks free for ${Math.round(r.yds)}`, ballAt, r.yds);
    // clock: runoff by tempo, hurry-up when behind late / two-minute drill
    let run = OFF[off.off].tempo + 2 + planOf(off).tempo + gauss() * 4;
    if ((g.q === 2 || g.q === 4) && g.clock < 120 && lead <= 0) run = 14;
    if (g.q === 4 && lead > 0 && g.clock < 360) run = 40;
    if (r.inc || r.int) run = 7;
    const runoff = (r.inc || r.int) ? clamp(run, 5, 42) : clamp(run, 16, 40);   // even blistering tempo needs ~16s a snap
    g.clock -= runoff; S.top += runoff;
    if (r.int) { S.int++; S.passA++; L(`${off.name} INTERCEPTED (${call})`);
      const intSpot = clamp(g.ball + 8 + Math.round(R() * 10), 1, 99), offTeam = g.pos;
      turnover(intSpot); const pick = R() < .09;
      if (!pick) ev('int', 1 - offTeam, `${who.def ? who.def + ' ' : ''}intercepts ${who.qb || off.name}`, ballAt, intSpot - ballAt, { off: offTeam, down: was.down, togo: was.togo });
      if (pick) { g.ball = 100; g.lastPlay = { name: who.def, yds: intSpot, ball: Math.max(2, 100 - intSpot), off: 1 - offTeam, down: was.down, togo: was.togo };
        playRow[6] = 'pick6'; lastPbp = playRow; score(6, 'pick-six'); } continue; }
    if (r.sack) { S.sacks++; S.yds += r.yds; S.rushA++; S.rushY += r.yds; }   // NCAA: sack = QB rush loss, so Total = Pass + Rush
    if (r.pass && !r.sack) { S.passA++; if (r.comp) { S.passC++; S.passY += r.yds; } }
    if (!r.pass) { S.rushA++; S.rushY += r.yds; }
    if (!r.sack) S.yds += r.yds;
    if (r.fum && R() < .55) { S.fumL++; L(`${off.name} FUMBLE lost`); playRow[6] = 'fum';
      const fumSpot = clamp(g.ball + r.yds, 1, 99), offTeam = g.pos; turnover(fumSpot);
      if (R() < .07) { g.lastPlay = { name: null, yds: fumSpot, ball: Math.max(2, 100 - fumSpot), off: 1 - offTeam, down: was.down, togo: was.togo };
        playRow[6] = 'fumtd'; lastPbp = playRow; score(6, 'fumble return TD'); }
      else ev('fum', 1 - offTeam, `${def.name} recovers the ${off.name} fumble`, ballAt, r.yds, { off: offTeam, down: was.down, togo: was.togo }); continue; }
    if (r.fum) playRow[11] = pn('fumble, recovered by the offense');
    g.ball += r.yds; g.togo -= r.yds;
    if (g.ball >= 80 && g.ball < 100 && !g.inRz) { g.inRz = true; S.rz++; }   // a TD from outside the 20 is not a red-zone trip
    if (g.ball >= 100) { if (g.inRz) S.rzTD++; if (r.pass) S.passTD++; else S.rushTD++; score(6, `${r.who} ${r.pass ? 'TD catch' : 'TD run'}`); continue; }
    if (g.ball <= 0) { playRow[6] = 'safety'; const preHs = g.score[0], preAws = g.score[1], offTeam = g.pos;
      g.score[1 - g.pos] += 2; g.st[1 - g.pos].pts += 2; L('Safety');
      ev('safety', 1 - offTeam, `${def.name} safety — tackled in the end zone`, ballAt, r.yds, { off: offTeam, down: was.down, togo: was.togo, preHs, preAws });
      lastPbp = playRow; pbpScore();
      kickoff(1 - offTeam); continue; } // simplified free kick
    if (g.togo <= 0) { S.fd++; if (was.down === 3) S.thirdC++; if (was.down === 4) { S.fourthC++; if (g.q === 4) ev(r.pass ? 'fourth-pass' : 'fourth-run', g.pos, `${off.name} converts on fourth down`, ballAt, r.yds, { off: g.pos, down: 4, togo: was.togo }); } g.down = 1; g.togo = Math.min(10, 100 - g.ball); }
    else if (++g.down > 4) { L(`${off.name} turned over on downs`); turnover(g.ball); }
  }
  pbpScore();
  return { score: g.score, st: g.st, log: g.log, events: g.events, pbp: g.pbp, pbpNames: g.pbpNames, ot: g.ot, players: PS, injuries, teams: T };
}
function fgProb(dist, k) { return clamp(1.02 - Math.max(0, dist - 22) * .0115 - Math.max(0, dist - 45) * .012 + edge(k, 70) * .05, .05, .99); }

module.exports = { PLANS, OPLANS, DPLANS, TEMPOS, PLAN_ALIASES, planName, fitOf, dfitOf, playGame, OFF, DEF, setSeed };
