# LunchLink

A campus lunch demo with fictional groups at Mensa Garching. Each lunch lasts 45 minutes.

## Web demo

```sh
npm ci
npm run dev
```

Open Vite’s **Network** URL in Safari or Chrome on a phone connected to the same Wi-Fi.

Select **Continue as a demo student** to choose conversation languages and interests, then preview your matches. Each step is optional. Change your selections later through **Edit preferences** in your profile.

In **Discover lunches**, select **Set a time** under **Lunch today**, choose **From** and **Finish by**, and select **Match today**. The **Recommended** sort prioritizes shared interests, then saved friends and past lunch-mates. Use **Friends** or **My lunches → Past** to add someone to your friend list.

The demo provides public and invite-only lunches, local bookings, and a sample invite code (`LL-GARCH7`). Preferences, friends, and bookings stay in the current browser. There are no real accounts, enrolment checks, or reserved seats.

Photography comes from [Unsplash](https://images.unsplash.com/photo-1528605248644-14dd04022da1), with demo portraits from [Pravatar](https://pravatar.cc/).

```sh
npm test
npm run build
```

## Native foundation

`apps/mobile` contains an Expo SDK 58 app for iOS and Android. The web and native apps share fixtures, matching, and booking rules through `packages/lunch-core`. Each runs a local demo session. See [native setup](apps/mobile/README.md).
