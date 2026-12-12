# LunchLink mobile

The iOS and Android prototype uses Expo SDK 58 and the same seeded lunches and matching rules as the web prototype. Bookings, weekly breaks, friends and preferences are stored on this device.

## Run locally

Use Node.js 22.13 or later and run these commands from `apps/mobile`.

```sh
npm ci
npm start
```

Open the bundle in an Expo Go build compatible with SDK 58. To build a local native app instead, run `npm run ios` with Xcode and an iOS simulator or `npm run android` with Android Studio and an emulator or connected Android device. Expo generates the platform projects during those builds.

## Verify

```sh
npx expo install --check
npm run typecheck
npm run export:ios
npm run export:android
```

## Try the demo

1. Select **Mensa Garching**, English and **Side projects** to see a weekly lunch. Open **Choose dates** and join the series.
2. Check the first-floor meeting place, display the sign and expand the table map. Reopen the app to check **My lunches**.
3. Add Lina in **Profile**. Open a booking and choose **Invite friends** to try her response locally.
4. Use **+ Host lunch** to create a lunch at a different time. Choose a meeting place and leave the table blank. Table numbers and indoor directions are fictional.
5. Under **For you**, tap **Any time** and choose a lunch break. Drag the range or adjust each end in 15-minute steps. Turn on **Repeat weekly** for chosen days. Use **Search** to browse groups or open the demo invite `LL-GARCH7`.
6. In **Profile**, edit your Mensa and interests. Try Arcisstraße with Photography. Your Garching bookings stay in **My lunches**.

## Shared code

The Vite site and Expo app both load `packages/lunch-core` for fixture data, availability rules, booking constraints, and recommendation ranking. The web demo uses browser storage. The native app saves a demo JSON file with Expo FileSystem. There is no backend or cross-device sync.
