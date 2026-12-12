export const CATEGORIES = [
  "Just chatting",
  "Tech & ideas",
  "Campus life",
  "Outdoors",
  "Food & culture",
  "Gaming",
  "Arts & music",
  "Sports",
  "Books & film",
] as const;
export type Category = (typeof CATEGORIES)[number];
export const LANGUAGES = [
  "English",
  "German",
  "Arabic",
  "Bengali",
  "Czech",
  "Dutch",
  "French",
  "Greek",
  "Hindi",
  "Italian",
  "Japanese",
  "Korean",
  "Mandarin",
  "Persian",
  "Polish",
  "Portuguese",
  "Russian",
  "Spanish",
  "Swahili",
  "Turkish",
  "Ukrainian",
  "Vietnamese",
] as const;
export type Language = string;
export type Preferences = { languages: Language[]; topics: Category[] };
export type TimeWindow = { start: string; end: string; date?: string };
export type Member = { id: string; name: string; avatar: number };
export type Lobby = {
  id: string;
  series?: { id: string; frequency: "daily" | "weekly" | "fortnightly" };
  title: string;
  description: string;
  category: Category;
  languages: Language[];
  capacity: number;
  date: string;
  time: string;
  location: "Mensa Garching";
  meetingSpot?: MeetingSpot;
  tableNumber?: number;
  visibility: "public" | "private";
  inviteCode: string;
  host: Member;
  members: Member[];
};
export type NewLobby = Pick<
  Lobby,
  | "title"
  | "description"
  | "category"
  | "languages"
  | "capacity"
  | "date"
  | "time"
  | "meetingSpot"
  | "tableNumber"
  | "visibility"
>;
export type AppState = {
  lobbies: Lobby[];
  user: Member | null;
  preferences: Preferences | null;
  availability: TimeWindow | null;
  friends: string[];
  saved: string[];
  feedback: { rating: number; message: string; date: string }[];
};

export const DEMO_USER: Member = { id: "you", name: "Alex Morgan", avatar: 12 };
export const DEMO_INVITE_CODE = "LL-GARCH7";
export const STORAGE_KEY = "lunchlink-v1";
export const LUNCH_MINUTES = 45;
export const LUNCH_TIMES = Array.from({ length: 10 }, (_, index) =>
  formatTime(11 * 60 + index * 15),
);
export const LUNCH_ENDS = LUNCH_TIMES.map(timeEnd);
// Demo sections follow the dining hall landmarks. Colours identify dividers.
export const TABLE_ZONES = [
  { name: "Windows", color: "#e9ab30", cue: "yellow", route: "Turn right from the stairs towards the windows." },
  { name: "Courtyard", color: "#d75288", cue: "pink", route: "Walk around the left side of the courtyard." },
  { name: "Counters", color: "#3d9b78", cue: "green", route: "Walk straight towards the food counters." },
  { name: "Far side", color: "#498bc9", cue: "blue", route: "Walk away from the counters to the far windows." },
].map((zone, index) => ({ ...zone, first: 1 + index * 24, last: (index + 1) * 24 }));
export const TABLE_NUMBERS = Array.from({ length: TABLE_ZONES.length * 24 }, (_, index) => index + 1);
const SAMPLE_TABLES = [10, 31, 51, 86, 5, 68, 8];

export function tablePlace(number: number) {
  const offset = (number - 1) % 24;
  const zone = TABLE_ZONES[Math.floor((number - 1) / 24)];
  const row = Math.floor(offset / 6) + 1;
  const seat = offset % 6 + 1;
  const directions = `${zone.route} Look for the ${zone.cue} dividers. Face the counters. Row ${row} from the front, table ${seat} from the left.`;
  return { zone, row, seat, directions };
}

export const MEETING_SPOTS = [
  { name: "Main stairs", directions: "Wait at the top of the main stairs, on the side facing the food counters." },
  { name: "Courtyard", directions: "From the stairs, turn left. Wait at the nearest corner of the courtyard." },
  { name: "Windows", directions: "From the stairs, turn right. Wait by the first window beside the yellow dividers." },
] as const;
export type MeetingSpot = typeof MEETING_SPOTS[number]["name"];

