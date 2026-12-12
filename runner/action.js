// Game-day worker (GitHub Actions): Supabase edge functions only get ~2 s of CPU, too little to play a game day.
// 1) edge publish (applies ADs' actions)  2) fetch state, play one game day here  3) store state + game rows  4) edge publish (writes everything)
const fs = require('fs');
const URL0 = 'https://zvvratnamsheikbroixu.supabase.co', ANON = 'sb_publishable_4Z8diXh-IRmori8goTVEcw_RBj4L5ZL', K = process.env.RUNNER_KEY;
const GAME_DAYS = [0, 1, 2, 3, 4, 5, 6];
const rpc = async (fn, body) => { const r = await fetch(`${URL0}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: ANON, 'content-type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + t.slice(0, 300)); return t ? JSON.parse(t) : null; };
const edge = async q => { const r = await fetch(`${URL0}/functions/v1/runner${q}`, { method: 'POST', headers: { 'x-runner-key': K } }); const t = await r.text(); console.log('edge', q, r.status, t.slice(0, 300)); if (!r.ok) throw new Error('edge ' + r.status); return JSON.parse(t); };
(async () => {
  const force = process.argv.includes('--force');
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })), wd = now.getDay();
  await edge('?publish=1');
  const state = await rpc('runner_fetch', { k: K });
  const peek = JSON.parse(state);
  if (!force && peek.phase === 'regular' && !GAME_DAYS.includes(wd)) return console.log('not a game day');
  (0, eval)(fs.readFileSync(__dirname + '/../runner-bundle.js', 'utf8') + ';globalThis.RUNNER=RUNNER;');
  let saved = null, games = [];
  const q = t => { const c = { select() { return c }, eq() { return c }, neq() { return c }, in() { return c }, order() { return c }, limit() { return c }, is() { return c }, or() { return c }, not() { return c }, gte() { return c }, lt() { return c }, maybeSingle() { return c },
    insert(r) { if (t === 'games') games.push(...[].concat(r)); return c }, upsert() { return c }, update() { return c }, delete() { return c }, then(res) { res({ data: t === 'actions' ? [] : null, error: null }) } }; return c; };
  const db = { from: q, rpc: async (n, a) => n === 'runner_state_get' ? { data: state, error: null } : n === 'runner_state_put' ? (saved = a.body, { data: null, error: null }) : { data: null, error: null } };
  const r = await RUNNER.run(db, { auto: !force });
  console.log('step', JSON.stringify(r).slice(0, 300));
  if (!saved) return console.log('nothing to play');
  const S = JSON.parse(saved); S.pendingGames = games; await rpc('runner_store', { k: K, body: JSON.stringify(S) });
  await edge('?publish=1');
})().catch(e => { console.error(e); process.exit(1); });
