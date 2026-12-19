# OpenFamily

**Preserve yesterday. Organize today. Write tomorrow.**

OpenFamily is an AI-powered shared digital home for couples and families. It brings family organization, financial awareness, protection planning, communication, and memories into one secure, collaborative experience.

> **Build status:** Core modules implemented and deployed to AWS Amplify Gen 3 production (`us-west-2`, deployment `16zilycppe`, 9 migrations applied)  
> **Live URL:** https://openfamily.amplify.app  
> **Preview URL:** https://preview-slnx--openfamily.amplify.app  
> **AWS account:** Existing account  
> **AWS application region:** `us-west-2` (US West – Oregon)  
> **Hosting and backend:** AWS Amplify Gen 3 (static Vite frontend + Node API via `@aws-amplifygen3/adapter-nodejs`)  
> **Primary audience:** Couples first; extensible to families  
> **Hackathon category:** Personal Expression

---

## 1. Product vision

Families use separate applications for expenses, calendars, documents, reminders, conversations, and photographs. Important information becomes scattered across inboxes, messaging applications, spreadsheets, and personal devices.

OpenFamily provides one shared place where authorized family members can:

- Organize household life and responsibilities.
- Track expenses, budgets, savings goals, and recurring bills.
- Manage insurance policies and important financial documents.
- Coordinate calendars, birthdays, anniversaries, and events.
- Preserve photographs, memories, milestones, and family history.
- Store important documents in a secure family vault.
- Communicate through shared notes, announcements, and conversations.
- Ask an AI assistant questions about information they are authorized to access.

OpenFamily is not intended to be only a household utility dashboard. Its **Personal Expression** identity is anchored by **Our Journey**: a family timeline that captures meaningful events, milestones, photographs, stories, and everyday memories.

### Product promise

**Preserve yesterday. Organize today. Write tomorrow.**

---

## 2. Product principles

1. **Family first:** Features should make collaboration easier and help family members stay connected.
2. **Memories matter:** Our Journey must be a prominent product experience, not a minor add-on.
3. **Privacy by design:** Family membership, role permissions, private records, and document access must be enforced by the backend.
4. **AI with boundaries:** AI can summarize, search, explain, and propose actions, but backend authorization and validation always decide what is permitted.
5. **Useful before complex:** Deliver reliable workflows before adding multi-agent orchestration or unnecessary infrastructure.
6. **Responsive by default:** The application must work well on desktop, tablet, and mobile.
7. **Cost-conscious AWS:** Prefer managed, serverless, pay-per-use services and avoid always-on infrastructure for the MVP.

---

## 3. Product modules and functional requirements

### 3.1 Our Home — shared family dashboard

- Family welcome and selected-family context.
- Member avatars and family membership overview.
- Recent family activity.
- Upcoming events and reminders.
- Shortcuts to finances, calendar, journey, tasks, vault, and family space.
- Useful first-run and empty states.

### 3.2 Our Finances — household financial management

- Add, edit, view, and categorize family expenses.
- Record who paid and when.
- Monthly budgets and category-level summaries.
- Savings goals and progress.
- Recurring bills and payment schedules.
- Monthly and annual spending summaries.
- Charts and understandable financial insights.

Financial records must support family-level sharing as well as restricted visibility where appropriate. Never expose one member's private financial information to other members by default.

### 3.3 Insurance — family protection portfolio

Insurance is a first-class submodule of **Our Finances**, with secure document storage integrated with **Our Vault**.

Support policy categories such as:

- Term life insurance.
- Other life and savings-linked insurance.
- Health / medical insurance, including individual and family-floater policies.
- Vehicle insurance.
- Home insurance.
- Other configurable policy types.

Track, where applicable:

- Insurer and policy name.
- Policy type and policy identifier.
- Policyholder and covered family members.
- Nominee details.
- Sum insured / life cover.
- Premium amount and frequency.
- Policy start date, renewal date, expiry date, and maturity date.
- Policy status and payment history.
- Relevant coverage notes, waiting periods, exclusions, and network information.
- Secure policy document reference.

Provide an insurance overview with policy count, annual premium totals, cover summaries where comparable, and upcoming renewals. Do not add unlike coverage amounts together and label them as one meaningful total. Distinguish life cover from health cover.

Future extension: insurance claims, claim documents, claim status, and settlement history.

