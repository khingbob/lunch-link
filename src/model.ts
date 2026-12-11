export const CATEGORIES = [
  "Just chatting",
  "Tech & ideas",
  "Campus life",
  "Outdoors",
  "Food & culture",
  "Gaming",
] as const;
export type Category = (typeof CATEGORIES)[number];
export const LANGUAGES = [
  "English",
  "German",
  "Arabic",
  "French",
  "Hindi",
  "Italian",
  "Mandarin",
  "Portuguese",
  "Spanish",
  "Turkish",
  "Ukrainian",
] as const;
export type Language = (typeof LANGUAGES)[number];
export type Preferences = { languages: Language[]; topics: Category[] };
export type Member = { id: string; name: string; avatar: number };
export type Lobby = {
  id: string;
  title: string;
  description: string;
  category: Category;
  languages: Language[];
  capacity: number;
  date: string;
  time: string;
  location: "Mensa Garching";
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
  | "visibility"
>;
export type AppState = {
  lobbies: Lobby[];
  user: Member | null;
  preferences: Preferences | null;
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
  return {
    user: null,
    preferences: null,
    saved: [],
    feedback: [],
    lobbies: seeds.map(
      (
        [title, description, category, languages, time, count, capacity],
        index,
      ) => {
        const members = Array.from(
          { length: count },
          (_, position) => people[(index + position) % people.length],
        );
        const inviteCode = `LL-GARCH${index + 1}`;
        return {
          id: `lunch-${index + 1}`,
          title,
          description,
          category,
          languages,
          time,
          capacity,
          date: dateKey(),
          location: "Mensa Garching",
          visibility: inviteCode === DEMO_INVITE_CODE ? "private" : "public",
          inviteCode,
          host: members[0],
          members,
        };
      },
    ),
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
  if (input.title.trim().length < 5 || input.title.trim().length > 70)
    throw new Error("Give your lunch a title between 5 and 70 characters.");
  if (!CATEGORIES.includes(input.category))
    throw new Error("Choose a topic for your lunch.");
  const languages = selectedOptions(input.languages, LANGUAGES);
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
    languages,
    title: input.title.trim(),
    description: input.description.trim().slice(0, 500),
  };
}

function hasOverlap(
  lobbies: Lobby[],
  lunch: Pick<Lobby, "date" | "time"> & { id?: string },
  memberIds: string[],
): boolean {
  return lobbies.some(
    (lobby) =>
      lobby.id !== lunch.id &&
      lobby.date === lunch.date &&
      lunch.time < timeEnd(lobby.time) &&
      lobby.time < timeEnd(lunch.time) &&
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

export function recommendLunches(
  lobbies: Lobby[],
  preferences: Preferences,
  userId: string,
  today = dateKey(),
) {
  return lobbies
    .filter((lobby) =>
      lobby.visibility === "public" &&
      lobby.date >= today &&
      lobby.members.length < lobby.capacity &&
      !lobby.members.some((member) => member.id === userId) &&
      !hasOverlap(lobbies, lobby, [userId]),
    )
    .map((lobby) => ({
      lobby,
      sharedLanguages: lobby.languages.filter((language) => preferences.languages.includes(language)),
      topicMatch: preferences.topics.includes(lobby.category),
    }))
    .filter((match) => match.sharedLanguages.length > 0)
    .sort((first, second) =>
      Number(second.topicMatch) - Number(first.topicMatch) ||
      `${first.lobby.date}${first.lobby.time}`.localeCompare(`${second.lobby.date}${second.lobby.time}`),
    );
}

export function createLobby(input: NewLobby, host: Member): Lobby {
  return {
    ...validateLunch(input),
    id: randomHex(16),
    host,
    members: [host],
    location: "Mensa Garching",
    inviteCode: `LL-${randomHex(4).toUpperCase()}`,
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
    const state = JSON.parse(raw) as Omit<AppState, "lobbies" | "preferences"> & {
      preferences?: Partial<Preferences>;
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
        const date = fixture && lobby.date < fixture.date &&
          !lobby.members.some((member) => member.id === DEMO_USER.id)
          ? fixture.date
          : lobby.date;
        const conversation = selectedOptions(
          languages ?? (typeof language === "string" ? language.split(/\s*(?:&|,|\/)\s*/) : fixture?.languages),
          LANGUAGES,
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
    const sampleInvite = fixtures.find((lobby) => lobby.inviteCode === DEMO_INVITE_CODE)!;
    if (!lobbies.some((lobby) => lobby.id === sampleInvite.id)) lobbies.push(sampleInvite);
    const languages = selectedOptions(state.preferences?.languages, LANGUAGES);
    const topics = selectedOptions(state.preferences?.topics, CATEGORIES);
    return { ...state, lobbies, saved, preferences: languages.length ? { languages, topics } : null };
  } catch {
    return initialState();
  }
}
