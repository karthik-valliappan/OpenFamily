# OpenFamily next phase: installable mobile app

Status: planned, not part of the current release.

Goal: let a family member install OpenFamily, launch it from the home screen and safely recover from a lost connection without exposing family data on a shared device.

## 1. Verify the current release first

- [ ] Check the Amplify preview deployment for the exact Git commit. Confirm all nine migrations are applied and both `/api/vault` and `/api/storytelling` return JSON.
- [ ] With synthetic accounts, check private and shared records, viewer permissions, a sealed letter, yearbook filtering, currency formatting and language selection.
- [ ] Confirm the unconfigured experience: 2 MiB database attachments and local writing templates. A successful deployment alone does not activate S3 or Bedrock.
- [ ] After separate approval, follow [private S3 setup](VAULT-S3.md) and [Bedrock setup](STORYTELLING.md) in preview. Verify browser transfers, model quality, privacy and costs before production.

## 2. Build the PWA

- [ ] Add a web app manifest, standalone display, theme colors, 192 and 512 pixel icons, maskable artwork and an Apple touch icon.
- [ ] Offer installation when supported, with manual instructions for iOS Safari. Do not prompt on every visit.
- [ ] Cache only versioned public assets and a generic offline screen. Keep authentication, APIs, invitations, user records, signed URLs, files and generated drafts out of the service worker cache.
- [ ] Show an offline notice and a retry action. Do not queue uploads, saves, invitations or financial transactions for background replay.
- [ ] Notify users when an update is ready. Apply it only after confirmation so unfinished stories and forms survive until the user is ready.

## 3. Acceptance checks

- [ ] Install and relaunch on Android Chrome and iOS Safari. Check desktop navigation and narrow layouts in English, Tamil and Hindi.
- [ ] Disconnect during a draft and reconnect. Verify that retry does not duplicate a record and that the app never reports an unsaved item as saved.
- [ ] Sign out and switch accounts on the same device. Verify that offline mode, Back navigation and cached resources do not reveal the previous family's content.
- [ ] Check update behavior with an unfinished letter. Run `npm test`, `npm run lint`, `npm run test:family-local`, `npm run test:vault-local` and `npm run build:amplify`.
- [ ] Validate the preview on real devices before requesting a production release.

## Later work

- Voice-to-memory: opt-in microphone access, editable transcript, explicit save and a text fallback.
- Localization: finish Tamil and Hindi forms, validation messages and accessibility labels.
- Notifications: opt-in reminders with generic lock-screen text and revocable device subscriptions.
- Competition submission: record a memory-to-yearbook walkthrough using synthetic content and only verified hosted features.
