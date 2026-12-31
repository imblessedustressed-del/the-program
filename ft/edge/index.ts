// Full Throttle edge function: race-day runner (pg_cron, x-runner-key) and owner actions (signed-in users).
// The engine is downloaded from the site each call, so pushing ft/engine.js updates the game.
import { createClient } from "npm:@supabase/supabase-js@2";
const SITE = "https://theprogramcfb.com/ft/";
const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-runner-key", "Content-Type": "application/json" };
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
let FT: any = null;
async function engine() {
  if (FT) return FT;
  const v = Date.now() / 300000 | 0; // refresh every 5 min
  const [tr, en] = await Promise.all([fetch(SITE + "tracks.js?v=" + v).then(r => r.text()), fetch(SITE + "engine.js?v=" + v).then(r => r.text())]);
  const g: any = {};
  new Function("globalThis", "var module=undefined;" + tr + "\n;globalThis.FT_TRACKS=FT_TRACKS;globalThis.FT_GEO=FT_GEO;")(g);
  new Function("globalThis", "var module=undefined;var require=undefined;" + en.replace(/\}\)\(typeof globalThis[^)]*\);\s*$/, "})(globalThis);"))(g);
  FT = g.FT; return FT;
}
const j = (o: any, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
async function key() { const { data, error } = await sb.rpc("ft_key"); if (error) throw error; return data as string; }
async function load(k: string) { const { data, error } = await sb.rpc("ft_fetch", { k }); if (error) throw error; return data && data[0] ? { v: data[0].v, L: data[0].data } : { v: -1, L: null }; }
async function store(k: string, v: number, L: any) { const { data, error } = await sb.rpc("ft_store", { k, old_v: v, d: L }); if (error) throw error; return data as number; }
async function publish(F: any, L: any, only?: string[]) {
  const ops: any[] = [sb.from("league").upsert({ id: 1, view: F.view(L), updated: new Date().toISOString() })];
  for (const s of (F.SERIES || ["cup", "f1"])) { if (!L[s]) continue;
    ops.push(sb.from("market").upsert({ series: s, data: F.marketView(L, s), updated: new Date().toISOString() }));
    for (const t of L[s].teams) if (t.owner && (!only || only.includes(t.owner))) ops.push(sb.from("team_private").upsert({ team: t.id, owner: t.owner, series: s, data: F.teamDetail(L, s, t), updated: new Date().toISOString() }));
  }
  const res = await Promise.all(ops); for (const r of res) if (r.error) throw r.error;
}
function slotKey() { // 8:00 AM-7:59 PM Central = am slot, 8 PM-7:59 AM = pm slot (clock shifted back 8 hours)
  const d = new Date(Date.now() - 8 * 3600e3); const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false }).formatToParts(d);
  const g = (t: string) => p.find(x => x.type === t)!.value; return `${g("year")}-${g("month")}-${g("day")}-${+g("hour") < 12 ? "am" : "pm"}`;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  try {
    const F = await engine(); const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const url = new URL(req.url); const op = body.op || url.searchParams.get("op") || "act";
    if (op === "race" || op === "init" || op === "publish" || op === "cact") {
      const k = await key(); if (req.headers.get("x-runner-key") !== k) return j({ error: "no" }, 403);
      let { v, L } = await load(k);
      if (op === "init") { if (L && !url.searchParams.get("wipe")) return j({ error: "league exists" }, 400); L = F.create((Math.random() * 1e9) | 0); v = -1; await store(k, v, L); await publish(F, L); return j({ ok: 1, init: 1 }); }
      if (op === "publish") { if (F.ensureQual) { F.ensureQual(L); const n = await store(k, v, L); if (n < 0) return j({ error: "busy, retry" }, 409); } await publish(F, L); return j({ ok: 1 }); }
      if (op === "cact") { const res = F.act(L, body.uid, body.a); const n = await store(k, v, L); if (n < 0) return j({ error: "busy, retry" }, 409); await publish(F, L); return j({ ok: 1, res }); } // commissioner acts for an owner
      const sk = slotKey(); if (L.lastSlot === sk && !url.searchParams.get("force")) return j({ ok: 1, skipped: sk });
      L.lastSlot = sk; const out = F.step(L, (Math.random() * 2 ** 31) | 0);
      const n = await store(k, v, L); if (n < 0) return j({ error: "busy, retry" }, 409);
      for (const s in out) if (out[s]) { const r = out[s]; const { error } = await sb.from("races").upsert({ series: s, season: L.season - (L[s].phase === "season" && L[s].round === 0 ? 1 : 0), round: r.rec.round, track: r.rec.track, rec: r.rec, replay: r.replay }, { onConflict: "series,season,round" }); if (error) throw error; }
      await publish(F, L); return j({ ok: 1, slot: sk, ran: Object.keys(out).filter(s => out[s]) });
    }
    // owner action
    const tok = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
    const { data: u, error: ue } = await sb.auth.getUser(tok); if (ue || !u?.user) return j({ error: "Please sign in" }, 401);
    const uid = u.user.id; const k = await key();
    for (let i = 0; i < 4; i++) {
      const { v, L } = await load(k); if (!L) return j({ error: "League not started" }, 400);
      if (!L.owners[uid]) F.act(L, uid, { kind: "join", name: body.name || (u.user.user_metadata?.name) || (u.user.email || "Owner").split("@")[0] });
      let res; try { res = F.act(L, uid, body); } catch (e) { return j({ error: String((e as Error).message || e) }, 400); }
      const n = await store(k, v, L); if (n < 0) continue;
      await publish(F, L, [uid]); return j({ ok: 1, res });
    }
    return j({ error: "Busy, try again" }, 409);
  } catch (e) { return j({ error: String((e as any)?.message || e) }, 500); }
});