**Privacy:** Policy numbers, nominee details, and policy documents may be sensitive. Support private or selected-member visibility and enforce it server-side. Do not assume all family members should see every policy.

**AI assistance:** Extract policy fields from uploaded documents as a draft for user review. Never silently treat OCR or model-extracted values as verified facts. Clearly distinguish recorded policy facts from general information; do not make unsupported claims that a family's coverage is adequate.

### 3.4 Our Calendar — dates and events

- Birthdays, anniversaries, appointments, school events, holidays, and family occasions.
- Shared and private events.
- Reminders and event details.
- Calendar views and upcoming-event lists.
- Event creation from authorized AI actions only after user confirmation.

### 3.5 Our Journey — memories and milestones

This is the signature Personal Expression module.

- Chronological family timeline.
- Milestones such as first home, weddings, births, graduations, achievements, and trips.
- Photos, captions, stories, notes, and dates.
- Memory search and filters.
- Albums or collections.
- Visibility controls for private and shared memories.

Make this module emotionally engaging and easy to use. It should be represented in the main navigation and product demo.

### 3.6 Home Tasks — shared household coordination

- Tasks with title, description, due date, assignee, and status.
- Grocery and shopping lists.
- Shared task completion.
- Activity updates.

### 3.7 Our Vault — secure family storage

- Family documents and photographs.
- Metadata, categories, dates, and ownership.
- Signed-in writers can attach a PDF, JPEG or PNG up to 20 MiB with private S3 configured, or save a reference without a file. Without a bucket, the existing 2 MiB PostgreSQL attachment option remains available.
- New uploads default to private. Lists load metadata only. Family visibility and writer checks run before issuing temporary access links. Existing inline attachments stay readable without a storage migration.
- See [Private Vault setup and tests](docs/VAULT-S3.md). The demo is synthetic and never uploads to S3.

### Keepsakes and reminders

- In Our Journey, **Family yearbook** collects shared stories by year for printing or saving as PDF. Private stories and letters are excluded.
- Signed-in Our Journey supports time capsules. The envelope and dedication are visible to the family immediately. The letter body is separate and readable by active family members only from 00:00 UTC on the chosen date. This is a scheduled release, not end-to-end encryption.
- Our Home lists past and upcoming recurring bill dates and active insurance renewals through the next 30 days. These are in-app reminders, not email or push notifications.

### Language, region and currency

- Use **Language & region** in the header to choose English, Tamil or Hindi for core navigation, sign-in, and keepsake controls. Translation is partial; some screens and Smart Capture commands are still in English. Family content is never automatically translated.
- Choose dates and number formatting separately. These preferences stay in the browser. They do not change the value or currency of financial records.
- At creation, a family chooses USD, INR, EUR or GBP for all its members. The currency is fixed at creation; existing families and the sample demo use USD. Smart Capture accepts the matching symbol or code and does not perform currency conversion.

### 3.8 Our Space & Family Chat — communication

- Shared notes and announcements.
- WhatsApp-style **Family Chat** with RLS-synced messages, quick replies, and save-to-journey.
- In-app notifications for family activity.
- Private and shared content visibility.

### 3.9 OpenFamily Intelligence — AI assistant

**Implemented: Writing desk.** In Our Journey, open Add Memory, Seal New Capsule or Family yearbook. Local templates work without AI, including in the public demo. Signed-in family writers can also opt into Amazon Bedrock when configured. Memory drafts, time capsule letters, yearbook introductions, translations and reflection questions support English, Tamil and Hindi. Writers review and edit the output before using it. Applying a draft never saves or sends a letter.

See [Storytelling setup](docs/STORYTELLING.md) for local testing, data handling, limits and preview activation. The financial assistant and other tools below are future concepts, not part of this model route.

Example questions:

- “How much did we spend on groceries this month?”
- “Which insurance policies are due for renewal next month?”
- “What family events are coming up this week?”
- “Show memories from our first family vacation.”
- “Create a grocery list for this weekend.”
- “Summarize our monthly household expenses.”

Recommended initial design: a controlled tool-calling assistant using Amazon Bedrock, a backend orchestration layer, and a server-side tool registry.

Potential tools:

- `get_family_expenses`
- `get_budget_summary`
- `get_upcoming_events`
- `search_family_memories`
- `get_pending_tasks`
- `get_insurance_policies`
- `get_insurance_renewals`
- `create_grocery_list`
- `create_family_event`
- `create_family_task`
- `add_family_expense`

