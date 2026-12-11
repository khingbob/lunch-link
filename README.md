# LunchLink

A campus lunch demo with fictional groups at Mensa Garching. Each lunch lasts 45 minutes.

## Web demo

```sh
npm ci
npm run dev
```

Open Vite’s **Network** URL in Safari or Chrome on a phone connected to the same Wi-Fi.

Select **Find my table** to personalize the timetable. Languages and topics are optional, and the preview updates as you make choices. Pick a time range to see lunches that fit entirely within it. In **For you**, shared interests rank first, followed by familiar lunch-mates. Use **People** or **My lunches → Past** to add someone to your friend list.

The demo provides public and invite-only lunches, local bookings, and a sample invite code (`LL-GARCH7`). Preferences, friends, and bookings stay in the current browser. There are no real accounts, enrolment checks, or reserved seats.

The web demo uses the navy, blue, and white hierarchy of the [TUM Garching campus site](https://www.tum.de/en/about-tum/locations/garching), with separate LunchLink branding. Roboto is distributed under the [SIL Open Font License](public/roboto-OFL.txt). The timetable bars correspond to actual lunch start and end times.

```sh
npm test
npm run build
```

## Native foundation

`apps/mobile` contains an Expo SDK 58 app for iOS and Android. The web and native apps share fixtures, matching, and booking rules through `packages/lunch-core`. Each runs a local demo session. See [native setup](apps/mobile/README.md).
