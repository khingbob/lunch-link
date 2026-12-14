# LunchLink

A campus lunch demo covering every Mensa and StuBistroMensa run by the Studierendenwerk München Oberbayern (24 venues). Lunches have a start time only and last until the Mensa closes: 14:30 Monday to Thursday, 14:00 on Friday. Mensas are closed at weekends, so lunches can only be planned on weekdays, and each student has at most one lunch per day.

To make the demo easy to try, the apps fill the next ten Mensa days with lunches hosted by 32 fictional students (`packages/lunch-core/src/crowd.ts`). The demo student also arrives with about seven weeks of past lunches, four friends, two lunch notes and two lunches already booked this week, and group chats for those lunches open with a short planning thread. This is set up once, on the first visit, so your own changes stick. Presentation mode (`?demo=1`) leaves all of this out. Sign-up starts by choosing your usual Mensa.

## Monday presentation

Open [the 90-second script](presentation/README.md) for two remote presenters and one in the room. After starting Vite, open [presentation mode](http://localhost:5200/?demo=1) or select **Start presentation · 11:55** on the landing page or in Profile. **Reset demo** restarts with a fresh fictional student. Presentation changes are temporary. Web reloads reset them too. Use **Profile → Exit presentation** to return to your saved profile.

The [offline walkthrough](presentation/backup.html) opens directly from the checkout. Keep its screens folder next to it. Only the call needs internet once dependencies are installed. Live device-to-device features require a shared reachable server.

## Web demo

```sh
npm ci
npm run dev -- --port 5200 --strictPort
```

Open Vite’s **Network** URL in Safari or Chrome on a phone connected to the same Wi-Fi.

Choose **Continue as a demo student** to enter instantly or **Register with my preferences** to choose languages and interests. Search 54 interests, browse nine topics or add your own. Select the location in the top bar to switch Mensa. **Lunches → My lunches** keeps your upcoming bookings from all venues. Past lunches live in **Profile → Lunch history**. **For you** shows one available match at a time, prioritizing shared interests, friends and previous lunch-mates. Tap **Pass** or swipe left. Undo a pass by swiping right. After three passes or the last match, **Search lunches** shows all tables for that break. **Skip to search** goes there immediately.

- Tap **Any time** and drag the two ends of the timeline in 15-minute steps. Choose **Show lunches** for this date or open **Schedule settings → Weekly hours** and select days. A single-date change overrides the usual break for that date.
- Try **Garching**, **English** and **Side projects** for the weekly sample. Join one date or the remaining series. **Manage** handles dates, calendar exports, leaving and cancellation.
- Choose a meeting landmark when hosting. Garching defaults to the main stairs. Everyone sees the landmark and directions, even without a table. After joining, tap **Show table sign** so the group can spot you.
- At Garching, **Add a table (optional)** adds a destination after the group meets. Open the lunch to see its table on the map. All indoor directions and tables are illustrative. No seats are reserved.
- After joining, use **Invite** to add a past lunch-mate and open the demo inbox. You can also use **Enter invite code** with `LL-GARCH7`.
- **Create lunch** supports one-time, daily, weekly and fortnightly schedules. Repeating lunches cover four weeks and skip weekends.

## Try the social features

- Open **Explore lunches → Matching preferences**. Choose a mood and move from **Familiar** to **Adventurous**. **Balanced** starts with shared interests. **Blind matching** hides names and photos in previews until you join. It changes what appears on screen and does not anonymize stored data.
- Try **Surprise me** for a different topic or **Lunch Roulette** to preview a compatible trio with two fictional students. Hosts can mark their group **First-timer friendly**.
- **I’m hungry** looks for a start within 15 minutes or shows the next suitable lunch. Watch for invitations for 15, 30 or 60 minutes with the app open. From a public booking starting within an hour, invite students free now at the same Mensa.
- **Autopilot** suggests one to three lunches per week around your breaks. Confirm, skip a suggestion, decline a day or pause for the week. Every booking requires confirmation.
- After joining, use **Reveal icebreaker** for a question based on a shared sample interest or the venue. Expand **Lunch DNA** for details. **Invite → Plus One** creates a single-use guest link. The guest takes a seat when they join.
- After meeting someone new, tap the header flame for your streak. In **Profile → Lunch history**, open **Lunch Wrapped** or expand **Friendship graph**. These use completed demo bookings. Attendance is assumed.
- Enable **Smart reminders** and set walking time per Mensa plus a buffer. Keep the app open for alerts. Export a calendar alert for a reminder when LunchLink is closed.
- Under **Lunch hours → Schedule settings**, import a university calendar (.ics). Review breaks, select dates and apply. Clear the timetable to restore manual hours. Only free windows are saved locally.
- Add a past lunch-mate in **Friends**, open a lunch with two free seats and use **Bring a friend**. Confirm that your friend agreed before booking.
- Join tomorrow’s lunch, then open **Invite** and create a QR invite. Scan with a second phone on the same Wi-Fi and join in its browser. Check **Chat** on both devices. The **Chat** page in the sidebar lists the group chat for each upcoming lunch. The chat is for agreeing where to meet: it opens when you join and closes 15 minutes after the start time. There is no table map. After lunch, **Friends → Lunch again?** shows a match only when both guests choose each other.
- Try **One more game?** under **Lunches**. Join the waitlist and simulate a cancellation. A real guest leaving a shared lunch also triggers an offer. Check **Lunches → My lunches** to accept or decline.

The Vite demo server keeps shared dates in memory until restart. A static copy of the web build cannot serve these features. Use fictional information on a trusted network. There are no verified accounts or real Mensa reservations.

Photography comes from [Unsplash](https://images.unsplash.com/photo-1528605248644-14dd04022da1), with demo portraits from [Pravatar](https://pravatar.cc/).

## Checks

```sh
npm test
npm run build
```

## Native demo

`apps/mobile` contains an Expo SDK 58 app for iOS and Android. The web and native apps share fixtures, matching, and booking rules through `packages/lunch-core`. Each keeps a local demo profile and can join a shared date. See [native setup](apps/mobile/README.md).

## Vercel demo

Deploy the repository root with the Vite preset. Run `npm ci` and `npm run build` for the web build. The Node function at `api/rooms.mjs` serves the same room actions as the local server. Append `?demo=1` for the resettable presentation.

Use fictional data only. The demo has no verified accounts. Room state belongs to one warm function instance and may disappear between requests or after a restart. For reliable multi-device demonstrations use the local Vite server on a shared network.
