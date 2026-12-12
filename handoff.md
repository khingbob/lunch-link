# LunchLink demo handoff

The last verified checkpoint before the preference redesign is `7452b6b` on `feature/mobile-demo`. The previous web demo is at `2deeba7` on `feature/tuesday-prototype`. Both are feature branches. Keep main untouched. Use isolated feature worktrees and review and test before integrating into develop.

## Run locally

Use Node 22.13 or later. Run `npm ci` at the repository root and `npm ci --prefix apps/mobile` for native development. Dependencies are locked separately. Run `npm run dev -- --port 5200` for the web demo or `npm start --prefix apps/mobile` for Expo. See [mobile instructions](apps/mobile/README.md) for native builds.

## What works

- The React and Vite website and Expo SDK 58 React Native app share TypeScript domain logic in `packages/lunch-core/src`. Start in `src/App.tsx` or `apps/mobile/App.tsx`.
- Try English and Tech & ideas. Join a weekly lunch, check the meeting landmark, show the group sign and expand the optional table map. Try Lina as a friend, or open the private demo invitation with `LL-GARCH7`.
- Demo lunches last 45 minutes between 11 and 14. An overlap blocks joining or hosting. Repeat bookings cover four weeks. Hosts can choose a meeting landmark without assigning a table.
- The web demo uses localStorage. Mobile uses a device-local JSON file. Accounts, invitations, occupancy and directions are simulated. No live student verification, cross-device sync, official floor plan or physical seat reservations.

## Verification at the checkpoint

`npm test` passed 85 tests. `npm run build` and `npm --prefix apps/mobile run typecheck` passed. Nine Playwright scenarios passed, including mobile and desktop map navigation, meeting place edits, booking and invitation flows. Native interactions were checked with mocks. Both `npm --prefix apps/mobile run export:ios` and `npm --prefix apps/mobile run export:android` produced JavaScript bundles. Actual device and emulator testing remains open. Simulator access was blocked in the development sandbox.

## Next demo changes

Expand searchable interests and use them in ranking. Choose a Mensa at registration and scope discovery and hosting to that venue. Make break selection easier to adjust for today and repeat on chosen weekdays. Preserve existing bookings and Garching defaults for older demo sessions.
