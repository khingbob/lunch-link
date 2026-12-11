# LunchLink

A mobile-friendly campus lunch prototype with fictional groups at Mensa Garching. Lunch slots are 45 minutes between 11:00 and 14:00.

## Run locally

Requires Node.js 22.18+ and npm.

```sh
npm ci
npm run dev
```

On an iPhone or Android phone connected to the same Wi-Fi, open the **Network** URL Vite prints in Safari or Chrome. If the default port is occupied, use `npm run dev -- --port 5174`.

```sh
npm test
npm run build
npm run preview
```

## Included

- Select **Get started**, choose spoken languages and optional topics, then open **For you**. It suggests open lunches in a shared language, with topic matches first. Browse **All lunches** at any time.
- Change your choices in **Profile → Edit preferences**.
- Discover lunches by topic, date, finish time, and available seats. Search and sort results.
- Create, edit, or cancel open and invite-only lunches. The host counts toward the seat limit.
- Join, confirm leaving, and save lunches. The demo prevents overlapping bookings within this browser.
- Redeem an invite code or URL, copy invites, and export a calendar event in the Europe/Berlin timezone.
- Find the meeting spot, share post-lunch feedback, and record a concern.
- Accessible dialogs, keyboard navigation, reduced-motion support, and responsive layouts.

## Preview boundaries

**This is a local frontend prototype.** Six open lunches, one sample invitation (`LL-GARCH7`), and a demo student account let you try the flows without credentials.

- TUM single sign-on is not integrated. No password is collected and enrollment is not verified. The demo must not be used to claim verified student access.
- Preferences, lunches, memberships, saves, feedback, and reports are stored in this browser's `localStorage`. Changes sync between tabs on the same origin, not across devices. Clearing browser data resets the preview. Avoid submitting sensitive information.
- Invite-only lunches are visible to participants and through a valid local invite. Invite checks demonstrate the intended behavior, but frontend storage is not a security boundary. Cross-device invitations require a backend.
- Feedback and reports are saved locally only. No moderator or project team receives them, and there is no AI moderation or live emergency response.
- There is no Mensa partnership or reserved seating. Groups meet by the main entrance and choose a table together.

## Before a live campus pilot

Connect institution-approved TUM SSO and server-side enrollment checks. Add a shared database, session handling, authorized APIs, transactional seat allocation, secure invitations, moderation/report delivery, a privacy notice and retention policy. Confirm the meeting arrangement with Mensa administration before advertising reserved tables. Sponsor placements, ads, and expansion beyond Garching are intentionally outside this MVP.

## Stack and checks

React 19, TypeScript, Vite, Base UI dialogs, Lucide icons, Sonner notifications, and Vitest. `src/model.test.ts` covers recommendation ranking and eligibility, booking rules, and browser persistence.

Photography from [Unsplash](https://images.unsplash.com/photo-1528605248644-14dd04022da1).
