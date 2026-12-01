import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const client = createClient(
  "https://htktdcrpyrathnedcgom.supabase.co",
  "sb_publishable_yG9x3QM1DImgamhRm_19kQ_az9urrRw"
);
const byId = (id) => document.getElementById(id);
const setMessage = (value, isError = false) => {
  const el = byId("ageAssuranceMessage");
  if (!el) return;
  el.textContent = value || "";
  el.classList.toggle("error", isError);
};

async function refreshAgeStatus() {
  const { data: { session } } = await client.auth.getSession();
  const card = document.querySelector(".age-assurance-card");
  if (!card) return;
  card.classList.toggle("hidden", !session);
  if (!session) return;
  const { data, error } = await client.from("age_assurance")
    .select("status,age_band,method,is_demo,verified_at")
    .eq("user_id", session.user.id).maybeSingle();
  const title = byId("ageStatusTitle");
  const detail = byId("ageStatusText");
  if (error) {
    title.textContent = "Setup required";
    detail.textContent = "Run the V3 age-assurance SQL in Supabase to enable status display.";
    return;
  }
  if (!data) {
    title.textContent = "Not verified";
    detail.textContent = "No age-assurance result is on file. Real verification is not connected.";
    return;
  }
  const band = { under_13: "Under 13", "13_17": "13–17", "18_plus": "18+" }[data.age_band] || "Age band pending";
  title.textContent = data.is_demo ? "Demo result · not verified" : data.status === "verified" ? "Verification recorded" : data.status;
  detail.textContent = `${band} · ${data.method || "method not set"} · ${data.is_demo ? "test only; not proof of age" : "provider result"}`;
}

byId("runAgeDemo")?.addEventListener("click", async () => {
  const button = byId("runAgeDemo");
  button.disabled = true;
  button.textContent = "Running test…";
  setMessage("");
  try {
    const { data, error } = await client.functions.invoke("age-assurance", {
      body: { action: "demo-complete", ageBand: byId("demoAgeBand").value, method: byId("ageMethod").value }
    });
    if (error) {
      let detail = error.message || "The Edge Function could not be reached.";
      try { const payload = await error.context?.json(); if (payload?.error) detail = payload.error; } catch {}
      throw new Error(detail);
    }
    if (!data?.ok || !data?.demo) throw new Error(data?.error || "The test did not complete.");
    setMessage(`Demo complete: ${data.accountMode === "normal" ? "Normal mode" : "Kids mode"}. This is simulated, not age verification.`);
    await refreshAgeStatus();
    window.location.reload();
  } catch (error) {
    setMessage(error.message || "Could not run the demo. Check Supabase setup.", true);
  } finally {
    button.disabled = false;
    button.textContent = "Run demo verification";
  }
});

client.auth.onAuthStateChange(() => { queueMicrotask(() => { void refreshAgeStatus(); }); });
await refreshAgeStatus();
