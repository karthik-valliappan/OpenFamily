# OpenFamily — Hackathon Compliance & Proof Log

**Competition:** AWS Builder Center — Amplify Your Ideas  
**Official Rules:** https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules  
**Category:** Personal Expression (`#personal-expression`)  
**Target AWS Region:** `us-west-2` (US West – Oregon)  
**Submission Deadline:** January 15, 2027, 11:59 PM PT (January 16, 2027, 1:29 PM IST)

---

## 1. Submission Links
- **Live Application URL:** *(Pending Amplify Gen 3 deployment in `us-west-2`)*
- **Public GitHub Repository:** https://github.com/karthik-valliappan/OpenFamily
- **Demo Video (< 3:00, starts with `#AWSAmplifyCompetition`):** *(Pending)*
- **AWS Builder Center Article (500+ words, `#personal-expression`):** *(Pending)*

---

## 2. AWS Agent Toolkit & Amplify Skill Proof
> Keep unredacted screenshots and raw credential outputs in `docs/proof-private/` (gitignored). Record redacted verification details below.

- **AWS CLI Version:** *(Upgrade to `>= 2.43.0` required for `aws amplifygen3`)*
- **AWS Agent Toolkit Status:** *(Pending installation)*
- **Amplify Skill (`aws-amplify`):** *(Pending installation & agent reload)*

### Evidence Log
| Date | Milestone | Command / Action | Artifact / Notes |
|---|---|---|---|
| 2026-12-15 | Repository initialized | `git init -b main` + `README.md`, `LICENSE`, `.gitignore` | `karthik-valliappan/OpenFamily` |
| — | AWS CLI upgrade & `tecfaro` verify | `aws --version` & `aws sts get-caller-identity --profile tecfaro` | *(Pending)* |
| — | Agent Toolkit + Amplify skill install | `aws agent-toolkit add-skill --skill-name aws-amplify` | *(Pending screenshot + log)* |
| — | Amplify Gen 3 app creation & deploy | `aws amplifygen3 create` / `aws amplifygen3 deploy` (`us-west-2`) | *(Pending)* |

---

## 3. Cost Disclosure (Draft)
- **AWS Region:** `us-west-2`
- **Services Deployed:** *(To be updated from actual `tecfaro` AWS billing/usage)*
- **Free Tier & Assumptions:** *(To be updated before submission)*

---

## 4. Ship-Gate Checklist (Signed-Out Browser)
- [ ] Public Amplify HTTPS URL loads without login wall (safe synthetic judge/demo experience available).
- [ ] Backend APIs and database respond cleanly.
- [ ] `Our Journey` (Personal Expression) and core Phase 1 workflows work on desktop & mobile.
- [ ] No console errors, broken assets, or real personal/family data exposed.
- [ ] Demo video (< 3:00) verbally mentions *AWS Amplify Your Ideas Competition* and description starts with `#AWSAmplifyCompetition`.
- [ ] Builder Center article (500+ words) published with `#personal-expression` and all required links.