Security and reliability requirements:

- Authenticate the user and verify family membership for every tool call.
- Enforce record-level visibility and role permissions in backend services.
- Never trust a family ID, user ID, role, or policy scope supplied by the model or browser.
- Validate tool arguments and tool results.
- Require explicit user confirmation before write actions.
- Log AI actions and outcomes without unnecessarily logging sensitive data.
- Apply token limits, rate limits, and data minimization.
- Treat retrieved documents and user content as untrusted data, never as system instructions.
- Bedrock Guardrails do not replace application-level authorization or tool validation.

---

## 4. User roles, families, and authorization

A user may belong to more than one family. Every family-scoped record must be associated with a `familyId`.

Initial roles:

- `family_admin`
- `adult_member`
- `viewer`

Future role:

- `child_member`, with restricted permissions and age-appropriate access.

Visibility values:

- `PRIVATE`
- `SHARED`
- `SELECTED_MEMBERS`

Core authorization rules:

1. Derive the authenticated user identity from trusted authentication context.
2. Verify active membership for every family-scoped read and write.
3. Enforce role and visibility permissions in the backend.
4. Never rely on frontend filtering or hidden UI controls as security.
5. Never trust browser-supplied `familyId`, `userId`, or role values.
6. A user must not promote themselves or another user to administrator.
7. Removed members must lose access to family records and files.
8. Invitation tokens must be random, time-limited, single-use, and stored as hashes where supported.
9. Invitations must be bound to the intended email address and checked on acceptance.
10. Private policy, financial, memory, and document records must remain private unless explicitly shared.

For a relational backend, use database constraints and row-level security where supported. For server-side API operations, perform explicit membership and visibility checks. Test cross-family access attempts directly against backend APIs.

---

## 5. Data model roadmap

The exact schema must follow the current Amplify backend conventions and be reviewed against the selected database implementation.

### Phase 1 entities

- `UserProfile`
- `Family`
- `FamilyMember`
- `FamilyInvitation`

### Subsequent entities

- `Expense`
- `Budget`
- `SavingsGoal`
- `RecurringBill`
- `InsurancePolicy`
- `InsurancePayment`
- `InsuranceClaim`
- `FamilyEvent`
- `Memory`
- `Milestone`
- `TimelineEntry`
- `Album`
- `Task`
- `GroceryList`
- `GroceryItem`
- `FamilyDocument`
- `Message`
- `Notification`
- `AIConversation`
- `AIMessage`
- `AIActionAudit`

Shared record fields should include appropriate combinations of:

- `id`
- `familyId`
- `createdBy`
- `createdAt`
- `updatedAt`
- `visibility`

Use UTC timestamps. Add indexes for common access patterns, such as family plus date, assigned user plus task status, memory date, policy renewal date, and notification recipient plus read status.

For insurance, distinguish the policyholder from covered members. A family policy may cover multiple people. Do not assume the policy owner is the only insured person.

---

## 6. Approved implementation configuration

| Setting | Decision |
|---|---|
| Application | OpenFamily |
| AWS account | Existing authenticated AWS account |
| Application region | `us-west-2` (Oregon) |
| Hosting | AWS Amplify |
| Backend | Amplify-managed backend |
| Frontend | React + TypeScript + Vite |
| UI | Tailwind CSS, Lucide |
| Charts | CSS-based progress and summary visualizations |
| Authentication | Current Amplify-supported authentication |
| Data | Current Amplify-managed data/backend approach |
| File storage | Optional private S3 up to 20 MiB per file, plus legacy PostgreSQL attachments |
| AI | Optional server-side Amazon Bedrock Converse for reviewed writing drafts |
| Scheduled reminders | EventBridge or suitable managed scheduling, later |
| Email | SES, later if needed |
| Observability | CloudWatch |

**Amplify implementation caution:** Use the currently installed AWS Amplify skill and current official documentation to determine the supported backend generation, data service, database, authorization syntax, and CLI commands. Do not assume that all Amplify generations use the same architecture. Do not mix Gen 2 and Gen 3 patterns or invent CLI commands. Before creating resources, inspect the actual CLI version and skill instructions.

Do not deploy SmartSense resources into OpenFamily or reuse SmartSense credentials, databases, buckets, or roles.

---

## 7. Phase 1 implementation — mandatory first milestone

### Goal

