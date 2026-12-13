# LunchLink

A campus lunch demo with fictional groups at four campus dining halls. Each lunch lasts 45 minutes.

## Web demo

```sh
npm ci
npm run dev -- --port 5200 --strictPort
```

Open Vite’s **Network** URL in Safari or Chrome on a phone connected to the same Wi-Fi.

Choose **Continue as a demo student** to enter instantly or **Register with my preferences** to choose languages and interests. Search 54 interests, browse nine topics or add your own. Select the location in the top bar to switch Mensa. **My lunches** keeps bookings from all venues. **For you** shows one available match at a time, prioritizing shared interests, friends and previous lunch-mates. Tap **Pass** or swipe left. Undo a pass by swiping right. After three passes or the last match, **Search lunches** shows all tables for that break. **Skip to search** goes there immediately.

- Tap **Any time** and drag the two ends of the timeline in 15-minute steps. Choose **Show lunches** for this date or open **Schedule settings → Weekly hours** and select days. A single-date change overrides the usual break for that date.
- Try **Garching**, **English** and **Side projects** for the weekly sample. Join one date or the remaining series. **Manage** handles dates, calendar exports, leaving and cancellation.
- Choose a meeting landmark when hosting. Garching defaults to the main stairs. Everyone sees the landmark and directions, even without a table. After joining, tap **Show table sign** so the group can spot you.
- At Garching, **Add a table (optional)** adds a destination after the group meets. **Table map** shows one area at a time. Switch areas or jump to any of 96 table numbers. All indoor directions and tables are illustrative. No seats are reserved.
- After joining, use **Invite** to add a past lunch-mate and open the demo inbox. Try Lina at noon. You can also use **Enter invite code** with `LL-GARCH7`.
- **Create lunch** supports one-time, daily, weekly and fortnightly schedules. Repeating lunches cover four weeks, including weekends for demonstrations.

## Try the social features

- Open **Explore lunches → Matching preferences**. Choose a mood and move from **Familiar** to **Adventurous**. **Balanced** starts with shared interests. **Blind matching** hides names and photos in previews until you join. It changes what appears on screen and does not anonymize stored data.
- Try **Surprise me** for a different topic or **Lunch Roulette** to preview a compatible trio with two fictional students. Hosts can mark their group **First-timer friendly**.
- **I’m hungry** looks for a start within 15 minutes or shows the next suitable lunch. Watch for invitations for 15, 30 or 60 minutes with the app open. From a public booking starting within an hour, invite students free now at the same Mensa.
- **Autopilot** suggests one to three lunches per week around your breaks. Confirm, skip a suggestion, decline a day or pause for the week. Every booking requires confirmation.
- After joining, try **Lunch DNA**. Some demo groups have a **Secret commonality** to guess. **Invite → Plus One** creates a single-use guest link. The guest takes a seat when they join.
- Tap the header flame for your streak. In **Profile → Lunch history**, open **Lunch Wrapped** or expand **Friendship graph**. These use completed demo bookings. Attendance is assumed.
- Enable **Smart reminders** and set walking time per Mensa plus a buffer. Keep the app open for alerts. Export a calendar alert for a reminder when LunchLink is closed.
- Under **Lunch hours → Schedule settings**, import a university calendar (.ics). Review breaks, select dates and apply. Clear the timetable to restore manual hours. Only free windows are saved locally.
- Add Lina in **Friends**, open a lunch with two free seats and use **Bring a friend**. Confirm that your friend agreed before booking.
- Join tomorrow’s lunch, then open **Invite** and create a QR invite. Scan with a second phone on the same Wi-Fi and join in its browser. Check **Arrivals** and **Chat** on both devices. Messages expire at lunch end. After lunch, **Friends → Lunch again?** shows a match only when both guests choose each other.
- Try **One more game?** under **Search lunches**. Join the waitlist and simulate a cancellation. A real guest leaving a shared lunch also triggers an offer. Check **My lunches** to accept or decline.

The Vite demo server keeps shared dates in memory until restart. A static copy of the web build cannot serve these features. Use fictional information on a trusted network. There are no verified accounts or real Mensa reservations.

## Lunch concierge

Open **Concierge** beside **Explore** on For you. Try “A quiet lunch at 12:30” or “Morgen um 13 Uhr”. Type and submit, or tap **Speak** to search automatically when you finish. Use **Edit request** to correct the transcript. Dictation uses the device or browser speech service, which may process audio remotely. If unavailable, use keyboard dictation or type. Try localhost or HTTPS for the browser microphone.

English and German matching works without a key. To enable optional AI interpretation, set `OPENAI_API_KEY` in the Vite server process environment before starting the server. Optionally set `OPENAI_MODEL` to a Responses model supporting structured outputs. The default is `gpt-4.1-mini`. Keep keys out of client variables and Git. Only use this unauthenticated demo endpoint on a trusted network.

Only submitted text goes to the concierge endpoint. With a key, the server sends the text to OpenAI and returns validated filters. The client checks local availability and seats. Provider timeouts or invalid results fall back to local matching. **View lunch** opens a preview. Joining is a separate action.

## Checks

With the server running on port 5200, run the browser check from the repository root in a fresh Playwright CLI session. It simulates speech and a keyless server.

```sh
playwright-cli -s=lunchlink-check open
playwright-cli -s=lunchlink-check run-code --filename=checks/concierge.js
playwright-cli -s=lunchlink-check close
```

Photography comes from [Unsplash](https://images.unsplash.com/photo-1528605248644-14dd04022da1), with demo portraits from [Pravatar](https://pravatar.cc/).

```sh
npm test
npm run build
```

## Native demo

`apps/mobile` contains an Expo SDK 58 app for iOS and Android. The web and native apps share fixtures, matching, and booking rules through `packages/lunch-core`. Each keeps a local demo profile and can join a shared date. See [native setup](apps/mobile/README.md).
