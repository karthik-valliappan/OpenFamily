# OpenFamily Architecture

## Overview
OpenFamily is a full-stack web application built with **React, TypeScript, Vite, Tailwind CSS**, and **AWS Amplify Gen 3** (`amplify.jsonc`, `aws amplifygen3`) deployed in **`us-west-2`** (US West – Oregon).

## Core Stack
- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, Lucide icons.
- **Hosting & Backend:** AWS Amplify Gen 3 (`amplify.jsonc`) with managed PostgreSQL, Better Auth-compatible `/auth`, and PostgREST-compatible Data API (`/rest`), accessed via `@aws-amplifygen3/backend-client-js`.
- **Database Migrations:** Tracked SQL migrations in `migrations/` (`aws amplifygen3 local migration create` / `apply`).

## Phase 1 Data Model (`migrations/20261215115807_create_phase1_family_core.sql`)
- `public.user_profiles` — user display name, email, and bio keyed by `auth."user"(id)`.
- `public.families` — family spaces with `name`, `tagline`, and `created_by`.
- `public.family_members` — membership join table (`family_admin`, `adult_member`, `viewer`, `active`/`removed`).
- `public.family_invitations` — time-limited, single-use, email-bound invitations storing only SHA-256 `token_hash`.
- `private` schema helpers (`my_family_ids()`, `is_family_admin()`, `current_user_email()`) — `SECURITY DEFINER` helpers used by RLS policies without exposing helper functions on `/rest/rpc`.

## Key Flows
1. **Public Judge / Demo Experience:** Accessible from the landing page without sign-in, rendering synthetic data for `Our Journey` and `Our Home`.
2. **Authenticated Onboarding:** Sign-up / sign-in via Amplify Gen 3 `/auth`, automatic `user_profiles` upsert, and atomic family creation via `public.create_family_with_admin`.
3. **Secure Invitations:** Admins call `public.create_family_invitation`, which generates a random token, stores its SHA-256 hash, and returns the plaintext token once for a copyable link (`/?invite=<token>`). Recipients sign in with the matching email and call `public.accept_family_invitation`.
