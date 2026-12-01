import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration is incomplete." }, 500);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Sign in is required." }, 401);
  const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Your session could not be verified." }, 401);

  let body: { action?: string; ageBand?: string; method?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  if (body.action !== "demo-complete") return json({ error: "Real document and selfie verification are not connected yet." }, 501);
  if (Deno.env.get("THOUGHTLY_AGE_DEMO_MODE") !== "true") {
    return json({ error: "Demo verification is disabled. No real age verification provider is connected." }, 403);
  }
  const allowedBands = ["under_13", "13_17", "18_plus"];
  const allowedMethods = ["document", "selfie"];
  if (!allowedBands.includes(body.ageBand || "") || !allowedMethods.includes(body.method || "")) {
    return json({ error: "Choose a valid demo age band and method." }, 400);
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const ageRecord = {
    user_id: user.id, status: "demo_verified", age_band: body.ageBand,
    method: body.method, is_demo: true, policy_version: "thoughtly-age-v1-demo",
    verified_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };
  const { error: assuranceError } = await admin.from("age_assurance").upsert(ageRecord, { onConflict: "user_id" });
  if (assuranceError) return json({ error: "Could not save the demo result.", detail: assuranceError.message }, 500);

  const profileUpdate: Record<string, unknown> = {
    account_mode: body.ageBand === "under_13" ? "kids" : "normal",
  };
  if (body.ageBand === "under_13") profileUpdate.is_private = true;
  const { error: profileError } = await admin.from("profiles").update(profileUpdate).eq("id", user.id);
  if (profileError) return json({ error: "The demo result was saved, but account mode could not be updated.", detail: profileError.message }, 500);

  return json({ ok: true, demo: true, ageBand: body.ageBand, accountMode: profileUpdate.account_mode,
    notice: "Simulated test result only. This is not proof of age." });
});
