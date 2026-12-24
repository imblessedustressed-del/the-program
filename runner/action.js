// Game-day worker (GitHub Actions): Supabase edge functions only get ~2 s of CPU, too little to play a game day.
// 1) edge publish phase=apply (applies ADs' actions)  2) fetch state, play one game day here
// 3) store state + game rows  4) edge publish phases main/recruits/coaches (each a fresh
// edge CPU budget; one all-in-one publish died WORKER_RESOURCE_LIMIT Dec 24, runs #58-61).
// Phase encoding for the deployed edge function: publish+auto=apply, publish=main,
// publish+repoll=recruits, publish+auto+repoll=coaches (see runner/core.js).
const fs = require('fs');
const URL0 = 'https://zvvratnamsheikbroixu.supabase.co', ANON = 'sb_publishable_4Z8diXh-IRmori8goTVEcw_RBj4L5ZL', K = process.env.RUNNER_KEY;
const GAME_DAYS = [0, 1, 2, 3, 4, 5, 6];
const rpc = async (fn, body) => { const r = await fetch(`${URL0}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: ANON, 'content-type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + t.slice(0, 300)); return t ? JSON.parse(t) : null; };
const edge = async q => { const r = await fetch(`${URL0}/functions/v1/runner${q}`, { method: 'POST', headers: { 'x-runner-key': K } }); const t = await r.text(); console.log('edge', q, r.status, t.slice(0, 300)); if (!r.ok) throw new Error('edge ' + r.status); return JSON.parse(t); };
(async () => {
  const force = process.argv.includes('--force');
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })), wd = now.getDay();
  // Game slots: 8:00 AM and 8:00 PM Central (core.js shifts the clock back 8 hours, so 8 AM-7:59 PM = 'am', 8 PM-7:59 AM = 'pm').
  // The workflow is called every 10 minutes because GitHub delays scheduled runs; a cheap check skips runs whose slot already played.
  if (!force) {
    const sh = new Date(now.getTime() - 8 * 3600e3), day = sh.getFullYear() + '-' + String(sh.getMonth() + 1).padStart(2, '0') + '-' + String(sh.getDate()).padStart(2, '0'), slot = sh.getHours() < 12 ? 'am' : 'pm';
    const st = await rpc('runner_slot', { k: K }) || {}, n = st.night || {};
    if (n.d === day && n[slot]) return console.log('slot', day, slot, 'already played');
  }
  await edge('?publish=1&auto=1');   // apply phase
  const state = await rpc('runner_fetch', { k: K });
  const peek = JSON.parse(state);
  if (peek.pendingGames && peek.pendingGames.length) {   // Dec 24 #65: a round was played+stored but publish died.
    // Publish it only -- playing another day would overwrite pendingGames and lose that round's box scores.
    console.log('unpublished round in state:', peek.pendingGames.length, 'games, season', peek.season, 'round', peek.round, '-- publish only, no new game day');
    await edge('?publish=1');
    await edge('?publish=1&init=1');
    await edge('?publish=1&init=1&auto=1');
    await edge('?publish=1&init=1&repoll=1');
    await edge('?publish=1&init=1&auto=1&repoll=1');
    await edge('?publish=1&repoll=1');
    await edge('?publish=1&auto=1&repoll=1');
    return console.log('pending round published');
  }
  if (!force && peek.phase === 'regular' && !GAME_DAYS.includes(wd)) return console.log('not a game day');
  (0, eval)(fs.readFileSync(__dirname + '/../runner-bundle.js', 'utf8') + ';globalThis.RUNNER=RUNNER;');
  let saved = null, games = [];
  // the real managers, so ADs' schools stay human (their recruiting boards, job offers, hot seat); managers writes are replayed after the state is stored
  const MGRS = await rpc('runner_managers', { k: K }) || [], mgrOps = [];
  const q = t => { let up = null; const c = { select() { return c }, eq(col, v) { if (up && col === 'user_id') up.uid = v; return c }, neq() { return c }, in() { return c }, order() { return c }, limit() { return c }, is() { return c }, or() { return c }, not(col) { if (up && col === 'offers') up.clearOffers = true; return c }, gte() { return c }, lt() { return c }, maybeSingle() { return c },
    insert(r) { if (t === 'games') games.push(...[].concat(r)); return c }, upsert() { return c }, update(p) { if (t === 'managers') { up = { p }; mgrOps.push(up); } return c }, delete() { return c }, then(res) { res({ data: t === 'actions' ? [] : t === 'managers' ? MGRS : null, error: null }) } }; return c; };
  const db = { from: q, rpc: async (n, a) => n === 'runner_state_get' ? { data: state, error: null } : n === 'runner_state_put' ? (saved = a.body, { data: null, error: null }) : { data: null, error: null } };
  const r = await RUNNER.run(db, { auto: !force });
  console.log('step', JSON.stringify(r).slice(0, 300));
  if (!saved) return console.log('nothing to play');
  const S = JSON.parse(saved); S.pendingGames = games; for(let i=0;;i++){try{await rpc('runner_store',{k:K,body:JSON.stringify(S)});break}catch(e){if(i>=4)throw e;console.log('store retry',i+1,e.message);await new Promise(r=>setTimeout(r,15000*(i+1)))}}
  if (mgrOps.length) console.log('managers updates', await rpc('runner_mgr_apply', { k: K, ops: mgrOps.map(o => ({ p: o.p, uid: o.uid, clearOffers: !!o.clearOffers })) }));
  await edge('?publish=1');                 // main: stats/league/games/news
  await edge('?publish=1&init=1');          // teams first half (init is phase encoding only, core guards it)
  await edge('?publish=1&init=1&auto=1');   // teams second quarter
  await edge('?publish=1&init=1&repoll=1'); // teams third quarter
  await edge('?publish=1&init=1&auto=1&repoll=1'); // teams fourth quarter
  await edge('?publish=1&repoll=1');        // recruits
  await edge('?publish=1&auto=1&repoll=1'); // coaches
})().catch(e => { console.error(e); process.exit(1); });
