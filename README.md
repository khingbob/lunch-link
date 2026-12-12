# LunchLink

A campus lunch demo with fictional groups at Mensa Garching. Each lunch lasts 45 minutes.

## Web demo

```sh
npm ci
npm run dev
```

Open Vite’s **Network** URL in Safari or Chrome on a phone connected to the same Wi-Fi.

Choose **Continue as a demo student**, then select conversation languages and interests or skip setup. **For you** shows one available match at a time, prioritizing shared interests, friends and previous lunch-mates. Tap **Pass** or swipe left. Undo a pass by swiping right. After three passes or the last match, **Search lunches** shows all tables for that break. **Skip to search** goes there immediately.

- Tap **Any time** to preview a break. Choose **Weekly** to apply one break to several days. Use **Custom time** to set a different start and finish.
- Try **Tech & ideas** and **English** for the weekly sample. Join one date or the remaining series. **Manage** handles dates, calendar exports, leaving and cancellation.
- Choose a first-floor meeting place when hosting. The main stairs are the default. Everyone sees the landmark and directions, even without a table. After joining, tap **Show table sign** so the group can spot you.
- **Add a table (optional)** adds a destination after the group meets. **Table map** shows one area at a time. Switch areas or jump to any of 96 table numbers. All indoor directions and tables are illustrative. No seats are reserved.
- After joining, use **Invite** to add a past lunch-mate and open the demo inbox. Try Lina at noon. You can also use **Enter invite code** with `LL-GARCH7`.
- **Create lunch** supports one-time, daily, weekly and fortnightly schedules. Repeating lunches cover four weeks, including weekends for demonstrations.

Preferences, friends, invitations and bookings stay in the current browser. No real accounts or enrolment checks are used.

Photography comes from [Unsplash](https://images.unsplash.com/photo-1528605248644-14dd04022da1), with demo portraits from [Pravatar](https://pravatar.cc/).

```sh
npm test
npm run build
```

## Native demo

`apps/mobile` contains an Expo SDK 58 app for iOS and Android. The web and native apps share fixtures, matching, and booking rules through `packages/lunch-core`. Each runs a local demo session. See [native setup](apps/mobile/README.md).
