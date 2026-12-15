# Building OpenFamily with AWS Amplify Gen 3: One Space, One Journey, One Family

**Category:** Personal Expression (`#personal-expression`)  
**Live Application:** https://openfamily.amplify.app  
**GitHub Repository:** https://github.com/karthik-valliappan/OpenFamily  
**Demo Video:** *(Insert YouTube/Vimeo URL before publishing)*  

---

## The Problem: Family Life Is Fragmented Across Dozens of Apps

Couples and families manage an enormous amount of shared life across disconnected tools: spreadsheets for monthly expenses, email attachments for insurance renewals, separate calendars, sticky notes for groceries, and camera rolls where meaningful family milestones quietly disappear.

I built **OpenFamily** for the **AWS Amplify Your Ideas Competition** to solve that fragmentation with one shared, privacy-first digital home—and to put **Personal Expression** at the center of it.

---

## Why Personal Expression (`#personal-expression`)

A family app shouldn't feel like a cold accounting dashboard. OpenFamily leads with **Our Journey**: a chronological timeline where family members create albums, record milestones, and preserve stories and traditions together. Around that emotional core sit the practical tools families rely on—**Our Finances & Insurance**, **Our Calendar**, **Home Tasks**, **Our Space**, and **Our Vault**.

To make evaluation effortless for judges without exposing any real family data, the live landing page also includes a one-click **Interactive Demo** powered by synthetic sample data.

---

## Build Overview & AWS Amplify Gen 3 Architecture

OpenFamily is built with **React, TypeScript, Vite, and Tailwind CSS**, hosted and backed by **AWS Amplify Gen 3** (`amplify.jsonc`, `aws amplifygen3`) in **`us-west-2` (Oregon)**:

- **Toolkit & Skill Workflow:** I upgraded to `aws-cli/2.44.0`, installed the **AWS Agent Toolkit** `aws-amplify` (v3) skill (`aws agent-toolkit add-skill --skill-name aws-amplify`), and used it throughout scaffolding, SQL migration authoring, RLS testing, and deployment.
- **Managed PostgreSQL + Auth + Data API:** Five tracked SQL migrations in `migrations/` define `user_profiles`, `families`, `family_members`, `family_invitations`, `family_albums`, `family_memories`, `family_expenses`, `budgets`, `savings_goals`, `recurring_bills`, `insurance_policies`, `family_events`, `family_tasks`, `family_notes`, `family_documents`, and `family_notifications`.
- **Database-Enforced Privacy (RLS):** Every table enables PostgreSQL Row-Level Security with explicit `authenticated` grants (`anon` has zero table access). Role-based access (`family_admin`, `adult_member`, `viewer`) and record visibility (`SHARED`, `PRIVATE`, `SELECTED_MEMBERS`) are enforced in PostgreSQL, never just in the UI.
- **Secure Invitations:** Admin-issued invitations generate random tokens, store only **SHA-256 hashes** (`token_hash`), expire automatically, and bind acceptance to the invited user's verified email inside a `SECURITY DEFINER` RPC.
- **CI/CD:** Connected `karthik-valliappan/OpenFamily` (`main`) to Amplify Gen 3 so pushes to `main` automatically run migrations, build, and deploy to `https://openfamily.amplify.app`.

---

## The "Aha" Moment

My biggest "aha" moment came when testing **PostgreSQL Row-Level Security** directly against the Amplify Gen 3 Data API (`/rest`) instead of trusting SQL queries run as an admin role.

Two things stood out immediately:
1. **Avoiding RLS recursion cleanly:** A naive policy on `family_members` that queries `family_members` triggers `infinite recursion detected in policy`. Moving membership helpers (`private.my_family_ids()`, `private.is_family_admin()`, `private.is_family_writer()`) into a dedicated `private` schema—which PostgREST does not expose on `/rest/rpc`—made multi-family, role-aware RLS both fast and recursion-free.
2. **Catching a real RPC bug before production:** Running an automated multi-user Data API test script (`scripts/test-phase1-rls.mjs`) against `preview` caught a PL/pgSQL `column reference "family_id" is ambiguous` error inside `accept_family_invitation` that static SQL inspection hadn't flagged. Adding a forward migration fixed it in seconds.

---

## A Practical Tip for Other Builders

**Test your RLS policies as real `authenticated` and `anon` Data API clients—never only with `db query`.**  
`aws amplifygen3 db query` runs with admin privileges and bypasses RLS. Writing a small Node script using `@aws-amplifygen3/backend-client-js` that signs in as an admin, a read-only `viewer`, and an outsider from another family will immediately catch missing grants, leaky `PRIVATE` rows, or broken RPCs before your users (or judges!) ever hit them.

---

## What I Learned & What I Would Do Differently

- **What worked well:** Amplify Gen 3's single `amplify.jsonc` + `migrations/` workflow kept the stack lean—no custom VPCs, no always-on servers, and rapid `preview` -> `production` promotion.
- **What I would do differently:** Start with an end-to-end Data API test script in `preview` from migration #1, and plan binary file uploads (private S3 presigned URLs via `@aws-amplifygen3/adapter-nodejs`) as a dedicated milestone once the core relational workflows are solid.

---

## Operating Cost Disclosure

- **Region:** `us-west-2` (US West – Oregon)
- **Services Deployed:** AWS Amplify Gen 3 Hosting, Auth, Data API, and managed PostgreSQL (with default Amplify Firewall enabled). No S3 buckets, Bedrock models, or always-on compute instances were provisioned in this release.
- **Measurement Period & Usage:** Deployed on December 15, 2026 for development, RLS verification, and hackathon judging. At initial launch, `aws amplifygen3 app get` reported `0.00` BCU-hours consumed prior to active traffic.
- **Expected Cost:** Designed to run within the **AWS Amplify Free Tier** for low-traffic hackathon evaluation (indicative low-usage estimate: **\$0–\$5/month** depending on active database BCU-hours and bandwidth outside free-tier allowances; excludes taxes and development effort). AWS Budget alerts are configured on the account to monitor actual spend.