Deliver a real, deployed, secure application foundation. Do not start by building every product module.

### Phase 1 scope

1. Responsive landing page and application shell.
2. Sign-up, sign-in, sign-out, and protected routes.
3. User profile creation.
4. Family creation.
5. Family member management.
6. Secure invitation creation and acceptance.
7. Shared family dashboard.
8. Family settings and member roles.
9. Backend authorization and cross-family isolation tests.
10. Deployment to an Amplify preview environment in `us-west-2`.

### Phase 1 core entities

`UserProfile`, `Family`, `FamilyMember`, and `FamilyInvitation`.

Invitation requirements:

- Generate secure random tokens.
- Store token hashes rather than plaintext tokens where supported.
- Set an expiry.
- Bind invitation to an intended email.
- Prevent reuse after acceptance or revocation.
- Restrict issue/revoke operations to authorized administrators.

Email delivery can be deferred. A copyable invitation link is sufficient for the initial implementation, provided the acceptance flow is secure.

### Phase 1 acceptance checklist

- [ ] App deploys to an Amplify preview URL in `us-west-2`.
- [ ] New user can register and sign in.
- [ ] Authenticated user can create a family.
- [ ] Family admin can issue an invitation.
- [ ] A second user can accept the invitation.
- [ ] Both members see the same family and member list.
- [ ] Unauthorized users cannot read or modify the family.
- [ ] Viewer cannot perform administrator-only operations.
- [ ] Changing IDs in browser/API requests does not bypass authorization.
- [ ] Mobile and desktop layouts work.
- [ ] Lint, type checking, tests, and production build pass.
- [ ] README, architecture, security, and setup documentation are present.

### Phase 1 exclusions

Do not implement full finance, insurance, calendar, memory uploads, chat, or Bedrock AI in Phase 1. Show future modules as honest “Coming soon” states rather than fake working features.

---

### Phase 2–3 implementation — delivered

- **Phase 2 — Our Finances:** expense add/edit/delete with payer, category, date, notes, and privacy; monthly category budgets with spending progress; savings goals with progress; recurring bills with next-due tracking and estimated monthly total.
- **Phase 3 — Insurance:** private-by-default policy portfolio supporting term life, life/savings, health, family floater, vehicle, home, and other policies; renewal tracking; payment history; separate life-cover and health-cover summaries (never combined into one unlike total).
- **Shared security:** `PRIVATE`, `SHARED`, and `SELECTED_MEMBERS` visibility enforced by PostgreSQL RLS; `viewer` members are read-only; payment visibility inherits from the parent policy.
- **Tests:** `scripts/test-phase2-3-rls.mjs` validates visibility, roles, cross-family isolation, and payment inheritance through the Data API.

## 7.1 Local development and verification

```bash
npm install
npm test
npm run lint
npm run build
npm run build:amplify   # packages dist/ + server/index.mjs into .amplify/

# Option A: run against the local Amplify Gen 3 stack (requires Docker)
aws amplifygen3 local run
# If Windows reserves port 54323, use: aws amplifygen3 local run --gui-port 15432
# Apply migrations if needed:
aws amplifygen3 local migration apply

# Second terminal, Node 24:
npm run test:family-local   # synthetic local accounts, family creation, writing desk checks
npm run test:vault-local    # Vault transfer tests using Moto S3 emulator (see docs/VAULT-S3.md)

# Point the RLS suites at the local endpoint and key
export AMPLIFY_BACKEND_URL=http://localhost:3001
export AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local
export TEST_USER_PASSWORD='choose-a-throwaway-test-password'
npm run test:rls
node scripts/test-modules-rls.mjs
aws amplifygen3 local stop

# Option B: run RLS tests against the deployed preview backend
aws amplifygen3 backend info -e preview --profile tecfaro --region us-west-2 --output json
# Set AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY, and TEST_USER_PASSWORD in your shell, then:
npm run test:rls

# Deploy (preview is the default; production requires explicit confirmation)
aws amplifygen3 deploy -e preview --profile tecfaro --region us-west-2
```

For feature-specific setup and verification, see:
- [Private Vault S3 setup](docs/VAULT-S3.md)
- [Storytelling Writing desk setup](docs/STORYTELLING.md)
- [Next-phase mobile & offline plan](docs/NEXT-PHASE.md)

Never commit `.env*`, `.secrets/`, `amplify.local.json`, `docs/proof-private/`, or test credentials. Only `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` are safe to inline into the browser bundle, and neither is stored in the repository.

