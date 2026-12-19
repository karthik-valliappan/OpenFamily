# Building OpenFamily with AWS Amplify Gen 3: Preserve yesterday. Organize today. Write tomorrow.

**Category:** Personal Expression (`#personal-expression`)  
**Live Application:** https://openfamily.amplify.app  
**GitHub Repository:** https://github.com/karthik-valliappan/OpenFamily  
**Demo Video:** *(Insert YouTube/Vimeo URL before publishing)*  

---

## The Problem: Family Life Is Fragmented—and Competitors Leave Big Gaps

Couples and families manage an enormous amount of shared life across disconnected tools: spreadsheets for monthly expenses, email attachments for insurance renewals, separate calendars, sticky notes for groceries, and camera rolls where meaningful family milestones quietly disappear.

Before refining OpenFamily, I compared existing family apps—**Cozi, TimeTree, FamilyWall, Skylight, Tinybeans, FamilyAlbum, Day One**, and static PDF binders—and found three recurring gaps:

1. **The manual data entry burden ("mental load"):** Parents still re-type receipts, appointments, and grocery texts manually, often behind ads or \$39–\$80/year subscriptions.
2. **Memories disconnected from daily life:** Photo apps cap free uploads or rely on ad-partner models, while solo journal apps aren't built for shared family coordination.
3. **The emergency keyholder gap:** Static PDF binders go stale, and single-organizer apps fail when a partner needs plain-language instructions in the *first 48 hours*.

I built **OpenFamily** for the **AWS Amplify Your Ideas Competition** to close those gaps with one open-source, ad-free, privacy-first digital home—anchored by **Personal Expression**.

---

## Why Personal Expression (`#personal-expression`)

A family app shouldn't feel like a cold accounting spreadsheet. OpenFamily leads with **Our Journey**. Take the story of moving into a first home. A family can turn that memory into an illustrated **Story Card**, sign it, and download it as a PNG without posting it anywhere. At the end of the year, they can add a dedication to their **Family Yearbook** and print a chronological collection of shared memories. Private entries and letters are excluded.

For a different kind of keepsake, a family can seal a **Time Capsule**. Everyone sees the envelope and dedication, but PostgreSQL keeps the message out of the app until midnight UTC on the chosen date. Even the writer cannot retrieve the message early through the app. When the date arrives, any active family member can read it.

Around that emotional core sit six integrated household modules—**Our Home** (with live KPIs and in-app notifications), **Family Chat** (a WhatsApp-style private group chat with 1-click **Save to Our Journey**), **Our Finances & Insurance** (keeping life and health cover totals strictly separate), **Our Calendar**, **Home Tasks & Our Space**, and **Our Vault** (with a live **First 48 Hours Emergency Readiness Playbook**).

To make evaluation effortless for both AI scoring and human judges without exposing real personal data, the landing page launches straight into a full **Interactive Demo** powered by synthetic data (*The Rivera-Chen Family*), including:
- **Live Admin vs. Viewer (RLS test) switcher** so judges can watch `PRIVATE` / `SELECTED_MEMBERS` records disappear and write controls lock.
- **Smart Capture** (paste a receipt, appointment, grocery text, or `Memory: ...` and confirm the parsed draft before saving—100% deterministic locally today, zero LLM cost).
- **Local Family Insights preview** demonstrating structured tool-calling (`get_family_expenses`, `get_insurance_renewals`, `get_pending_tasks`, `search_family_memories`) respecting active role permissions.

---

## Build Overview & AWS Amplify Gen 3 Architecture

OpenFamily is built with **React 19, TypeScript, Vite, and Tailwind CSS v4**, hosted and backed by **AWS Amplify Gen 3** (`amplify.jsonc`, `aws amplifygen3`) in **`us-west-2` (Oregon)**:

