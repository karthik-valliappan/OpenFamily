# OpenFamily — Hackathon Compliance & Proof Log

**Competition:** AWS Builder Center — Amplify Your Ideas  
**Official Rules:** https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules  
**Category:** Personal Expression (`#personal-expression`)  
**Target AWS Region:** `us-west-2` (US West – Oregon)  
**Submission Deadline:** January 15, 2027, 11:59 PM PT (January 16, 2027, 1:29 PM IST)

---

## 1. Submission Links
- **Live Application URL:** https://openfamily.amplify.app
- **Preview URL:** https://preview-slnx--openfamily.amplify.app
- **Public GitHub Repository:** https://github.com/karthik-valliappan/OpenFamily
- **Demo Video (< 3:00, starts with `#AWSAmplifyCompetition`):** *(Pending)*
- **AWS Builder Center Article (500+ words, `#personal-expression`):** *(Pending)*

---

## 2. AWS Agent Toolkit & Amplify Skill Proof
> Keep unredacted screenshots and raw credential outputs in `docs/proof-private/` (gitignored). Record redacted verification details below.

- **AWS CLI Version:** `aws-cli/2.44.0 Python/3.14.10 Windows/11 exe/AMD64`
- **AWS Agent Toolkit Status:** Installed and active
- **Amplify Skill (`aws-amplify`):** `v3` installed (`C:\Users\CECH0424\.agents\skills\aws-amplify`)

### Evidence Log
| Date | Milestone | Command / Action | Artifact / Notes |
|---|---|---|---|
| 2026-12-15 | Repository initialized | `git init -b main` + `README.md`, `LICENSE`, `.gitignore` | `karthik-valliappan/OpenFamily` (`7bdc6c1`) |
| 2026-12-15 | AWS CLI upgrade & `tecfaro` verify | `aws --version` & `aws sts get-caller-identity --profile tecfaro` | `aws-cli/2.44.0`, Account `632752100301` |
| 2026-12-15 | Agent Toolkit + Amplify skill install | `aws agent-toolkit add-skill --skill-name aws-amplify` | `aws-amplify (v3)` verified; log saved in `docs/proof-private/agent-toolkit-install.txt` |
| 2026-12-15 | Amplify Gen 3 app creation & deploy | `aws amplifygen3 create` / `aws amplifygen3 deploy` (`us-west-2`) | `openfamily` (`preview`: `https://preview-slnx--openfamily.amplify.app`, deployment `2fqrua1mgh`, migration `20261215115807_create_phase1_family_core` applied) |
| 2026-12-15 | Phase 2–3 local validation | `npm run lint`, `npm run build`, `aws amplifygen3 local run`, `local db lint --level error`, `npm run test:rls` (Phase 1 + Phase 2/3 scripts) | Lint/build passed; local migration applied cleanly; DB lint error-level clean; both local RLS suites passed; local stack stopped after tests |
| 2026-12-15 | Phase 2–3 preview deploy & verification | `aws amplifygen3 deploy -e preview --profile tecfaro --region us-west-2`; `aws amplifygen3 db lint -e preview --level error`; `npm run test:rls` against preview backend | Deployment `4fptx4qlzc` succeeded; migration `20261215123536_create_phase2_finances_and_phase3_insurance` applied; `preview` URL and backend `/health` returned 200; deployed Phase 1 + Phase 2/3 RLS tests passed; test users deleted |
| 2026-12-15 | Production deploy for testing | `aws amplifygen3 deploy -e production --profile tecfaro --region us-west-2`; `aws amplifygen3 db lint -e production --level error` | Deployment `ow0ssa53eo` succeeded; all 3 migrations applied; `https://openfamily.amplify.app` and backend `/health` returned 200; production DB lint error-level clean |
| 2026-12-15 | Core modules (Our Journey, Calendar, Tasks, Space) deploy & RLS test | `aws amplifygen3 deploy` (`preview`: `58z0sncdoa`, `production`: `wrqjwjwsyr`); `node scripts/test-modules-rls.mjs` | Migration `20261215132339_add_core_family_modules_without_ai` applied on both `preview` and `production`; `https://openfamily.amplify.app` returned 200; all module RLS tests passed and test users deleted |
| 2026-12-15 | GitHub auto-deploy, Our Vault, Albums, Notifications | `aws amplifygen3 app edit --git . --git-branch main`; `aws amplifygen3 deploy -e preview` (`r1rir6nz0x`); `node scripts/test-modules-rls.mjs` | GitHub auto-deploy connected; migration `20261215134529_add_albums_vault_and_notifications` applied; `family_albums` & `family_documents` RLS tests passed and test users deleted |

---

## 3. Cost Disclosure (Draft)
- **AWS Region:** `us-west-2`
- **Services Deployed:** *(To be updated from actual `tecfaro` AWS billing/usage)*
- **Free Tier & Assumptions:** *(To be updated before submission)*

---

## 4. Ship-Gate Checklist (Signed-Out Browser)
- [x] Public Amplify HTTPS URL (`https://openfamily.amplify.app`) loads `200 OK` without login wall (safe synthetic judge/demo experience available via **Explore Interactive Demo**).
- [x] Backend APIs and database (`evv6judyau`, 5 migrations applied, 0 pending) respond cleanly.
- [x] `Our Journey` (Personal Expression) and all core non-AI modules work on desktop & mobile.
- [x] No console errors, broken assets, or real personal/family data exposed.
- [ ] Record & upload Demo Video (< 3:00, verbally mentions *AWS Amplify Your Ideas Competition*, description starts with `#AWSAmplifyCompetition`) — script ready in [DEMO-VIDEO-SCRIPT.md](docs/DEMO-VIDEO-SCRIPT.md).
- [ ] Publish Builder Center article (500+ words, `#personal-expression`, links) — draft ready in [BUILDER-CENTER-ARTICLE.md](docs/BUILDER-CENTER-ARTICLE.md).