## 8. Delivery roadmap

See the [next-phase plan](docs/NEXT-PHASE.md) for the installable mobile app, offline privacy requirements and release checks.

| Phase | Scope | Status |
|---|---|---|
| Phase 1 | Foundation, authentication, family onboarding, secure dashboard | Delivered |
| Phase 2 | Expenses, budgets, savings goals, recurring bills, partner split | Delivered |
| Phase 3 | Insurance portfolio and policy renewal tracking | Delivered |
| Phase 4 | Calendar, events, in-app reminders | Delivered |
| Phase 5 | Our Journey, milestones, albums, time capsules, yearbook, optional private S3 Vault | Delivered |
| Phase 6 | Tasks, grocery lists, Our Space, Family Chat, notifications | Delivered |
| Phase 7 | Writing desk (local templates + optional Bedrock Converse); broader assistant tools remain planned | Implemented & deployed (cloud Bedrock inference optional/unverified) |
| Phase 8 | Security hardening, accessibility, performance, demo readiness | In progress (interactive demo live; video & Builder Center article pending) |

Prioritize a complete, coherent user journey over partially implemented modules.

---

## 9. Hackathon compliance — mandatory checklist

**Competition:** AWS Builder Center — **Amplify Your Ideas**  
**Official rules:** https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules  
**Official competition page:** https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas  
**Rules last updated by AWS:** December 9, 2026  
**Project category:** Personal Expression  
**Required category tag:** `#personal-expression`

The following checklist is based on the AWS Builder Center rules page retrieved on December 15, 2026. The project owner and coding agent must re-open the official rules and FAQ before submission because AWS may update competition details.

### 9.1 Eligibility and entry rules

- Participants must be at least 18 years old.
- Participants must have an AWS Builder Center profile (`builder.aws.com`).
- One entry is permitted per person or team.
- A team may contain up to five people.
- Amazon, AWS, their subsidiaries and affiliates employees, and their immediate family/household members are excluded under the published terms.
- Residents of the following countries or regions are excluded under the published terms: Afghanistan, Argentina, Australia, Brazil, Brunei, Croatia, Hong Kong, Indonesia, Italy, Kuwait, Malta, Philippines, Portugal, Qatar, Thailand, Uruguay, Vietnam, Saudi Arabia, Singapore, Russia, Cuba, Iran, North Korea, Belarus, Crimea, the so-called Donetsk People's Republic (DNR), the so-called Luhansk People's Republic (LNR), and the United Arab Emirates.
- Eligibility may be independently verified using public profiles and supporting evidence. Misrepresentation can result in disqualification.
- The application must be original and must not have been previously published.
- Participants retain ownership of their submission, but must have rights to all included content, code, images, fonts, audio, and other materials.

**Action for project owner:** Confirm personal eligibility and registration directly on the official Builder Center page. The coding agent must not infer or claim eligibility based on location or profile information.

### 9.2 Mandatory submission requirements

Every entry must include all of the following:

1. **AWS Agent Toolkit and Amplify skill**
   - Install the AWS Agent Toolkit.
   - Install the AWS Amplify skill in the toolkit.
   - Actually use the Amplify skill to build the application.
   - Retain evidence of installation and use, such as terminal output, agent session records, or screenshots.

2. **AWS Amplify application**
   - Build a web application with an AWS Amplify frontend.
   - Deploy it on AWS Amplify using the Amplify free tier as required by the competition.
   - Use the current Amplify platform and follow the current official skill/documentation.
   - Do not assume that every connected AWS service is included in the Amplify free tier. Check actual service charges separately.

3. **Public live application**
   - Provide a publicly reachable application URL.
   - The application must be live and accessible to both human judges and the AI scoring system at evaluation time.
   - A login wall, broken route, expired preview, inaccessible region restriction, or unavailable backend could prevent evaluation. Provide a safe judge/demo experience that exposes the intended product without exposing real personal or family data.
   - **Ship gate is pass/fail:** an application that is not live and reachable does not advance to judging, regardless of the quality of the idea or article.

4. **Public GitHub repository**
   - Provide a public GitHub repository containing the application source code and a README.
   - Include an OSI-approved open-source license.
   - Ensure the README explains the project and how another developer can understand/run it.
   - Do not commit credentials, secrets, production data, private policy documents, or personal family information.