- **Toolkit & Skill Workflow:** Upgraded to `aws-cli/2.44.0`, installed the **AWS Agent Toolkit** `aws-amplify` (v3) skill (`aws agent-toolkit add-skill --skill-name aws-amplify`), and used it throughout scaffolding, SQL migration authoring, RLS testing, and deployment.
- **Managed PostgreSQL + Auth + Data API:** The family, finance, communication and memory records share a PostgreSQL database. Time capsule envelopes are stored separately from letter bodies. The Vault supports small inline attachments and an optional private S3 integration for PDFs and photos up to 20 MiB. The same document access rules govern both storage options.
- **Database-Enforced Privacy (RLS):** Every table enables PostgreSQL Row-Level Security with explicit `authenticated` grants (`anon` has zero table access). Role-based access (`family_admin`, `adult_member`, `viewer`) and record visibility (`SHARED`, `PRIVATE`, `SELECTED_MEMBERS`) are enforced in PostgreSQL, never just in the UI.
- **Zero-Extra-Cost Family Chat:** Reuses the existing RLS-protected `family_notes` table with 5-second auto-refresh while open—delivering a WhatsApp-style private family chat immediately without provisioning AppSync or WebSockets.
- **Secure Invitations:** Admin-issued invitations generate random tokens, store only **SHA-256 hashes** (`token_hash`), expire automatically, and bind acceptance to the invited user's verified email inside a `SECURITY DEFINER` RPC.
- **CI/CD:** Connected `karthik-valliappan/OpenFamily` (`main`) to Amplify Gen 3 so pushes to `main` automatically build and deploy to `https://openfamily.amplify.app`.

---

## The "Aha" Moment

My biggest "aha" moment came when testing **PostgreSQL Row-Level Security** directly against the Amplify Gen 3 Data API (`/rest`) instead of trusting SQL queries run as an admin role:

1. **Avoiding RLS recursion cleanly:** A naive policy on `family_members` that queries `family_members` triggers `infinite recursion detected in policy`. Moving membership helpers (`private.my_family_ids()`, `private.is_family_admin()`, `private.is_family_writer()`) into a dedicated `private` schema—which PostgREST does not expose on `/rest/rpc`—made multi-family, role-aware RLS fast and recursion-free.
2. **Catching a real RPC bug before production:** Running an automated multi-user Data API test script (`scripts/test-phase1-rls.mjs`) against `preview` caught a PL/pgSQL `column reference "family_id" is ambiguous` error inside `accept_family_invitation` that static SQL inspection hadn't flagged. A forward migration fixed it immediately.

---

## A Practical Tip for Other Builders

**Test your RLS policies as real `authenticated` and `anon` Data API clients—never only with `db query`.**  
`aws amplifygen3 db query` runs with admin privileges and bypasses RLS. Writing a small Node script using `@aws-amplifygen3/backend-client-js` that signs in as an admin, a read-only `viewer`, and an outsider from another family will immediately catch missing grants, leaky `PRIVATE` rows, or broken RPCs before users (or judges) ever hit them.

---

## What I Learned & What I Would Do Differently

- **What worked well:** Amplify Gen 3's single `amplify.jsonc` + `migrations/` workflow kept the stack lean—no custom VPCs, no always-on servers, and rapid `preview` → `production` promotion. Pairing the real authenticated app with a rich, zero-login **Interactive Demo** made the product story instantly testable.
- **What I would do differently:** Start with an end-to-end Data API test script in `preview` from migration #1. The new local test covers three synthetic accounts, family membership, all four Smart Capture destinations, file round trips and scheduled letter release. Larger uploads would benefit from private object storage rather than increasing the database attachment limit.

---

## Operating Cost Disclosure

- **Region:** `us-west-2` (US West – Oregon)
- **Services Deployed:** AWS Amplify Gen 3 Hosting, Auth, Data API, and managed PostgreSQL (with default Amplify Firewall enabled). No S3 buckets, AppSync APIs, Bedrock models, or always-on compute instances were provisioned in this release.
- **Measurement Period & Usage:** Deployed on December 15, 2026 (UI, demo, Smart Capture, Emergency Readiness, and Family Chat updated December 19, 2026). At initial launch, `aws amplifygen3 app get` reported `0.00` BCU-hours consumed prior to active traffic.
- **Expected Cost:** Designed to run within the **AWS Amplify Free Tier** for low-traffic hackathon evaluation (indicative low-usage estimate: **\$0–\$5/month** depending on active database BCU-hours and bandwidth outside free-tier allowances; excludes taxes and development effort). AWS Budget alerts are configured on the account to monitor actual spend.