export function lunchMeeting(lunch: Pick<Lobby, "meetingSpot">) {
  return MEETING_SPOTS.find(spot => spot.name === lunch.meetingSpot) ?? MEETING_SPOTS[0];
}

export function meetingPoint(lunch: Pick<Lobby, "meetingSpot" | "tableNumber">) {
  const { name } = lunchMeeting(lunch);
  return lunch.tableNumber === undefined ? name : `${name} · Table ${lunch.tableNumber}`;
}

export function tableZone(number: number): string {
  return tablePlace(number).zone.name;
}

type Slot = Pick<Lobby, "date" | "time"> & { id?: string };

function overlaps(lobby: Lobby, slot: Slot) {
  return lobby.id !== slot.id && lobby.date === slot.date &&
    slot.time < timeEnd(lobby.time) && lobby.time < timeEnd(slot.time);
}

export function occupiedTables(lobbies: Lobby[], slot: Slot) {
  const taken = new Set<number>();
  for (const lunch of lobbies) {
    if (lunch.tableNumber !== undefined && overlaps(lunch, slot)) taken.add(lunch.tableNumber);
  }
  return taken;
}

export function assertTableFree(lobbies: Lobby[], lunch: Lobby) {
  if (lunch.tableNumber !== undefined && occupiedTables(lobbies, lunch).has(lunch.tableNumber)) {
    throw new Error(`Table ${lunch.tableNumber} is in use at this time. Change or remove it.`);
  }
}

// Resolve conflicts when demo fixtures roll forward. Leave unnumbered lunches alone.
export function assignDemoTables(lobbies: Lobby[]): Lobby[] {
  const assigned: Lobby[] = [];
  for (const lunch of lobbies) {
    if (lunch.tableNumber === undefined) {
      assigned.push(lunch);
      continue;
    }
    const taken = occupiedTables(assigned, lunch);
    const available = TABLE_NUMBERS.filter((number) => !taken.has(number));
    const tableNumber = available.includes(lunch.tableNumber) ? lunch.tableNumber : available[0];
    assigned.push({ ...lunch, tableNumber });
  }
  return assigned;
}

const PAST_SAMPLE_ID = "demo-past-1";

