# OpenFamily Architecture

## Overview
OpenFamily is a full-stack web application built with **React, TypeScript, Vite, Tailwind CSS**, and **AWS Amplify Gen 3** (`amplify.jsonc`, `aws amplifygen3`) deployed in **`us-west-2`** (US West – Oregon).

## Core Stack
- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, Lucide icons.
- **Hosting & Backend:** AWS Amplify Gen 3 (`amplify.jsonc`) with managed PostgreSQL, Better Auth-compatible `/auth`, and PostgREST-compatible Data API (`/rest`), accessed via `@aws-amplifygen3/backend-client-js`.
- **Database Migrations:** Tracked SQL migrations in `migrations/` (`aws amplifygen3 local migration create` / `apply`).
- **Storytelling:** Amplify's Node.js adapter serves `/api` from `server/index.mjs` alongside Vite's static output. Vite development middleware runs the same handler. `/api/storytelling` is optional and checks writer access and a daily usage slot with the caller's Amplify identity before invoking Bedrock Converse. The model has no database access or write tools. See [Storytelling setup](docs/STORYTELLING.md).

## Phase 1 Data Model (`migrations/20261215115807_create_phase1_family_core.sql`)
- `public.user_profiles` — user display name, email, and bio keyed by `auth."user"(id)`.
- `public.families` — family spaces with `name`, `tagline`, and `created_by`.
- `public.family_members` — membership join table (`family_admin`, `adult_member`, `viewer`, `active`/`removed`).
- `public.family_invitations` — time-limited, single-use, email-bound invitations storing only SHA-256 `token_hash`.
- `private` schema helpers (`my_family_ids()`, `is_family_admin()`, `current_user_email()`) — `SECURITY DEFINER` helpers used by RLS policies without exposing helper functions on `/rest/rpc`.

## Phase 2 & 3 Data Model (`migrations/20261215123536_create_phase2_finances_and_phase3_insurance.sql`)
- `public.expenses` — household expenses with category, amount, payer, spent date, notes, and visibility.
- `public.budgets` — monthly category budgets with unique `(family_id, category, month)`.
- `public.savings_goals` — savings targets with current amount and optional target date.
- `public.recurring_bills` — recurring payment schedules with frequency, next due date, and auto-pay flag.
- `public.insurance_policies` — family protection portfolio covering term life, life/savings, health, family floater, vehicle, home, and other policy types. Policies default to `PRIVATE` visibility.
- `public.insurance_payments` — payment history; its RLS policies inherit visibility from the parent `insurance_policies` row.
- Additional `private` schema helpers:
  - `private.is_family_writer(family_id)` — true for active `family_admin` or `adult_member`; `viewer` is read-only.
  - `private.can_view_family_record(...)` — active membership plus `SHARED`, owner, or `SELECTED_MEMBERS` visibility.

## Key Flows
The [private Vault](docs/VAULT-S3.md) uses `/api/vault` for signed transfers and `family_documents` for authorization and file state. File bytes move directly between the browser and S3. An authenticated server request validates the staged object's prefix and length before copying to its final private key.

1. **Public Judge / Demo Experience:** Accessible from the landing page without sign-in, rendering synthetic data for `Our Journey` and `Our Home`.
2. **Authenticated Onboarding:** Sign-up / sign-in via Amplify Gen 3 `/auth`, automatic `user_profiles` upsert, and atomic family creation via `public.create_family_with_admin`.
3. **Secure Invitations:** Admins call `public.create_family_invitation`, which generates a random token, stores its SHA-256 hash, and returns the plaintext token once for a copyable link (`/?invite=<token>`). Recipients sign in with the matching email and call `public.accept_family_invitation`.
4. **Household Finances & Insurance:** Authenticated members open **Our Finances & Insurance** from the dashboard. Writers (`family_admin`, `adult_member`) manage expenses, budgets, savings goals, recurring bills, insurance policies, and policy payments; `viewer` members have read-only access. Record-level visibility (`PRIVATE`, `SHARED`, `SELECTED_MEMBERS`) is enforced by PostgreSQL RLS, and insurance policy payments follow the visibility of their parent policy.
