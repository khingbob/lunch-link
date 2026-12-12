import { invitationLunch, type FriendInvite } from "./invitations";
import { seriesDates } from "./series";
import { restoreHours, type WeeklyHours } from "./schedule";
import {
  assignDemoTables, dateKey, DEMO_USER, fitsWindow, hasOverlap, initialState, LUNCH_ENDS, LUNCH_TIMES, restoreState,
  type Category, type Lobby, type TimeWindow,
} from "../packages/lunch-core/src/index";

export * from "../packages/lunch-core/src/index";

const futureTables: { title: string; category: Category; description: string }[] = [
  {
    title: "What’s playing in your headphones?",
    category: "Arts & music",
    description: "Bring one song you love. We’ll make a playlist for the U6 ride home.",
  },
  {
    title: "The unofficial campus book club",
    category: "Books & film",
    description: "Tell us about the last book or movie that kept you up too late. Spoiler-free!",
  },
  {
    title: "Bouldering buddies",
    category: "Sports",
    description: "Looking for company at the climbing gym? Let’s plan an easy first outing over lunch.",
  },
  {
    title: "A picnic on the Isar",
    category: "Outdoors",
    description: "Let’s swap favourite riverside walks and plan a sunny afternoon together.",
  },
];

export function restoreDemo(raw: string | null) {
  const state = restoreState(raw) as ReturnType<typeof restoreState> & { weeklyHours?: WeeklyHours; invitations?: FriendInvite[] };
  const today = dateKey();
  // Keep dated examples while they are relevant, including saved and attended lunches.
  state.lobbies = state.lobbies.filter((lobby) =>
    !lobby.id.startsWith("campus-day-") || lobby.date >= today ||
    state.saved.includes(lobby.id) || lobby.members.some(({ id }) => id === DEMO_USER.id),
  );
  const fixtures = initialState().lobbies;
  for (const date of [dateKey(1), dateKey(2)]) {
    const dayNumber = Date.parse(date) / 86_400_000;
    for (const slot of [0, 1]) {
      const id = `campus-day-${date}-${slot}`;
      if (state.lobbies.some((lobby) => lobby.id === id)) continue;
      const table = futureTables[(dayNumber * 2 + slot) % futureTables.length];
      const group = slot === 0 ? fixtures[0] : fixtures[3];
      state.lobbies.push({
        ...group,
        ...table,
        id,
        date,
        time: slot === 0 ? "11:45" : "13:00",
        inviteCode: `LL-${date.replaceAll("-", "")}-${slot + 1}`,
      });
    }
  }
  const previous = state.lobbies.find(({ id }) => id === "demo-past-1");
  if (previous && previous.members.length < previous.capacity && !previous.members.some(m => m.id === "lina")) {
    previous.members.push({ id: "lina", name: "Lina", avatar: 0 });
    previous.description = "A previous fictional lunch with Sophie, Daniel and Lina.";
  }
  const invitations = Array.isArray(state.invitations) ? state.invitations.filter(invite =>
    invite && ["pending", "accepted", "declined"].includes(invite.status) &&
    state.friends.includes(invite.friendId) && invitationLunch(state.lobbies, invite.lunchId)
  ) : [];
  const sample = state.lobbies.find(({ id }) => id === "lunch-2");
  if (sample && !sample.series && sample.date >= today) {
    sample.series = { id: sample.id, frequency: "weekly" };
    for (const date of seriesDates(sample.date, "weekly").slice(1)) {
      state.lobbies.push({
        ...sample, date, id: `weekly-${date}`, inviteCode: `LL-WEEK-${date}`,
        members: fixtures[1].members,
      });
    }
  }
  return { ...state, invitations, weeklyHours: restoreHours(state.weeklyHours), lobbies: assignDemoTables(state.lobbies) };
}

export function suggestedStart(lobbies: Lobby[], date: string, availability: TimeWindow | null) {
  const window = availability?.date === date ? availability : null;
  const free = LUNCH_TIMES.filter((time) =>
    (!window || fitsWindow({ date, time }, window)) &&
    !hasOverlap(lobbies, { date, time }, [DEMO_USER.id]),
  );
  return !window && free.includes("12:00") ? "12:00" : free[0];
}

export function nearestOpening(options: Lobby[], availability: TimeWindow): Lobby | undefined {
  // Start and end options use the same 45-minute slot index.
  const first = LUNCH_TIMES.indexOf(availability.start);
  const last = LUNCH_ENDS.indexOf(availability.end);
  let nearest: Lobby | undefined;
  let distance = Infinity;
  for (const lunch of options) {
    if (lunch.date !== availability.date) continue;
    const slot = LUNCH_TIMES.indexOf(lunch.time);
    const gap = Math.max(first - slot, slot - last, 0);
    if (gap < distance) {
      nearest = lunch;
      distance = gap;
    }
  }
  return nearest;
}