function formatTime(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

function minutesSinceMidnight(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function timeEnd(time: string): string {
  return formatTime(minutesSinceMidnight(time) + LUNCH_MINUTES);
}

export function validWindow(window: TimeWindow): boolean {
  return LUNCH_TIMES.includes(window.start) &&
    LUNCH_ENDS.includes(window.end) &&
    timeEnd(window.start) <= window.end;
}

export function fitsWindow(lobby: Pick<Lobby, "date" | "time">, window: TimeWindow): boolean {
  return lobby.date === (window.date ?? dateKey()) &&
    lobby.time >= window.start && timeEnd(lobby.time) <= window.end;
}

export function dateKey(offset = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function friendlyDate(date: string): string {
  if (date === dateKey()) return "Today";
  if (date === dateKey(1)) return "Tomorrow";
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function initialState(): AppState {
  const people: Member[] = [
    { id: "sophie", name: "Sophie", avatar: 47 },
    { id: "daniel", name: "Daniel", avatar: 11 },
    { id: "amina", name: "Amina", avatar: 44 },
    { id: "luca", name: "Luca", avatar: 13 },
    { id: "maya", name: "Maya", avatar: 49 },
    { id: "leo", name: "Leo", avatar: 14 },
  ];
  const seeds: [string, string, Category, Language[], string, number, number][] = [
    [
      "New here? Let's do lunch.",
      "New city, new semester, new faces. Come as you are, grab something good, and let's make campus feel a little more like home.",
      "Just chatting",
      ["English"],
      "12:00",
      4,
      6,
    ],
    [
      "Big ideas, small talk",
      "AI, side projects, and the ideas that keep you up at night. No pitch decks, just a relaxed lunch with curious people.",
      "Tech & ideas",
      ["English", "Hindi"],
      "12:15",
      3,
      5,
    ],
    [
      "What's good around campus?",
      "Swap favourite study spots, campus shortcuts, and places to spend a free afternoon. New to Garching? Pull up a chair.",
      "Campus life",
      ["German", "Turkish"],
      "12:30",
      3,
      6,
    ],
    [
      "Trails, tales & weekend plans",
      "Looking for your next hiking buddy? Let's swap favourite trails around Munich and dream up a weekend adventure.",
      "Outdoors",
      ["German", "English"],
      "12:30",
      2,
      5,
    ],
    [
      "A little taste of everywhere",
      "The foods we miss, the places we call home, and the best hidden gems in Munich. Bring your appetite and a story.",
      "Food & culture",
      ["Spanish", "Arabic"],
      "13:00",
      5,
      6,
    ],
    [
      "One more game?",
      "Board games, co-op adventures, and friendly debates about the best game of all time. Everyone is welcome at this table.",
      "Gaming",
      ["English", "French"],
      "13:15",
      6,
      6,
    ],
    [
      "Lunch after the campus tour",
      "Meet the other students from today's campus tour for a relaxed lunch.",
      "Campus life",
      ["English", "German"],
      "11:15",
      2,
      6,
    ],
  ];
  const lobbies = seeds.map(
    ([title, description, category, languages, time, count, capacity], index): Lobby => {
      const members = Array.from(
        { length: count },
        (_, position) => people[(index + position) % people.length],
      );
      const inviteCode = `LL-GARCH${index + 1}`;
      return {
        id: `lunch-${index + 1}`,
        meetingSpot: index === 1 ? "Courtyard" : index === 4 ? "Windows" : "Main stairs",
        tableNumber: SAMPLE_TABLES[index],
        title, description, category, languages, time, capacity,
        date: dateKey(),
        location: "Mensa Garching",
        visibility: inviteCode === DEMO_INVITE_CODE ? "private" : "public",
        inviteCode,
        host: members[0],
        members,
      };
    },
  );
  lobbies.push({
    ...lobbies[0],
    id: PAST_SAMPLE_ID,
    title: "Lunch after the lecture",
    description: "A previous fictional lunch with Sophie and Daniel.",
    inviteCode: "LL-PAST1",
    date: dateKey(-1),
    members: [people[0], people[1], DEMO_USER],
  });
  return {
    user: null,
    preferences: null,
    availability: null,
    friends: [],
    saved: [],
    feedback: [],
    lobbies,
  };
}

export function joinLobby(
  lobby: Lobby,
  member: Member,
  inviteCode?: string,
): Lobby {
  if (lobby.members.some((existing) => existing.id === member.id)) return lobby;
  if (lobby.members.length >= lobby.capacity)
    throw new Error(
      "This table is full. There is another seat out there for you!",
    );
  if (
    lobby.visibility === "private" &&
    inviteCode?.trim().toUpperCase() !== lobby.inviteCode
  )
    throw new Error("You need a valid invite code to join this lunch.");
  return { ...lobby, members: [...lobby.members, member] };
}

export function leaveLobby(lobby: Lobby, userId: string): Lobby {
  if (lobby.host.id === userId)
    throw new Error(
      "You are hosting this lunch. Cancel it instead to free the table.",
    );
  return {
    ...lobby,
    members: lobby.members.filter((member) => member.id !== userId),
  };
}

function validateLunch(input: NewLobby): NewLobby {
  if (input.tableNumber !== undefined && !TABLE_NUMBERS.includes(input.tableNumber)) throw new Error("Choose a numbered table on the map.");
  if (input.title.trim().length < 5 || input.title.trim().length > 70)
    throw new Error("Give your lunch a title between 5 and 70 characters.");
  if (!CATEGORIES.includes(input.category))
    throw new Error("Choose a topic for your lunch.");
  const languages = normalizeLanguages(input.languages);
  if (!languages.length) throw new Error("Choose at least one conversation language.");
  if (
    !Number.isInteger(input.capacity) ||
    input.capacity < 2 ||
    input.capacity > 8
  )
    throw new Error("A lunch group needs between 2 and 8 people.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
    input.date < dateKey() ||
    Number.isNaN(Date.parse(`${input.date}T12:00:00`))
  )
    throw new Error("Choose today or a future date.");
  if (!LUNCH_TIMES.includes(input.time))
    throw new Error(
      "Choose a start time from 11:00 to 13:15. Lunch ends by 14:00.",
    );
  return {
    ...input,
    meetingSpot: lunchMeeting(input).name,
    tableNumber: input.tableNumber,
    languages,
    title: input.title.trim(),
    description: input.description.trim().slice(0, 500),
  };
}

export function hasOverlap(
  lobbies: Lobby[],
  lunch: Slot,
  memberIds: string[],
): boolean {
  return lobbies.some(
    (lobby) =>
      overlaps(lobby, lunch) &&
      lobby.members.some((member) => memberIds.includes(member.id)),
  );
}

export function assertNoOverlap(
  lobbies: Lobby[],
  lunch: Pick<Lobby, "date" | "time"> & { id?: string },
  memberIds: string[],
): void {
  if (hasOverlap(lobbies, lunch, memberIds))
    throw new Error("This time overlaps another lunch booking.");
}

export function getPastLunchMates(lobbies: Lobby[], userId: string, today = dateKey()): Member[] {
  const mates = new Map<string, Member>();
  for (const lunch of lobbies) {
    if (lunch.date >= today || !lunch.members.some((member) => member.id === userId)) continue;
    for (const member of lunch.members) {
      if (member.id !== userId) mates.set(member.id, member);
    }
  }
  return [...mates.values()];
}

export function recommendLunches(
  lobbies: Lobby[],
  preferences: Preferences,
  userId: string,
  { today = dateKey(), availability = null, friends = [] }: {
    today?: string;
    availability?: TimeWindow | null;
    friends?: readonly string[];
  } = {},
) {
  const preferredLanguages = new Set(preferences.languages.map((language) => language.toLowerCase()));
  const pastMateIds = new Set(getPastLunchMates(lobbies, userId, today).map((member) => member.id));
  const friendIds = new Set(friends.filter((id) => pastMateIds.has(id)));
  const todayWindow = availability ? { ...availability, date: today } : null;
  return lobbies
    .filter((lobby) =>
      lobby.visibility === "public" &&
      lobby.date >= today &&
      (!todayWindow || fitsWindow(lobby, todayWindow)) &&
      lobby.members.length < lobby.capacity &&
      !lobby.members.some((member) => member.id === userId) &&
      !hasOverlap(lobbies, lobby, [userId]),
    )
    .map((lobby) => ({
      lobby,
      sharedLanguages: lobby.languages.filter((language) => preferredLanguages.has(language.toLowerCase())),
      topicMatch: preferences.topics.includes(lobby.category),
      pastLunchMates: lobby.members.filter((member) => pastMateIds.has(member.id)),
      friendsAtTable: lobby.members.filter((member) => friendIds.has(member.id)),
    }))
    .filter((match) => !preferredLanguages.size || match.sharedLanguages.length > 0)
    .sort((first, second) =>
      Number(second.topicMatch) - Number(first.topicMatch) ||
      second.friendsAtTable.length - first.friendsAtTable.length ||
      second.pastLunchMates.length - first.pastLunchMates.length ||
      `${first.lobby.date}${first.lobby.time}`.localeCompare(`${second.lobby.date}${second.lobby.time}`),
    );
}

export function normalizeLanguages(input: unknown): Language[] {
  if (!Array.isArray(input)) return [];
  const unique = new Map<string, Language>();
  for (const value of input) {
    if (typeof value !== "string") continue;
    const language = value.trim().replace(/\s+/gu, " ");
    if (!/^[\p{L}\p{M}][\p{L}\p{M} .’'()-]{0,39}$/u.test(language)) continue;
    const key = language.toLowerCase();
    if (!unique.has(key)) unique.set(key, LANGUAGES.find((item) => item.toLowerCase() === key) ?? language);
  }
  return [...unique.values()];
}

export function createLobby(input: NewLobby, host: Member, generateHex = randomHex): Lobby {
  return {
    ...validateLunch(input),
    id: generateHex(16),
    host,
    members: [host],
    location: "Mensa Garching",
    inviteCode: `LL-${generateHex(4).toUpperCase()}`,
  };
}

function randomHex(length: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function updateLobby(lobby: Lobby, input: NewLobby, host: Member): Lobby {
  if (lobby.host.id !== host.id) throw new Error("Only the host can edit this lunch.");
  const updated = validateLunch(input);
  if (updated.capacity < lobby.members.length)
    throw new Error("Keep enough seats for everyone who has already joined.");
  return { ...lobby, ...updated };
}

function selectedOptions<Option extends string>(input: unknown, options: readonly Option[]): Option[] {
  return Array.isArray(input)
    ? [...new Set(input)].filter((value): value is Option => options.includes(value))
    : [];
}

export function restoreState(raw: string | null): AppState {
  if (!raw) return initialState();
  try {
    const state = JSON.parse(raw) as Omit<AppState, "lobbies" | "preferences" | "availability" | "friends"> & {
      preferences?: Partial<Preferences>;
      availability?: TimeWindow;
      friends?: string[];
      lobbies: (Omit<Lobby, "category" | "languages"> & {
        category: Category | "Languages";
        languages?: Language[];
        language?: string;
      })[];
    };
    if (
      !Array.isArray(state.lobbies) ||
      !Array.isArray(state.saved) ||
      !Array.isArray(state.feedback)
    )
      return initialState();
    if (
      state.user !== null &&
      (!state.user ||
        typeof state.user.id !== "string" ||
        typeof state.user.name !== "string")
    )
      return initialState();
    if (
      !state.lobbies.every(
        (lobby) =>
          typeof lobby.id === "string" &&
          typeof lobby.title === "string" &&
          typeof lobby.description === "string" &&
          typeof lobby.date === "string" &&
          typeof lobby.time === "string" &&
          typeof lobby.inviteCode === "string" &&
          (lobby.category === "Languages" || CATEGORIES.includes(lobby.category)) &&
          ["public", "private"].includes(lobby.visibility) &&
          Number.isInteger(lobby.capacity) &&
          lobby.capacity >= 2 &&
          lobby.capacity <= 8 &&
          lobby.host &&
          typeof lobby.host.id === "string" &&
          Array.isArray(lobby.members) &&
          lobby.members.length <= lobby.capacity &&
          lobby.members.every(
            (member) =>
              member &&
              typeof member.id === "string" &&
              typeof member.name === "string",
          ),
      )
    )
      return initialState();
    const fixtures = initialState().lobbies;
    const campusLunch = fixtures[2];
    const lobbies = state.lobbies
      .filter((lobby) => LUNCH_TIMES.includes(lobby.time))
      .map(({ language, languages, category, ...lobby }): Lobby => {
        const fixture = fixtures.find((item) => item.id === lobby.id);
        lobby.meetingSpot = lunchMeeting(lobby).name;
        if (lobby.tableNumber === undefined || !TABLE_NUMBERS.includes(lobby.tableNumber)) {
          lobby.tableNumber = fixture?.tableNumber;
        }
        const date = fixture && fixture.id !== PAST_SAMPLE_ID && !lobby.series && lobby.date < fixture.date &&
          !lobby.members.some((member) => member.id === DEMO_USER.id)
          ? fixture.date
          : lobby.date;
        const conversation = normalizeLanguages(
          languages ?? (typeof language === "string" ? language.split(/\s*(?:&|,|\/)\s*/) : fixture?.languages),
        );
        if (category !== "Languages") return { ...lobby, date, category, languages: conversation };
        if (lobby.id === campusLunch.id) {
          return {
            ...lobby,
            date,
            title: campusLunch.title,
            description: campusLunch.description,
            category: campusLunch.category,
            languages: campusLunch.languages,
          };
        }
        return { ...lobby, date, category: "Just chatting", languages: conversation };
      });
    const saved = state.saved.filter((id) => lobbies.some((lobby) => lobby.id === id));
    for (const fixture of fixtures.filter((item) => item.inviteCode === DEMO_INVITE_CODE || item.id === PAST_SAMPLE_ID)) {
      if (!lobbies.some((lobby) => lobby.id === fixture.id)) lobbies.push(fixture);
    }
    const languages = normalizeLanguages(state.preferences?.languages);
    const topics = selectedOptions(state.preferences?.topics, CATEGORIES);
    const availability = state.availability?.date === dateKey() && validWindow(state.availability)
      ? state.availability : null;
    const friends = selectedOptions(state.friends, getPastLunchMates(lobbies, DEMO_USER.id).map((member) => member.id));
    const preferences = state.preferences ? { languages, topics } : null;
    return { ...state, lobbies: assignDemoTables(lobbies), saved, preferences, availability, friends };
  } catch {
    return initialState();
  }
}
