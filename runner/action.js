// Game-day worker (GitHub Actions): Supabase edge functions only get ~2 s of CPU, too little to play a game day.
// 1) edge publish phase=apply (applies ADs' actions)  2) fetch state, play one game day here
// 3) store state + game rows  4) edge publish phases main/recruits/coaches (each a fresh
// edge CPU budget; one all-in-one publish died WORKER_RESOURCE_LIMIT Dec 24, runs #58-61).
// Phase encoding for the deployed edge function: publish+auto=apply, publish=main,
// publish+repoll=recruits, publish+auto+repoll=coaches (see runner/core.js).
const fs = require('fs');
const URL0 = 'https://zvvratnamsheikbroixu.supabase.co', ANON = 'sb_publishable_4Z8diXh-IRmori8goTVEcw_RBj4L5ZL', K = process.env.RUNNER_KEY;
const GAME_DAYS = [0, 1, 2, 3, 4, 5, 6];
const rpc = async (fn, body) => { const r = await fetch(`${URL0}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: ANON, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) }); const t = await r.text(); if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + t.slice(0, 300)); return t ? JSON.parse(t) : null; };
const edge = async q => { const r = await fetch(`${URL0}/functions/v1/runner${q}`, { method: 'POST', headers: { 'x-runner-key': K }, signal: AbortSignal.timeout(60000) }); const t = await r.text(); console.log('edge', q, r.status, t.slice(0, 300)); if (!r.ok) throw new Error('edge ' + r.status + ' ' + t.slice(0, 200)); return JSON.parse(t); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const storeOnce = async body => {
  const r = await fetch(`${URL0}/rest/v1/rpc/runner_store`, { method: 'POST', headers: { apikey: ANON, 'content-type': 'application/json' }, body: JSON.stringify({ k: K, body }), signal: AbortSignal.timeout(30000) });
  const t = await r.text(); if (!r.ok) throw new Error('runner_store ' + r.status + ' ' + t.slice(0, 200)); };
const store = async (body, tries = 4) => {   // Dec 30 run #108: whole state + 133 pending boxes timed out on every retry.
  // Log payload size, retry briefly (a statement timeout is mostly
  // deterministic -- six long retries only pile load on the DB), and let
  // the chunked caller split pending games instead of resending megabytes.
  const mb = (Buffer.byteLength(body) / 1048576).toFixed(2);
  for (let i = 0;; i++) { try { await storeOnce(body); console.log('store ok', mb, 'MB'); return; }
    catch (e) { if (i >= tries - 1) throw e; const wait = [2000, 5000, 10000][i] || 10000;
      console.log('store retry', i + 1, mb, 'MB', e.message, 'wait', wait); await sleep(wait); } } };
// Store a played day without ever putting every box score in one state
// write: (1) commit the advanced state alone (slot marked, round advanced,
// publishPending set) so the day can never be lost to a pendingGames
// timeout; (2) attach pending games 16 at a time, publish main after each
// chunk, and split a chunk in half (16 -> 8 -> 4) if its store times out.
// pendingMore tells core main to light-return between chunks; if this
// process dies mid-chunks, publishPending heal rebuilds any missing rows
// from team game records (exact scores, seeded boxes) without replaying.
const storePlayedDay = async (S, games, afterCommit) => {
  S.pendingGames = null; S.pendingMore = games.length || null; S.pendingAt = Date.now(); S.publishPending = 1;
  await store(JSON.stringify(S));
  if (afterCommit) await afterCommit();
  const publishChunk = async (chunk, remainingAfter) => {
    try {
      const cur = { ...S };   // reuse local state: per-chunk full fetch was half the state traffic
      cur.pendingGames = chunk; cur.pendingMore = remainingAfter || null; cur.pendingAt = Date.now(); cur.publishPending = 1;
      await store(JSON.stringify(cur), 2);
    } catch (e) {
      if (chunk.length > 4 && /timeout|canceling statement|runner_store 500|abort/i.test(e.message || '')) {
        const h = Math.ceil(chunk.length / 2);
        console.log('store chunk split', chunk.length, '->', h, '+', chunk.length - h, e.message);
        await publishChunk(chunk.slice(0, h), remainingAfter + chunk.length - h);
        return publishChunk(chunk.slice(h), remainingAfter);
      }
      throw e;
    }
    console.log('publish pending chunk', chunk.length, 'games,', remainingAfter, 'still held by worker');
    try { await edge('?publish=1'); }   // main only: inserts this chunk, light-returns while pendingMore > 0
    catch (e) {   // Dec 30 cleanup: an edge timeout mid-chunk must not kill the run -- split and republish (core dedupes rows already in)
      if (chunk.length <= 2) throw e;
      const h = Math.ceil(chunk.length / 2);
      console.log('publish chunk split', chunk.length, '->', h, '+', chunk.length - h, e.message);
      await publishChunk(chunk.slice(0, h), remainingAfter + chunk.length - h);
      return publishChunk(chunk.slice(h), remainingAfter); }
  };
  for (let i = 0; i < games.length; i += 16)
    await publishChunk(games.slice(i, i + 16), Math.max(0, games.length - i - 16));
};
const publishAll = async (skipMain = false) => {
  // Dec 24 #67: teams2 statement timeout stopped publishAll cold -- recruits/
  // coaches never ran, standings half-stale. Every phase now runs even if an
  // earlier one dies; failed phases retry once at the end (all idempotent).
  const phases = ['?publish=1', '?publish=1&init=1', '?publish=1&init=1&auto=1',
    '?publish=1&init=1&repoll=1', '?publish=1&init=1&auto=1&repoll=1',
    '?publish=1&repoll=1', '?publish=1&auto=1&repoll=1'];
  // Dec 29 GD14: main now inserts game rows in batches of 48 per edge
  // invocation (finale round died whole); loop the publish phases in this
  // same run until pendingGames drains and the latest round's rows are
  // verified complete (gamesHealOk), instead of waiting for a later
  // scheduled tick GitHub may drop for hours. Bounded; every phase is
  // idempotent and no game day can play from here.
  let lastFailed = [];
  for (let round = 0; ; round++) {
    let failed = [];
    // Round 0: every phase. Later rounds: main to drain game rows, plus any
    // phase that failed last round (Dec 30 #109: coaches timed out, the old
    // code threw before the drain loop, and 85 rows waited for a heal run).
    const todo = round ? [...new Set(['?publish=1', ...lastFailed])] : skipMain ? phases.slice(1) : phases;   // final chunk main already ran full main
    for (const q of todo) { try { await edge(q); } catch (e) { console.log('publish phase failed, will retry:', q, e.message); failed.push(q); } }
    lastFailed = failed;
    let peek = null;
    try { peek = JSON.parse(await rpc('runner_fetch', { k: K })); } catch (e) { console.log('publish drain check failed:', e.message); }
    if (!peek) { if (failed.length && round < 3) continue; if (failed.length) throw new Error('publish phases still failing: ' + failed.join(' ')); return; }
    const pending = (peek.pendingGames || []).length;
    const healOpen = peek.round > 0 && (peek.gamesHealOk || 0) < peek.season * 100 + peek.round + (peek.phase === 'post' && peek.pday >= 1 && peek.pday <= 4 ? peek.pday : 0);
    console.log('publish round', round + 1, 'pendingGames', pending, 'healOpen', healOpen, 'failed', failed.join(' ') || 'none', 'season', peek.season, 'round', peek.round, 'phase', peek.phase);
    if (!pending && !healOpen && !failed.length) {
      // Coaches phase no longer rewrites the whole multi-MB state just to
      // clear publishPending (that write timed out in #109); clear it here
      // from the GitHub worker, state alone, with retries. Failure only
      // means the next tick heals publish-only -- everything is published.
      if (peek.publishPending) { peek.publishPending = null; peek.pendingGames = null; peek.pendingMore = null;
        try { await store(JSON.stringify(peek)); console.log('publishPending cleared'); }
        catch (e) { console.log('publishPending clear failed, next tick heals:', e.message); } }
      return; }
    if (round >= 9) {   // bounded: 133 rows at 24/main = 6 mains worst case, plus phase retries
      if (failed.length || pending || healOpen) throw new Error('publish incomplete after ' + (round + 1) + ' rounds: pending ' + pending + ' healOpen ' + healOpen + ' failed ' + failed.join(' '));
      return; }
    await sleep(3000);
  }
};
(async () => {
  const force = process.argv.includes('--force');
  // Dec 24 #65 self-heal: an unpublished round in state publishes on the next
  // scheduled run even though its slot is already marked played -- check
  // pendingGames BEFORE the slot check, and never play over it.
  { const peek0 = JSON.parse(await rpc('runner_fetch', { k: K }));
    // Heal triggers: unpublished round, a publish that died mid-phases
    // (publishPending, cleared only by the last coaches phase), or the
    // one-time Dec 24 #67 partial publish (round 4 scores in, teams2 timed
    // out, recruits/coaches never ran, schedule migration maybe unlanded).
    const heal67 = peek0.season === 2 && peek0.round === 4 && !peek0.healDec24;
    const healDec26 = peek0.season === 2 && peek0.round === 9 && !peek0.healDec26Games;   // Dec 26: round 9 standings/polls in, game rows missing
    const healGames = peek0.round >= 0 && (peek0.gamesHealOk || 0) < peek0.season * 100 + peek0.round + (peek0.phase === 'post' && peek0.pday >= 1 && peek0.pday <= 4 ? peek0.pday : 0);   // + postseason night rows (Dec 29 night: Day 1 rows lost)   // Dec 29: latest round's rows not verified complete (finale flips phase to post, heal must still fire)
    if ((peek0.pendingGames && peek0.pendingGames.length) || peek0.publishPending || heal67 || healDec26 || healGames || !peek0.repFixDec30 || !peek0.deleteCoachPenisJan2Heal) {   // Jan 2: Coach Penis profile deletion applies on a heal tick, no game day/slot consumed; Heal marker (not the purge flag) gates this -- it is set below only after the edge apply phase has actually removed him, so a stale-bundle tick retries instead of marking done   // Dec 30: reputation recompute must apply on a heal tick, not wait for the 8 PM game (slot check below would skip it)
      console.log('heal publish only: pending', (peek0.pendingGames || []).length, 'publishPending', !!peek0.publishPending, 'heal67', heal67, 'healGames', healGames, 'season', peek0.season, 'round', peek0.round);
      await edge('?publish=1&auto=1');   // apply phase (preserves pendingGames)
      // GitHub-side full load so deferred migrations (Perfection schedule,
      // JMU bump, OL/ATH) actually land in state before publish -- edge
      // publish loads light/deferred and never runs them. No game played.
      const state0 = await rpc('runner_fetch', { k: K });
      (0, eval)(fs.readFileSync(__dirname + '/../runner-bundle.js', 'utf8') + ';globalThis.RUNNER=RUNNER;');
      let saved0 = null;
      const MGRS0 = await rpc('runner_managers', { k: K }) || [];
      const q0 = t => { const c = { select() { return c }, eq() { return c }, neq() { return c }, in() { return c }, order() { return c }, limit() { return c }, is() { return c }, or() { return c }, not() { return c }, gte() { return c }, lt() { return c }, maybeSingle() { return c },
        insert() { return c }, upsert() { return c }, update() { return c }, delete() { return c }, then(res) { res({ data: t === 'managers' ? MGRS0 : [], error: null }) } }; return c; };
      const db0 = { from: q0, rpc: async (n, a) => n === 'runner_state_get' ? { data: state0, error: null } : n === 'runner_state_put' ? (saved0 = a.body, { data: null, error: null }) : { data: null, error: null } };
      const coachStillThere = MGRS0.some(m => m.name === 'Coach Penis');   // snapshot BEFORE migrateOnly: its mock purge splices this same array, which would fake an absent result
      console.log('migrateOnly', JSON.stringify(await RUNNER.run(db0, { migrateOnly: true })).slice(0, 300), 'coachPenisStillThereAfterApply', coachStillThere);
      if (saved0) { const S0 = JSON.parse(saved0); S0.healDec24 = 1; S0.publishPending = 1;
        if (!coachStillThere) S0.deleteCoachPenisJan2Heal = 1; else console.log('Coach Penis still in managers after apply (stale edge bundle?); heal marker left unset, next tick retries');
        try { await store(JSON.stringify(S0)); } catch (e) { console.log('heal store failed, publishing anyway (next run re-heals):', e.message); } }   // #68: a timed-out heal store must not block publishAll -- ticker/standings heal is the point
      await publishAll();
      if(healGames && peek0.round===0){try{const S1=JSON.parse(await rpc('runner_fetch',{k:K}));S1.gamesHealOk=Math.max(S1.gamesHealOk||0,peek0.season*100);await store(JSON.stringify(S1));console.log('gamesHealOk marked for season setup',S1.gamesHealOk);}catch(e){console.log('gamesHealOk mark failed, heal retries next tick',e.message);}} return console.log('heal publish complete, no game day played');
    } }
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
  if (!force && peek.phase === 'regular' && !GAME_DAYS.includes(wd)) return console.log('not a game day');
  (0, eval)(fs.readFileSync(__dirname + '/../runner-bundle.js', 'utf8') + ';globalThis.RUNNER=RUNNER;');
  let saved = null, games = [];
  // the real managers, so ADs' schools stay human (their recruiting boards, job offers, hot seat); managers writes are replayed after the state is stored
  const MGRS = await rpc('runner_managers', { k: K }) || [], mgrOps = [];
  const q = t => { let up = null; const c = { select() { return c }, eq(col, v) { if (up && col === 'user_id') up.uid = v; return c }, neq() { return c }, in() { return c }, order() { return c }, limit() { return c }, is() { return c }, or() { return c }, not(col) { if (up && col === 'offers') up.clearOffers = true; return c }, gte() { return c }, lt() { return c }, maybeSingle() { return c },
    insert(r) { if (t === 'games') games.push(...[].concat(r)); return c }, upsert(r) { if (t === 'games') games.push(...[].concat(r)); return c }, update(p) { if (t === 'managers') { up = { p }; mgrOps.push(up); } return c }, delete() { return c }, then(res) { res({ data: t === 'actions' ? [] : t === 'managers' ? MGRS : null, error: null }) } }; return c; };   // Dec 30 cleanup ROOT CAUSE: core writes game rows via chunked() UPSERT; this mock used to swallow upserts, so exact boxes were lost every GitHub run and heal rebuilt 48 seeded rows at a time (#109)
  const db = { from: q, rpc: async (n, a) => n === 'runner_state_get' ? { data: state, error: null } : n === 'runner_state_put' ? (saved = a.body, { data: null, error: null }) : { data: null, error: null } };
  const r = await RUNNER.run(db, { auto: !force });
  console.log('step', JSON.stringify(r).slice(0, 300), 'exact game rows captured', games.length);
  if (!saved) return console.log('nothing to play');
  const S = JSON.parse(saved);
  await storePlayedDay(S, games, async () => {
    if (mgrOps.length) console.log('managers updates', await rpc('runner_mgr_apply', { k: K, ops: mgrOps.map(o => ({ p: o.p, uid: o.uid, clearOffers: !!o.clearOffers })) }));
  });
  await publishAll(games.length > 0);
})().catch(e => { console.error(e); process.exit(1); });
