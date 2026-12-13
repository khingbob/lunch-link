# LunchLink mobile

The iOS and Android prototype uses Expo SDK 58 and the same seeded lunches and matching rules as the web prototype. Bookings, weekly breaks, friends and preferences are stored on this device.

## Run locally

Use Node.js 22.13 or later and run these commands from `apps/mobile`.

```sh
npm ci
npm start
```

Open the bundle in an Expo Go build compatible with SDK 58. To build a local native app instead, run `npm run ios` with Xcode and an iOS simulator or `npm run android` with Android Studio and an emulator or connected Android device. Expo generates the platform projects during those builds.

## Voice input

Open **Concierge** beside **Explore**. Expo Go supports typing and keyboard dictation. Rebuild the native app with `npm run ios` or `npm run android` to include the local Expo module in `modules/lunch-voice`. The **Speak** button requires an available system speech service. Select English or German before dictating. Speech starts a search automatically. For typed requests, tap **Find my lunch**. See [server setup](../../README.md#lunch-concierge) for optional AI interpretation. Keep provider keys exclusively on the server.

## Connect to other devices

Run `npm ci` and `npm run dev -- --port 5200 --strictPort` from the repository root in another terminal. Keep both devices on the same trusted Wi-Fi. Expo uses the development computer’s host on port 5200. To override it, start Expo with `EXPO_PUBLIC_LUNCH_URL=http://YOUR_COMPUTER_IP:5200 npm start`. Use the LAN address printed by Vite.

Open a booking and choose **Invite friends** to create a QR invite. Scanning opens the web app. To join in the native app, use **For you → Invite code**. Use **Arrivals** and **Group chat** after joining. **Profile → Friends & past lunch mates → Lunch again?** shows private choices after lunch.

## Verify

```sh
npx expo install --check
npm run typecheck
npm run export:ios
npm run export:android
```

## Try the demo

1. Register with English and **Side projects** at the default Garching venue to see a weekly lunch. Open **Choose dates** and join the series.
2. Check the first-floor meeting place, display the sign and expand the table map. Reopen the app to check **My lunches**.
3. Add Lina in **Profile → Friends & past lunch mates**. Open a booking and choose **Invite friends** to try her response locally.
4. Use **+ Create** on For you to create a lunch at a different time. Choose a meeting place and leave the table blank. Table numbers and indoor directions are fictional.
5. Under **For you**, tap **Any time** and choose a lunch break. Drag the range or adjust each end in 15-minute steps. Open **Schedule settings → Weekly hours** for chosen days. Use **Search** to browse groups or use **For you → Invite code** for the demo invite `LL-GARCH7`.
6. Under **Explore lunches**, try **Matching preferences**, **I’m hungry**, **Autopilot** or **Lunch Roulette**. Open a full table to join its waitlist.
7. In **Profile → Schedule settings → Import timetable**, pick a university calendar or paste its .ics text. Verify the proposed breaks before applying them.
8. Switch Mensa on For you and edit interests in **Profile**. Try Arcisstraße with Photography. Your Garching bookings stay in **My lunches**.

## Shared code

The Vite site and Expo app both load `packages/lunch-core` for fixture data, availability rules, booking constraints, and recommendation ranking. The web demo uses browser storage. The native app saves a demo JSON file with Expo FileSystem. Shared dates, invitations and chat use the in-memory Vite service. Profiles and booking history stay local. Keep the app in the foreground for reminder and invitation alerts.
