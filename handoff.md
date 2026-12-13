# LunchLink demo handoff

The latest prototype code is `919304d` on `feature/mobile-demo`. The initial handoff checkpoint is `0b8fbaf`. The previous web demo is at `2deeba7` on `feature/tuesday-prototype`. Both are feature branches. Keep main untouched. Use isolated feature worktrees and review and test before integrating into develop.

## Run locally

Use Node 22.13 or later. Run `npm ci` at the repository root and `npm ci --prefix apps/mobile` for native development. Dependencies are locked separately. Run `npm run dev -- --port 5200 --strictPort` for the web demo or `npm start --prefix apps/mobile` for Expo. See [mobile instructions](apps/mobile/README.md) for native builds.

## Resume here · 13 December 2026

Use the `lunch-link-mobile` worktree on `feature/mobile-demo`. The prototype is the only scope. Use Git CLI and Codex worktrees. Push tested features individually. Do not merge to main without explicit approval. The four local `feature/refine-*` investigations are integrated into the commits below. No separate merge is needed.

### Latest additions · teammate verification pending

The owner asked Codex to stop testing and leave verification to teammates. The following changes were pushed without tests or builds. Use the branch tip. Commit `fae7f91` restores the existing private mutual match module after a filename collision in `6772950`.

- From a booked table sign, share the meeting time, address, landmark and sign with **Share meeting directions**. Web falls back to copying the note. No room code or member list is included.
- Open a past booking under **My lunches → Past** on web, or **Profile → Lunch history → Past lunches** on mobile. **Plan a reunion** starts an editable invite-only draft using the previous venue and the next free break within a week. It copies no seats, table number, description, chat or private notes. Invite people separately after creating.
- Add a note of up to 400 characters to a past lunch. It stays in the local demo profile, survives sign-out and is visible to anyone using that profile. Delete notes before sharing a device.
- A 320px browser check before the stop request found no hosting console errors. The follow-up CSS change shortens the progress marks to keep the counter together.
- Native project generation ran locally. Android compilation was interrupted at the owner's request. No installed app or physical microphone verification was completed. The results below apply to the previous checkpoint only.

### Current walkthrough

- `713d005` **Continue as a demo student** enters immediately, including after sign-out. **Register with my preferences** starts Languages → Interests. This resolves the ambiguous login request in favor of instant demo entry. Switch Mensa only from the top right of For you. Garching is the default.
- `a52be28` The header flame opens Lunch streak. **Profile → Lunch history** contains Wrapped and the collapsed friendship graph. Open **Smart reminders** separately.
- `0a96298` For you uses today. Pick other dates in Search. Use **Lunch hours → Schedule settings** or **Profile → Schedule settings** for weekly hours and .ics imports. A manual override replaces an imported break for that date.
- `7bf774c` **Invite code** is beside **Create lunch**. Try `LL-GARCH7`. Hosting goes through Details → Time & place → Group. Check Back preserves the draft. Tables remain optional.
- `bf0a353` Open **Concierge** beside Explore or from the web sidebar under For you. The web route is `/#/for-you/concierge`. Type or tap **Speak**. A listening bubble appears and the final transcript starts the search automatically. **Edit request** revises the result. Joining always needs a separate action. Without a provider key, local matching works.
- `e2a0146` Explore explains the five options in a single menu. Both clients use `packages/lunch-core/src/explore.ts`.

### Verification and next session

Codex implemented the owner’s design requests on web and native. 252 tests passed across 24 files. Web build, mobile typecheck and Expo iOS and Android bundle exports passed. Playwright CLI in Chrome verified instant entry, venue persistence, Profile, Explore, schedule navigation, hosting through submission and the updated concierge smoke test. Home had no horizontal overflow across eight widths from 320 to 1280 pixels. Native interaction mocks covered registration, settings, scheduling, hosting, invite codes and voice cancellation.