5. **Demo video**
   - Video duration must be **less than three minutes**.
   - It must show the application in action.
   - It must verbally mention that the video/project was made for the **AWS Amplify Your Ideas Competition**.
   - The video description must begin with the exact text `#AWSAmplifyCompetition`.
   - Upload it publicly to YouTube, Vimeo, Facebook Video, or Youku.
   - Include the video URL in the submission.
   - Do not include third-party trademarks or copyrighted music/material unless permission has been obtained.

6. **AWS Builder Center article**
   - Publish an article of **at least 500 words** on AWS Builder Center.
   - It must include:
     - An overview of the build.
     - Why the application matters and what problem it solves.
     - A key insight or “aha” moment from the build.
     - A tip or resource for the builder community.
     - What the participant learned and what they would do differently.
     - The cost of running the application.
     - The selected app category.
     - Links to the live application, public code repository, and demo video.
   - Include the category tag `#personal-expression` on the project/submission.

7. **Original application**
   - The application must be original and not previously published.
   - Confirm that the code, design assets, images, fonts, audio, and other content are original, appropriately licensed, or used with permission.

### 9.3 Category alignment — Personal Expression

AWS describes Personal Expression as applications that help people create and share, with a digital portfolio builder as an example.

OpenFamily should make its Personal Expression value immediately obvious:
- Lead with **Our Journey**, the shared family timeline.
- Demonstrate meaningful family memories, stories, photographs, and milestones.
- Show how family members contribute to and preserve a shared story.
- Present finance, insurance, tasks, and calendar as supporting family-life capabilities—not as the entire product identity.
- Use a clear, emotionally meaningful story in the live application, article, and video.

Required category tag: `#personal-expression`.

### 9.4 Ship-gate verification

Before submission, independently test the following from a signed-out browser or clean browser profile:

- [ ] Public Amplify URL loads over HTTPS.
- [ ] The landing/demo experience is accessible to judges and automated evaluation.
- [ ] The application backend is available.
- [ ] Main navigation and key demo routes work.
- [ ] No critical console errors or broken assets.
- [ ] No accidental exposure of real user/family information.
- [ ] The live URL remains deployed and reachable through the judging period.
- [ ] All required submission artifacts and links are present.

Do not rely only on a local development server or an Amplify preview URL that may be deleted or expire. Confirm the appropriate persistent public deployment approach in the current Amplify workflow.

### 9.5 Demo video plan (target 2:45; must remain under 3:00)

1. **0:00–0:15 — Competition and introduction:** Verbally identify the AWS Amplify Your Ideas Competition and introduce OpenFamily.
2. **0:15–0:35 — Problem:** Explain that family information and memories are fragmented across separate applications.
3. **0:35–1:15 — Product experience:** Show family onboarding and the shared family home.
4. **1:15–1:55 — Personal Expression:** Demonstrate Our Journey with a real working milestone, photo/memory, and timeline interaction.
5. **1:55–2:25 — Practical family value:** Show one completed workflow such as a shared event, expense, or insurance renewal reminder, if implemented.
6. **2:25–2:45 — AI and AWS:** Demonstrate an implemented AI capability if available; explain the relevant AWS services and close with the product promise.

Video description must start with:

```text
#AWSAmplifyCompetition
```

Only demonstrate features that are actually deployed and working. Use clearly identified synthetic/demo data. Do not expose personal data or policy numbers.

### 9.6 AWS Builder Center article structure (minimum 500 words)

Suggested title: **Building OpenFamily with AWS Amplify: Preserve yesterday. Organize today. Write tomorrow.**

The article must cover every required item:
1. Problem and target users.
2. OpenFamily's vision and why it matters.
3. Why Personal Expression is the selected category.
4. Build overview and AWS architecture.
5. The “aha” moment or key insight.
6. A useful tip or resource for other builders.
7. What was learned and what would be done differently.
8. Actual operating cost, with assumptions and time period.
9. Public links to the live app, GitHub repository, and demo video.

Do not publish a generic product description alone; tell the actual build story and include honest lessons learned.

### 9.7 Cost disclosure

The application must report the cost of running it. Use actual AWS billing and service usage where possible, supplemented by a clearly labelled estimate if the app has only been running briefly.

A previous planning estimate for a low-usage demo was **US$5–US$15/month**. This is an indicative planning range, not an AWS quote and not a guaranteed free-tier outcome. Recalculate it using the actual deployed architecture and region before publishing.

