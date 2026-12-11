# LunchLink mobile

The iOS and Android prototype uses Expo SDK 58 and the same seeded lunches and matching rules as the web prototype. You can browse matches, set your availability and conversation preferences, and join or leave a lunch as the demo student. Changes last for the current app session.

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

On each device, open **Preferences**, select a lunch window, and return to **Find lunch** to check which groups fit. Join an available lunch and then leave it from **My lunches**.

## Shared code

The Vite site and Expo app both load `packages/lunch-core` for fixture data, availability rules, booking constraints, and recommendation ranking. The web demo uses browser storage. The native shell holds its own session in memory. An API and shared accounts are later integration work.