Run the Playwright CLI check from [README](README.md#checks) in a fresh session. Use the CLI skill, not MCP. CLI browser launch needs sandbox approval. The smoke test simulates German speech and a keyless server. Physical microphone permissions, real provider responses and installed iOS and Android builds remain unverified. Next check those on devices, then recheck the final small-screen Code label and hosted-lunch console after the React key fix. The web server was running at http://localhost:5200 at handoff.

## What works

- The React and Vite website and Expo SDK 58 React Native app share TypeScript domain logic in `packages/lunch-core/src`. Start in `src/App.tsx` or `apps/mobile/App.tsx`.
- Try Garching, English and Side projects. Join a weekly lunch, check the meeting landmark, show the group sign and expand the optional table map. Try Lina as a friend, or open the private demo invitation with `LL-GARCH7`.
- Demo lunches last 45 minutes between 11 and 14. An overlap blocks joining or hosting. Repeat bookings cover four weeks. Hosts can choose a meeting landmark without assigning a table.
- The web demo uses localStorage. Mobile uses a device-local JSON file. Student accounts, sample profiles, directions and physical table occupancy are simulated. The [demo walkthrough](README.md) covers the new features.

## Shared demo sessions

- Run Vite on port 5200. Both clients use `packages/lunch-core/src/useRooms.ts` with the in-memory service in `server/rooms.ts`. QR codes point to one date. Use separate browser profiles or phones to simulate different students. Two tabs with the same storage represent one user.
- Real devices must join the same code to share a room. Sample groups and Roulette candidates are fictional. Bring a friend reserves a seat for a consenting demo friend. Guests can indicate arrival, chat until the end of lunch and privately choose whom to meet again. The server reveals mutual choices only. Sample student replies are simulated.
- Waitlists hold seats in order until accepted or declined. Open the full gaming table to simulate a cancellation. Keep the app open for updates. No background push service is configured.
- Use only fictional data on a trusted LAN. Shared rooms are unauthenticated and disappear on restart. The clients retain their local bookings. Generate a fresh invitation to share again.
- Timetable import reads up to four weeks of calendar events on the device. It accepts Munich time, floating local times and UTC, including common daily and weekly repeats. Selected free windows override manual hours. The file and class titles stay off the server.

## December shortlist checkpoint

Codex implemented the student shortlist on web and native, one push per feature. The owner selected the features and requested a compact demo. See [walkthrough](README.md#try-the-social-features). No new dependencies are needed.

- Discovery defaults to Balanced. Mood is temporary. Familiarity and blind previews persist. Check `recommendLunches` in `lunch.ts` before changing rankings. Autopilot and the concierge use the same eligibility checks.
- Open `packages/lunch-core/src/concierge.ts` for fallback matching, `server/concierge.ts` for the optional OpenAI request and `apps/mobile/modules/lunch-voice` for system speech. The server reads the process environment. No live key was used. The demo has no account controls or spending limits, so keep it on a trusted network.
- The live invitation watch is session-only and uses the selected Mensa. Plus One guest links expire with the shared room. Profile recaps use Munich time and assume attendance at the end of a booked lunch. Streaks count weeks with a first meeting. The graph stays collapsed in Profile.

### Verification at 65e607e

247 tests passed, including mocked provider and speech cases. Web build, mobile typecheck and both Expo bundle exports passed. Mocked web and native component checks exercised voice transcript editing on web, break length, search and preview. Native mocks also checked cancellation, preference persistence, booking and chat.

Playwright CLI 0.1.26 passed the [Chrome smoke test](checks/concierge.js) at 360 × 800 after approval to run outside the sandbox. It simulated German speech and checked transcript editing, the 45-minute minimum, local matching and preview without booking. At 320 × 700, blind matching and Adventurous persisted through reload. The real keyless endpoint returned HTTP 204 and the client displayed a local match. Neither the preferences nor the result dialog overflowed horizontally.

Live microphone, real provider responses, native builds and physical device checks remain open for the new flows. Check iOS permission prompts and Android speech cancellation after rebuilding. Recheck on a phone with reduced motion enabled.

## Earlier verification at 3fea181

`npm test` passed 149 tests on Node 26.13.0 with npm 11.20.0. `npm run build` and `npm --prefix apps/mobile run typecheck` passed. Playwright verified registration, venue switching, weekly hours, calendar import and clearing, group selection, paired booking, chat, arrival updates, mutual choices and a cancellation with three independent browser sessions. Phone layouts were checked down to 320 CSS pixels. Native interactions were checked with mocks. Both `npm --prefix apps/mobile run export:ios` and `npm --prefix apps/mobile run export:android` produced JavaScript bundles. Actual device and emulator testing remains open. Simulator access was blocked in the development sandbox.

## Preference redesign

The team’s local `gemini` branch contributed `fa4d5b5`. Codex integrated and refined those changes in `3cfa68e` and `ceaf38c`. Both clients support 54 specific interests under nine topics, custom interests and tags on hosted lunches. Specific matches rank above related topics. Use the homepage Mensa selector. Venue changes affect discovery and hosting. Existing bookings and overlap checks span venues.

Venue names and addresses were checked against the Studierendenwerk listings for [Garching, Arcisstraße and Martinsried](https://www.studierendenwerk-muenchen-oberbayern.de/gastronomie/standorte-und-oeffnungszeiten/infopoints-servicebueros/) and [Weihenstephan](https://www.studierendenwerk-muenchen-oberbayern.de/gastronomie/standorte-und-oeffnungszeiten/freising-weihenstephan/). The 96-table map applies only to Garching. All indoor meeting cues and opening times are demo assumptions.

Drag both ends of a break in 15-minute steps. Use **Schedule settings → Weekly hours** to apply it to weekdays of your choice. One-day exceptions survive reloads. Changing the weekly schedule replaces exceptions for the edited weekdays only.

## Next verification

On real iOS and Android devices, check the slider while scrolling, chip selection with the keyboard open, native file persistence after relaunch and the Android back button. The local mock checks cannot establish gesture or layout behavior on device.
