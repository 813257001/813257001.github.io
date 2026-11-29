# Thoughtly V2

A calm, responsive social-feed prototype built with HTML, CSS, JavaScript modules and Supabase.

## What's included

- Email/password sign-up and login
- Unique usernames and editable display name / bio
- Text posts, likes, comments and deleting your own posts
- Username discovery for public Normal-mode profiles
- Follow / unfollow for public profiles
- Profile privacy controls (Kids mode stays private)
- Optional avatar uploads
- Light and dark appearance
- Responsive layout

## Supabase setup

The project uses the Supabase project configured in `script.js`. The browser key is a **publishable** key; never put a service-role key in frontend code.

The database tables and core RLS policies were created separately in the Supabase SQL Editor. For profile photo uploads, run `supabase/avatar-storage.sql` once in the Supabase SQL Editor.

## Important safety and launch status

This is a prototype, not a production-ready service for children. Do not invite real children or enter their personal information yet.

- New profiles use the database's private-by-default Kids mode.
- Kids mode cannot be made public from the settings screen.
- Discovery only lists public Normal-mode profiles.
- The current prototype does **not** implement verified age assurance, verifiable parental consent, a moderation queue, report/block user interface, private-account follow approval, or a complete child-safety review.
- Do not treat a self-selected age or a client-side setting as proof of age or parental consent.
- Before real users—especially anyone under 13—can register, implement and independently review the required consent, privacy, moderation, data-retention and safeguarding processes.

## Deploying the V2 branch

V2 is being developed on the `thoughtly-v2` branch. The existing `main` branch and current live site remain unchanged until you review and merge the changes.
