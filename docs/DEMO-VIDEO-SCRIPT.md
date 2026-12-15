# OpenFamily — Demo Video Script (Target: 2:45, Strictly < 3:00)

## Upload Checklist
- **Platform:** YouTube (Public or Unlisted—ensure public/accessible to judges), Vimeo, Facebook Video, or Youku
- **Description (MUST start with this exact line):**
```text
#AWSAmplifyCompetition

OpenFamily — One space. One journey. One family.
Built for the AWS Amplify Your Ideas Competition (#personal-expression) using AWS Amplify Gen 3 in us-west-2.

Live App: https://openfamily.amplify.app
GitHub: https://github.com/karthik-valliappan/OpenFamily
```
- **Data Rule:** Show only clearly synthetic/demo data (`The Rivera-Chen Family`). Do not show real personal data, real policy numbers, or AWS account/IAM credentials.

---

## Shot-by-Shot Script (2:45)

### 0:00–0:15 — Competition & Introduction
- **On screen:** Open `https://openfamily.amplify.app` in a clean browser window.
- **Voiceover:**  
  *"Hi! This is OpenFamily, built for the **AWS Amplify Your Ideas Competition** in the Personal Expression category. OpenFamily is a shared digital home for couples and families: one space, one journey, one family."*

### 0:15–0:35 — The Problem
- **On screen:** Scroll briefly over the landing page module cards.
- **Voiceover:**  
  *"Families today scatter their lives across separate apps—spreadsheets for expenses, folders for insurance policies, calendars, chat threads, and camera rolls. Meaningful memories get buried under logistics. OpenFamily brings both together while keeping family stories front and center."*

### 0:35–1:05 — Public Interactive Demo & Personal Expression (`Our Journey`)
- **On screen:** Click **Explore Interactive Demo (No Sign-Up)**. Show **Our Journey** timeline and click category filters (`Milestone`, `Family Story`, `Adventure`).
- **Voiceover:**  
  *"Anyone can explore the interactive demo without hitting a login wall. Our signature Personal Expression module is **Our Journey**—a chronological family timeline where members capture milestones, traditions, and everyday stories together."*

### 1:05–1:45 — Live Authenticated Family, Albums & `Our Journey`
- **On screen:** Sign in with a synthetic demo account -> show **Our Home** -> open **Our Journey**, create a new Album and a new Milestone (e.g., `SHARED` visibility), and show it appearing immediately on the timeline.
- **Voiceover:**  
  *"Signing in unlocks your private family space powered by AWS Amplify Gen 3. Here in **Our Journey**, we can organize memories into albums, filter by category, and choose whether an entry is shared with the family or kept private."*

### 1:45–2:20 — Supporting Family Workflows (`Finances & Insurance`, `Calendar & Tasks`, `Our Vault`)
- **On screen:** Switch to **Finances & Insurance** (show separate Life Cover vs Health Cover totals and expenses), then **Calendar & Tasks** (add/check off a task), then **Our Vault** (show `PRIVATE` vs `SHARED` document registry).
- **Voiceover:**  
  *"Beyond memories, OpenFamily helps families stay organized: tracking household expenses, keeping life and health insurance policies and renewals clear, coordinating calendars and grocery lists, and registering sensitive documents in **Our Vault**."*

### 2:20–2:45 — Security, AWS Amplify Gen 3 Architecture & Closing
- **On screen:** Open **Family & Roles** showing `family_admin` / `adult_member` / `viewer` roles and a copyable email-bound invitation link, then return to **Our Home**.
- **Voiceover:**  
  *"Under the hood, OpenFamily runs on AWS Amplify Gen 3 in `us-west-2` with managed PostgreSQL, Row-Level Security, and single-use, email-bound SHA-256 invitations—so every family's data stays strictly isolated. OpenFamily: one space, one journey, one family. Thanks for watching!"*
