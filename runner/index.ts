// The Program league runner. Downloads the game code from the repo each run, so a push updates it.
import { createClient } from "npm:@supabase/supabase-js@2";
const SRC = "https://raw.githubusercontent.com/imblessedustressed-del/the-program/main/runner-bundle.js";
Deno.serve(async (req: Request) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: ok } = await db.rpc("runner_key_ok", { k: req.headers.get("x-runner-key") || "" });
  if (!ok) return new Response("no", { status: 403 });
  try {
    const code = await (await fetch(SRC + "?t=" + Date.now())).text();
    const g: any = {}; new Function("globalThis", code + ";globalThis.RUNNER=RUNNER;")(g);
    const u = new URL(req.url);
    return Response.json(await g.RUNNER.run(db, { init: u.searchParams.get("init") === "1", publish: u.searchParams.get("publish") === "1", auto: u.searchParams.get("auto") === "1", repoll: u.searchParams.get("repoll") === "1", phase: u.searchParams.get("phase") }));
  } catch (e) { return Response.json({ ok: false, error: String((e as any)?.message || e) }, { status: 500 }); }
});
