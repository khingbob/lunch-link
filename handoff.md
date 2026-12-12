# LunchLink demo handoff

The latest verified prototype code is `ceaf38c` on `feature/mobile-demo`. The initial handoff checkpoint is `0b8fbaf`. The previous web demo is at `2deeba7` on `feature/tuesday-prototype`. Both are feature branches. Keep main untouched. Use isolated feature worktrees and review and test before integrating into develop.

## Run locally

Use Node 22.13 or later. Run `npm ci` at the repository root and `npm ci --prefix apps/mobile` for native development. Dependencies are locked separately. Run `npm run dev -- --port 5200` for the web demo or `npm start --prefix apps/mobile` for Expo. See [mobile instructions](apps/mobile/README.md) for native builds.

## What works

- The React and Vite website and Expo SDK 58 React Native app share TypeScript domain logic in `packages/lunch-core/src`. Start in `src/App.tsx` or `apps/mobile/App.tsx`.
- Try Garching, English and Side projects. Join a weekly lunch, check the meeting landmark, show the group sign and expand the optional table map. Try Lina as a friend, or open the private demo invitation with `LL-GARCH7`.
- Demo lunches last 45 minutes between 11 and 14. An overlap blocks joining or hosting. Repeat bookings cover four weeks. Hosts can choose a meeting landmark without assigning a table.
- The web demo uses localStorage. Mobile uses a device-local JSON file. Accounts, invitations, occupancy and directions are simulated. No live student verification, cross-device sync, official floor plan or physical seat reservations.

## Verification at the checkpoint

`npm test` passed 97 tests. `npm run build` and `npm --prefix apps/mobile run typecheck` passed. Thirteen Playwright scenarios passed, including registration, venue switching, range dragging, weekly hours, mobile and desktop map navigation, meeting place edits, booking and invitation flows. Native interactions were checked with mocks. Both `npm --prefix apps/mobile run export:ios` and `npm --prefix apps/mobile run export:android` produced JavaScript bundles. Actual device and emulator testing remains open. Simulator access was blocked in the development sandbox.

## Preference redesign

The team’s local `gemini` branch contributed `fa4d5b5`. Codex integrated and refined those changes in `3cfa68e` and `ceaf38c`. Both clients support 54 specific interests under nine topics, custom interests and tags on hosted lunches. Specific matches rank above related topics. Choose a Mensa at registration or edit preferences later. Venue changes affect discovery and hosting. Existing bookings and overlap checks span venues.

Venue names and addresses were checked against the Studierendenwerk listings for [Garching, Arcisstraße and Martinsried](https://www.studierendenwerk-muenchen-oberbayern.de/gastronomie/standorte-und-oeffnungszeiten/infopoints-servicebueros/) and [Weihenstephan](https://www.studierendenwerk-muenchen-oberbayern.de/gastronomie/standorte-und-oeffnungszeiten/freising-weihenstephan/). The 96-table map applies only to Garching. All indoor meeting cues and opening times are demo assumptions.

Drag both ends of a break in 15-minute steps. Select **Repeat weekly** to apply it to weekdays of your choice. One-day exceptions survive reloads. Changing the weekly schedule replaces exceptions for the edited weekdays only.

## Next verification

On real iOS and Android devices, check the slider while scrolling, chip selection with the keyboard open, native file persistence after relaunch and the Android back button. The local mock checks cannot establish gesture or layout behavior on device.
