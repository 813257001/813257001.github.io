# Thoughtly V3

Thoughtly V3 carries forward the V2 responsive sage-and-cream social prototype and adds an age-assurance workflow scaffold.

## Carried forward from V2
- Email/password sign-up and login
- Unique usernames and editable display name / bio
- Text posts, likes, comments and deleting your own posts
- Username discovery for public Normal-mode profiles
- Follow / unfollow for public profiles
- Profile privacy controls (Kids mode stays private)
- Optional avatar uploads
- Light and dark appearance
- Responsive layout

## V3 age-assurance scaffold
- Document and selfie are presented as future verification methods.
- The age_assurance table stores only a status, coarse age band, method and timestamps; it does not store identity documents, selfies, full dates of birth or biometric templates.
- A Supabase Edge Function validates the signed-in user and uses a server-only service-role secret to update account mode.
- A clearly labelled demo path exists for UI testing. It accepts a user-selected fake age band and is NOT verification.
- The demo path is disabled unless the Edge Function secret THOUGHTLY_AGE_DEMO_MODE=true is explicitly set. Keep it unset for any environment accessible to real users; only enable it temporarily in a private test project, then disable it.
- Under-13 demo results remain private Kids mode and do not satisfy parental consent.
- A 13–17 or 18+ demo result switches the test account to Normal mode, but proves nothing about the account holder's real age.

## Supabase setup
1. Run supabase/age-assurance.sql in the Supabase SQL Editor.
2. From the repository root, deploy the function with `supabase functions deploy age-assurance` after linking the Supabase project with the Supabase CLI.
3. Configure Edge Function secrets in the Supabase Dashboard or with the CLI. SUPABASE_URL and SUPABASE_ANON_KEY are normally available in the Edge Function environment; set SUPABASE_SERVICE_ROLE_KEY as a secret. Never put the service-role key in browser code, GitHub, or chat.
4. Leave THOUGHTLY_AGE_DEMO_MODE unset except for a controlled, temporary test. If enabled, anyone able to access that deployment can self-select a demo age band; it is not safe for production.
5. Run supabase/avatar-storage.sql once if avatar storage has not already been configured.

The browser uses the existing Supabase publishable key in script.js. It is designed to be public; privileged keys must remain server-side.

## Age-band behavior
- under_13 → Kids mode, private by default. A separate verified parental-consent process is still required before any real under-13 account can be enabled.
- 13_17 → Normal mode.
- 18_plus → Normal mode.

The prototype currently supports only simulated age-band results. It does NOT authenticate documents, estimate age from selfies, provide liveness detection, or establish real parental consent. Do not upload real identity documents or selfies. Do not invite real children or launch this as a child-facing service until real verification, consent, moderation, privacy, retention, safeguarding and legal review are complete.

## Deployment
V3 is developed on the v3 branch. It does not change main or the live site unless you separately merge/deploy it.
