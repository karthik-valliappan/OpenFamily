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
5. **Phase 2 & 3 Record Controls (Finances & Insurance):**
   - `expenses`, `budgets`, `savings_goals`, `recurring_bills`, `insurance_policies`, and `insurance_payments` enable RLS, grant access only to `authenticated`, and deny `anon` entirely.
   - Writes require `private.is_family_writer(family_id)` (active `family_admin` or `adult_member`); inserts also require `created_by = auth.uid()`. `viewer` members are read-only.
   - Reads require active family membership through `private.can_view_family_record(...)` and one of: `SHARED`, ownership (`created_by = auth.uid()`), or `SELECTED_MEMBERS` with the caller in `visible_to_user_ids`.
   - Insurance policies default to `PRIVATE`. Insurance payment rows are only visible/writable when the caller can already access the parent policy through RLS; payments cannot be attached to another member's private policy.
   - Selected-member visibility requires at least one selected user ID at the database constraint level; isolation is still enforced by active family membership.
6. **Verification:**
   - `scripts/test-phase1-rls.mjs` tests signed-out denial, cross-family read isolation, viewer write restriction, email-mismatch rejection, and single-use invitation enforcement directly against the Data API.
   - `scripts/test-phase2-3-rls.mjs` tests signed-out denial, private/selected/shared visibility, viewer read-only enforcement, adult-member editing, outsider isolation, insurance policy privacy, and payment visibility inheritance against the Data API.
   - Both scripts were executed against the local stack and the deployed `preview` environment; test users were deleted afterward.