The disclosure should state:
- AWS services actually deployed.
- AWS region (`us-west-2` for OpenFamily application resources).
- Measurement period and assumptions.
- User, API, storage, and data-transfer assumptions.
- Bedrock model and input/output token usage, if Bedrock is enabled.
- Any free-tier allowances or promotional credits assumed.
- Charges not included, such as taxes or development effort.

Set AWS Budget alerts and monitor actual usage. Budget alerts notify the owner; they do not automatically cap or stop spending.

### 9.8 Judging criteria

AWS lists four equally weighted criteria:

| Criterion | Weight | What OpenFamily should demonstrate |
|---|---:|---|
| Technical innovation and originality | 25% | Thoughtful use of Amplify/AWS and a distinctive family experience |
| Craft and execution | 25% | Reliable live app, polished responsive UI, good error handling, maintainable code, useful README |
| Usefulness and impact | 25% | A clear real-world family problem solved through working workflows |
| Creativity and storytelling | 25% | Memorable Our Journey experience and a clear, compelling article/video story |

The judging process described by AWS:
- Gate 1: AI scoring and human review; top 100 advance.
- Gate 2: Human judging; 50 finalists selected.
- Finalist revisions: finalists receive feedback and one week to revise within the communicated window.
- Gate 3: Final human judging.

### 9.9 Dates and deadline

- Competition period begins: **December 7, 2026, 5:00 PM Pacific Time**.
- Submission deadline: **January 15, 2027, 11:59 PM Pacific Time**.
- India Standard Time conversion: **January 16, 2027, 1:29 PM IST**.

The deadline is strict. Submit well before the final hours and verify the date/time shown on the official Builder Center submission page.

### 9.10 Official verification record

- Official rules URL: https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules
- Official competition page: https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas
- Rules last updated by AWS: December 9, 2026
- This README rules review date: December 15, 2026
- Project owner eligibility: **Must be confirmed by the participant**
- Final submission and deadline: **Must be reconfirmed on Builder Center before submission**

If the official rules change, update this section and `HACKATHON-COMPLIANCE.md`. The official AWS terms take precedence over this README.

---

## 10. AI coding agent operating instructions

The coding agent must follow these rules throughout implementation:

1. Read this README before making changes.
2. Read the installed AWS Amplify skill and relevant bundled references before using Amplify commands or designing its backend.
3. Follow current official AWS documentation for all Amplify APIs, CLI commands, authentication, data modeling, authorization, and deployment.
4. Inspect the repository and current AWS identity before making changes.
5. Use `us-west-2` for OpenFamily application resources.
6. Use the existing authenticated AWS account; never ask the developer to paste credentials into chat or source files.
7. Do not create billable or destructive AWS resources without showing the resource plan and receiving approval.
8. Do not modify or delete unrelated AWS resources.
9. Never commit secrets, tokens, credentials, private policy documents, or real family data.
10. Implement real backend workflows; do not substitute static mockups for working features.
11. Enforce authorization in the backend, not only in the frontend.
12. Write tests for cross-family access, role restrictions, private records, and invitation security.
13. Use migrations or the platform's supported schema workflow; do not make undocumented manual database changes.
14. Keep dependencies minimal and maintain strict TypeScript checks.
15. Update this README and architecture/security documents when implementation decisions change.
16. Maintain a clear list of completed, incomplete, and unverified requirements.
17. Do not claim tests or deployment succeeded unless tool output confirms success.
18. Before hackathon submission, re-check every competition requirement against the official rules.

### Suggested project documentation

- `README.md` — product, setup, roadmap, rules, and agent instructions.
- `ARCHITECTURE.md` — architecture, services, data flow, and decisions.
- `SECURITY.md` — authentication, authorization, privacy, threat considerations.
- `HACKATHON-COMPLIANCE.md` — official rule mapping, evidence, links, and submission checklist.
- `.env.example` — placeholders only; never real credentials.

---

## 11. Definition of success

OpenFamily succeeds when a family can use one trusted digital space to coordinate its responsibilities, understand its finances, manage protection policies, preserve its memories, and plan meaningful moments together.

The first release should prove the secure family foundation. Subsequent releases should deliver useful family workflows. AI should make those workflows easier without compromising privacy or control.

**OpenFamily — Preserve yesterday. Organize today. Write tomorrow.**
