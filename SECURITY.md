# OpenFamily Security

## Core Security Controls (Phase 1)
1. **Backend-Enforced Authorization (PostgreSQL RLS):**
   - All `public` tables have `ENABLE ROW LEVEL SECURITY` and explicit `GRANT` permissions for `authenticated` only (`anon` has no table grants).
   - Cross-family isolation is enforced by RLS policies using `private.my_family_ids()` and `private.is_family_admin(family_id)`.
   - `family_members` disallows direct `INSERT` through the Data API; memberships are created only through `create_family_with_admin` or `accept_family_invitation`.
2. **Invitation Security:**
   - Tokens are generated server-side in PostgreSQL (`gen_random_uuid()`), hashed with `sha256`, and stored only as `token_hash`.
   - Invitations are bound to `invited_email` (case-insensitive match against `auth."user".email`), time-limited (`expires_at`), single-use (`status = 'pending'`), and revocable by `family_admin`.
3. **Privilege Escalation Prevention:**
   - Role changes and member removals are restricted to `family_admin` via RLS (`private.is_family_admin(family_id)`).
   - Users cannot insert themselves into arbitrary families or promote themselves via browser/API requests.
4. **Secret & Credential Hygiene:**
   - Only `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` are inlined into the frontend bundle.
   - `.env*`, `.secrets/`, `amplify.local.json`, and `docs/proof-private/` are excluded in `.gitignore`.
5. **Verification:**
   - `scripts/test-phase1-rls.mjs` tests signed-out denial, cross-family read isolation, viewer write restriction, email-mismatch rejection, and single-use invitation enforcement directly against the Data API.
