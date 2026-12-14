import { invitationLunch, type FriendInvite } from "./invitations";
import { seriesDates } from "./series";
import { crowdHistory, crowdLunches, HISTORY_FRIENDS, HISTORY_NOTES } from "./crowd";
import { restoreTimetable, restoreDayBreaks, type DayBreaks, restoreHours, type WeeklyHours } from "./schedule";
import {
  assignDemoTables, dateKey, ended, DEFAULT_MENSA, DEMO_USER, fitsHours, type LunchHours, hasOverlap, initialState,
  LUNCH_ENDS, LUNCH_TIMES, MENSAS, openDay, type Category, type Lobby, type Mensa, type TimeWindow,
  restoreState,
} from "./lunch";


const futureTables: { title: string; category: Category; description: string; tags: string[] }[] = [
  {
    title: "What’s playing in your headphones?",
    category: "Arts & music",
    description: "Bring one song you love. We’ll make a playlist for the U6 ride home.",
    tags: ["Playlists & indie", "Live music & concerts"],
  },
  {
    title: "The unofficial campus book club",
    category: "Books & film",
    description: "Tell us about the last book or movie that kept you up too late. Spoiler-free!",
    tags: ["Book club", "Cinema & indie film"],
  },
  {
    title: "Bouldering buddies",
    category: "Sports",
    description: "Looking for company at the climbing gym? Let’s plan an easy first outing over lunch.",
    tags: ["Bouldering & climbing", "Gym & fitness"],
  },
  {
    title: "A picnic on the Isar",
    category: "Outdoors",
    description: "Let’s swap favourite riverside walks and plan a sunny afternoon together.",
    tags: ["Picnics & parks", "Hiking & Alps"],
  },
];

export function restoreDemo(raw: string | null) {
  const state = restoreState(raw) as ReturnType<typeof restoreState> & { timetable?: ReturnType<typeof restoreTimetable>; dayBreaks?: DayBreaks; weeklyHours?: WeeklyHours; invitations?: FriendInvite[] };
  const today = dateKey();
  // Keep dated examples while they are relevant, including saved and attended lunches.
  // Generated lunches come back fresh each visit. Keep old ones only if the student was involved.
  state.lobbies = state.lobbies.filter((lobby) =>
    !/^(campus-day|crowd)-/.test(lobby.id) || lobby.date >= today ||
    state.saved.includes(lobby.id) || lobby.members.some(({ id }) => id === DEMO_USER.id),
  );
  const fixtures = initialState().lobbies;
  for (const fixture of fixtures) {
    const existing = state.lobbies.find((lobby) => lobby.id === fixture.id);
    if (existing) {
      existing.mood ??= fixture.mood;
      existing.newcomers ??= fixture.newcomers;
      if (!existing.tags && fixture.tags) existing.tags = fixture.tags;
    } else if (fixture.location !== DEFAULT_MENSA) {
      state.lobbies.push(fixture);
    }
  }
  // Two days of sample tables at the original four campuses. Everything else comes from crowd.ts.
  const slugByMensa: Partial<Record<Mensa, string>> = {
    "Mensa Garching": "",
    "Mensa Arcisstraße": "arcis",
    "Mensa Weihenstephan": "weihen",
    "Mensa Martinsried": "martins",
  };
  for (const date of [openDay(1), openDay(2)]) {
    const dayNumber = Date.parse(date) / 86_400_000;
    for (const venue of MENSAS) {
      const slug = slugByMensa[venue.name];
      if (slug === undefined) continue;
      const venueFixture = fixtures.find((item) => item.location === venue.name) ?? fixtures[0];
      for (const slot of [0, 1]) {
        const id = slug ? `campus-day-${slug}-${date}-${slot}` : `campus-day-${date}-${slot}`;
        if (state.lobbies.some((lobby) => lobby.id === id)) continue;
        const table = futureTables[(dayNumber * 2 + slot) % futureTables.length];
        const group = venue.name === DEFAULT_MENSA ? (slot === 0 ? fixtures[0] : fixtures[3]) : venueFixture;
        state.lobbies.push({
          ...group,
          ...table,
          id,
          date,
          location: venue.name,
          meetingSpot: venue.meetingSpots[slot % venue.meetingSpots.length].name,
          tableNumber: venue.hasTableMap ? group.tableNumber : undefined,
          time: slot === 0 ? "11:45" : "13:00",
          inviteCode: `LL-${slug ? slug.toUpperCase() + "-" : ""}${date.replaceAll("-", "")}-${slot + 1}`,
        });
      }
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
  return { ...state, invitations, timetable: restoreTimetable(state.timetable), dayBreaks: restoreDayBreaks(state.dayBreaks, state.availability), weeklyHours: restoreHours(state.weeklyHours), lobbies: assignDemoTables(state.lobbies) };
}

export function suggestedStart(lobbies: Lobby[], date: string, availability: LunchHours) {
  const window = Array.isArray(availability) || availability?.date === date ? availability : null;
  const free = LUNCH_TIMES.filter((time) =>
    !ended({ date, time }) && fitsHours({ date, time }, window) &&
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

// Returning demo accounts can keep their existing friends and notes. New students
// start without the historical fixture used in the original returning-user demo.
// Both apps also fill the next two weeks with lunches hosted by fictional students,
// so there is plenty to browse, join and chat in. Presentations leave them out.
export function restoreStudent(raw: string | null, crowd = true) {
  const state = restoreDemo(raw);
  // The generated history replaces the single sample past lunch.
  const history = state.lobbies.some(({ id }) => id.startsWith("history-"));
  if ((!state.friends.length && !state.lunchNotes?.["demo-past-1"]) || (crowd && history)) {
    state.lobbies = state.lobbies.filter(lunch => lunch.id !== "demo-past-1");
  }
  if (crowd) {
    const known = new Set(state.lobbies.map(({ id }) => id));
    state.lobbies = assignDemoTables([...state.lobbies, ...crowdLunches().filter(({ id }) => !known.has(id))]);
    // The first visit sets up a student who has used LunchLink for a while: past lunches,
    // a few friends, notes and two lunches already booked. Later visits keep their changes.
    if (!state.lobbies.some(({ id }) => id.startsWith("history-"))) {
      state.lobbies.push(...crowdHistory());
      if (!state.friends.length) state.friends = [...HISTORY_FRIENDS];
      state.lunchNotes = { ...HISTORY_NOTES, ...state.lunchNotes };
      for (const date of [openDay(1), openDay(3)]) {
        const lunch = state.lobbies.find(l => l.id.startsWith("crowd-") && l.date === date &&
          l.location === DEFAULT_MENSA && l.members.length < l.capacity &&
          !l.members.some(({ id }) => id === DEMO_USER.id));
        if (lunch && !hasOverlap(state.lobbies, lunch, [DEMO_USER.id])) lunch.members = [...lunch.members, DEMO_USER];
      }
    }
  }
  return state;
}

// A presentation is disposable. Every run starts with Alex's first free hour.
export function presentationStudent(): ReturnType<typeof restoreStudent> {
  const state = restoreStudent(null, false);
  const date = dateKey();
  const availability = { date, start: "12:00", end: "13:00" };
  return {
    ...state, user: DEMO_USER, availability, dayBreaks: { [date]: availability },
    preferences: {
      languages: ["English"], topics: ["Just chatting"],
      interests: ["Making new friends", "Photography"], mensa: DEFAULT_MENSA,
    },
  };
}
