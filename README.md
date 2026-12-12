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

Swipe the photo banner or use its arrows to compare matches. Open a lunch from the banner or registration preview and take a seat. **Show table sign** displays a recognizable symbol and name to hold up at the Mensa entrance. **Next question** cycles through conversation starters for the lunch topic.

Try **11:00–11:45** to see a nearby opening in a fresh demo. You can accept the suggested time or host within your original window. Choose **Tomorrow** to explore more tables. Creating a lunch uses the day and topic you selected and suggests a free start time.

The demo provides public and invite-only lunches, local bookings, and a sample invite code (`LL-GARCH7`). Preferences, friends, and bookings stay in the current browser. There are no real accounts, enrolment checks, or reserved seats.

Photography comes from [Unsplash](https://images.unsplash.com/photo-1528605248644-14dd04022da1), with demo portraits from [Pravatar](https://pravatar.cc/).

```sh
npm test
npm run build
```

## Native foundation

`apps/mobile` contains an Expo SDK 58 app for iOS and Android. The web and native apps share fixtures, matching, and booking rules through `packages/lunch-core`. Each runs a local demo session. See [native setup](apps/mobile/README.md).
