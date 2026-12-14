import { campusDay, campusNow, campusTime } from "./clock";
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

export const INTEREST_CATALOG = [
  { name: "AI & machine learning", category: "Tech & ideas" },
  { name: "Side projects", category: "Tech & ideas" },
  { name: "Startups & entrepreneurship", category: "Tech & ideas" },
  { name: "Robotics & hardware", category: "Tech & ideas" },
  { name: "Science & research", category: "Tech & ideas" },
  { name: "Study spots & tips", category: "Campus life" },
  { name: "New at TUM", category: "Campus life" },
  { name: "Student clubs", category: "Campus life" },
  { name: "Internships & careers", category: "Campus life" },
  { name: "Hiking & Alps", category: "Outdoors" },
  { name: "Cycling", category: "Outdoors" },
  { name: "Picnics & parks", category: "Outdoors" },
  { name: "Day trips", category: "Outdoors" },
  { name: "Bouldering & climbing", category: "Sports" },
  { name: "Running", category: "Sports" },
  { name: "Football & team sports", category: "Sports" },
  { name: "Gym & fitness", category: "Sports" },
  { name: "Swimming", category: "Sports" },
  { name: "Cooking & baking", category: "Food & culture" },
  { name: "Coffee & cafés", category: "Food & culture" },
  { name: "Travel & culture", category: "Food & culture" },
  { name: "Munich hidden gems", category: "Food & culture" },
  { name: "Board games", category: "Gaming" },
  { name: "Co-op & PC games", category: "Gaming" },
  { name: "Chess & strategy", category: "Gaming" },
  { name: "Tabletop RPGs", category: "Gaming" },
  { name: "Live music & concerts", category: "Arts & music" },
  { name: "Playlists & indie", category: "Arts & music" },
  { name: "Photography", category: "Arts & music" },
  { name: "Design & sketching", category: "Arts & music" },
  { name: "Book club", category: "Books & film" },
  { name: "Cinema & indie film", category: "Books & film" },
  { name: "Sci-fi & fantasy", category: "Books & film" },
  { name: "Podcasts & documentaries", category: "Books & film" },
  { name: "Casual coffee chat", category: "Just chatting" },
  { name: "Making new friends", category: "Just chatting" },
  { name: "Software development", category: "Tech & ideas" },
  { name: "Formula Student", category: "Campus life" },
  { name: "Exchange semesters", category: "Campus life" },
  { name: "Skiing & snowboarding", category: "Outdoors" },
  { name: "Camping", category: "Outdoors" },
  { name: "Tennis & padel", category: "Sports" },
  { name: "Vegetarian cooking", category: "Food & culture" },
  { name: "Street food", category: "Food & culture" },
  { name: "Console games", category: "Gaming" },
  { name: "Esports", category: "Gaming" },
  { name: "Playing instruments", category: "Arts & music" },
  { name: "Dance", category: "Arts & music" },
  { name: "Anime & manga", category: "Books & film" },
  { name: "TV shows", category: "Books & film" },
  { name: "Pets", category: "Just chatting" },
  { name: "Life in Munich", category: "Just chatting" },
  { name: "Weekend plans", category: "Just chatting" },
  { name: "Moving abroad", category: "Just chatting" },
] as const satisfies readonly { name: string; category: Category }[];
export const INTERESTS = INTEREST_CATALOG.map((item) => item.name);

const featuredInterests = [
  "Side projects", "Hiking & Alps", "Board games", "Coffee & cafés", "Running",
  "Student clubs", "Photography", "Book club", "Making new friends",
] as const satisfies readonly (typeof INTERESTS)[number][];

export function interestChoices(selected: string[], query: string, category?: Category) {
  const term = query.trim().toLowerCase();
  if (term) {
    const matches = INTEREST_CATALOG.filter(item =>
      item.name.toLowerCase().includes(term) || item.category.toLowerCase().includes(term));
    return [...new Set([...selected, ...CATEGORIES].filter(value => value.toLowerCase().includes(term))
      .concat(matches.map(item => item.name)))];
  }
  if (category) return [category, ...INTEREST_CATALOG.filter(item => item.category === category).map(item => item.name)];
  return [...new Set([...selected, ...featuredInterests])];
}

const BISTRO_SPOTS = [
  { name: "Entrance", directions: "Wait just inside the entrance, beside the menu board." },
  { name: "Counter", directions: "Wait at the end of the food counter, away from the queue." },
  { name: "Window seats", directions: "Wait at the seats nearest the windows." },
] as const;

// Every Mensa and StuBistroMensa the Studierendenwerk München Oberbayern runs in and
// around Munich. Meeting spots are illustrative. Schillerstraße is temporarily closed.
export const MENSAS = [
  {
    name: "Mensa Garching",
    campus: "TUM Garching",
    shortName: "Garching",
    address: "Boltzmannstraße 19",
    floor: "1. OG",
    kind: "Mensa",
    hasTableMap: true,
    meetingSpots: [
      { name: "Main stairs", directions: "Wait at the top of the main stairs, on the side facing the food counters." },
      { name: "Courtyard", directions: "From the stairs, turn left. Wait at the nearest corner of the courtyard." },
      { name: "Windows", directions: "From the stairs, turn right. Wait by the first window beside the yellow dividers." },
    ],
  },
  {
    name: "Mensa Arcisstraße",
    campus: "TUM Stammgelände",
    shortName: "Arcisstraße",
    address: "Arcisstraße 17",
    floor: "Foyer",
    kind: "Mensa",
    hasTableMap: false,
    meetingSpots: [
      { name: "Main entrance", directions: "Wait just inside the main entrance doors by the daily menu board." },
      { name: "Foyer stairs", directions: "Wait at the foot of the main stairs leading up to the dining hall." },
      { name: "Courtyard benches", directions: "Wait outside by the courtyard benches next to the entrance." },
    ],
  },
  {
    name: "Mensa Weihenstephan",
    campus: "TUM Weihenstephan",
    shortName: "Weihenstephan",
    address: "Maximus-von-Imhof-Forum 5",
    floor: "Ground floor",
    kind: "Mensa",
    hasTableMap: false,
    meetingSpots: [
      { name: "Main entrance", directions: "Wait just inside the glass entrance across from the tray return." },
      { name: "Terrace steps", directions: "Wait by the steps leading out to the south terrace." },
      { name: "Coffee bar", directions: "Wait beside the coffee counter near the west windows." },
    ],
  },
  {
    name: "Mensa Martinsried",
    campus: "Campus Martinsried",
    shortName: "Martinsried",
    address: "Großhaderner Straße 6",
    floor: "Ground floor",
    kind: "Mensa",
    hasTableMap: false,
    meetingSpots: [
      { name: "Main entrance", directions: "Wait in the foyer by the daily menu display." },
      { name: "South windows", directions: "Wait by the sunlit windows at the far end of the hall." },
      { name: "Patio door", directions: "Wait just inside the glass door leading out to the patio." },
    ],
  },
  {
    name: "Mensa Leopoldstraße",
    campus: "Schwabing",
    shortName: "Leopoldstraße",
    address: "Leopoldstraße 13a, 80802 München",
    floor: "Dining hall",
    kind: "Mensa",
    hasTableMap: false,
    meetingSpots: [
      { name: "Main entrance", directions: "Wait just inside the main entrance by the daily menu board." },
      { name: "Tray return", directions: "Wait beside the tray return, away from the queue." },
      { name: "Window tables", directions: "Wait at the first row of tables by the windows." },
    ],
  },
  {
    name: "Mensa Lothstraße",
    campus: "Maxvorstadt",
    shortName: "Lothstraße",
    address: "Lothstraße 13d, 80335 München",
    floor: "Dining hall",
    kind: "Mensa",
    hasTableMap: false,
    meetingSpots: [
      { name: "Main entrance", directions: "Wait just inside the main entrance by the daily menu board." },
      { name: "Tray return", directions: "Wait beside the tray return, away from the queue." },
      { name: "Window tables", directions: "Wait at the first row of tables by the windows." },
    ],
  },
  {
    name: "Mensa Pasing",
    campus: "Pasing",
    shortName: "Pasing",
    address: "Am Stadtpark 20, 81243 München",
    floor: "Dining hall",
    kind: "Mensa",
    hasTableMap: false,
    meetingSpots: [
      { name: "Main entrance", directions: "Wait just inside the main entrance by the daily menu board." },
      { name: "Tray return", directions: "Wait beside the tray return, away from the queue." },
      { name: "Window tables", directions: "Wait at the first row of tables by the windows." },
    ],
  },
  {
    name: "Mensa Ottobrunn-Taufkirchen",
    campus: "Ottobrunn-Taufkirchen",
    shortName: "Ottobrunn",
    address: "Willy-Messerschmitt-Straße 5, 82024 Taufkirchen",
    floor: "Dining hall",
    kind: "Mensa",
    hasTableMap: false,
    meetingSpots: [
      { name: "Main entrance", directions: "Wait just inside the main entrance by the daily menu board." },
      { name: "Tray return", directions: "Wait beside the tray return, away from the queue." },
      { name: "Window tables", directions: "Wait at the first row of tables by the windows." },
    ],
  },
  {
    name: "StuBistroMensa Garching",
    campus: "TUM Garching",
    shortName: "Garching Bistro",
    address: "Boltzmannstraße 15, 85748 Garching",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Garching Mensa building",
    campus: "TUM Garching",
    shortName: "Garching Mensa Bistro",
    address: "Boltzmannstraße 19, 85748 Garching",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Martinsried",
    campus: "Campus Martinsried",
    shortName: "Martinsried Bistro",
    address: "Großhaderner Straße 9a, 82152 Planegg-Martinsried",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Butenandtstraße",
    campus: "Großhadern",
    shortName: "Butenandtstraße",
    address: "Butenandtstraße 13, Gebäude F, 81375 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Weihenstephan-Maximus",
    campus: "Freising",
    shortName: "Weihenstephan Maximus",
    address: "Maximus-von-Imhof-Forum 5, 85354 Freising",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Weihenstephan-Akademie",
    campus: "Freising",
    shortName: "Weihenstephan Akademie",
    address: "Alte Akademie 1, 85354 Freising",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Oberschleißheim",
    campus: "Oberschleißheim",
    shortName: "Oberschleißheim",
    address: "Sonnenstraße 16a, 85764 Oberschleißheim",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Oettingenstraße",
    campus: "Lehel",
    shortName: "Oettingenstraße",
    address: "Oettingenstraße 67, 80538 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Adalbertstraße",
    campus: "Maxvorstadt",
    shortName: "Adalbertstraße",
    address: "Adalbertstraße 5, 80799 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Akademiestraße",
    campus: "Maxvorstadt",
    shortName: "Akademiestraße",
    address: "Akademiestraße 2–4, 80799 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Schellingstraße",
    campus: "Maxvorstadt",
    shortName: "Schellingstraße",
    address: "Schellingstraße 3, 80799 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Goethestraße",
    campus: "Ludwigsvorstadt",
    shortName: "Goethestraße",
    address: "Goethestraße 70, 80336 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Arcisstraße",
    campus: "TUM Stammgelände",
    shortName: "Arcisstraße Bistro",
    address: "Arcisstraße 12, 80333 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Bernd-Eichinger-Platz",
    campus: "Maxvorstadt",
    shortName: "Bernd-Eichinger-Platz",
    address: "Bernd-Eichinger-Platz 1, 80333 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Olympiacampus",
    campus: "Olympiapark",
    shortName: "Olympiacampus",
    address: "Am Olympiacampus 11, 80809 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
  {
    name: "StuBistroMensa Karlstraße",
    campus: "Maxvorstadt",
    shortName: "Karlstraße",
    address: "Karlstraße 6, 80333 München",
    floor: "Bistro",
    kind: "StuBistroMensa",
    hasTableMap: false,
    meetingSpots: BISTRO_SPOTS,
  },
] as const;
export type MensaInfo = (typeof MENSAS)[number];
export const MENSA_KINDS = ["Mensa", "StuBistroMensa"] as const;
export type Mensa = MensaInfo["name"];
export const DEFAULT_MENSA: Mensa = "Mensa Garching";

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
export const VARIETY = ["Familiar", "Balanced", "Adventurous"] as const;
export type Variety = typeof VARIETY[number];
export const varietyHint = {
  Familiar: "Friends and past lunch-mates first.",
  Balanced: "Shared interests first, then familiar faces.",
  Adventurous: "New faces and different topics first.",
};

export const MOODS = ["Relaxed chat", "Meet new people", "Networking", "Quiet lunch"] as const;
export type Mood = typeof MOODS[number];
export type Preferences = {
  mood?: Mood;
  languages: Language[];
  topics: Category[];
  interests?: string[];
  mensa?: Mensa;
};
export type TimeWindow = { start: string; end: string; date?: string };
export type Member = { id: string; name: string; avatar: number };
export type Lobby = {
  waitlist?: { position: number; offered: boolean };
  reserved?: boolean;
  id: string;
  series?: { id: string; frequency: "daily" | "weekly" | "fortnightly" };
  title: string;
  description: string;
  category: Category;
  mood?: Mood;
  newcomers?: boolean;
  tags?: string[];
  languages: Language[];
  capacity: number;
  date: string;
  time: string;
  location: Mensa;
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
  | "mood"
  | "newcomers"
  | "tags"
  | "languages"
  | "capacity"
  | "date"
  | "time"
  | "meetingSpot"
  | "tableNumber"
  | "visibility"
> & { location?: Mensa };
// Keep personal notes outside Lobby, which can be shared with a room.
export type AppState = {
  lunchNotes?: Record<string, string>;
  blind?: boolean;
  variety?: Variety;
  deviceId?: string;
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

export const MEETING_SPOTS = MENSAS[0].meetingSpots;
export type MeetingSpot = MensaInfo["meetingSpots"][number]["name"];

export function mensaInfo(name?: string): MensaInfo {
  return MENSAS.find((item) => item.name === name) ?? MENSAS[0];
}

export function userMensa(preferences?: Partial<Pick<Preferences, "mensa" | "languages" | "topics" | "interests">> | null): Mensa {
  return mensaInfo(preferences?.mensa).name;
}

export function meetingSpotsFor(mensa: Mensa = DEFAULT_MENSA) {
  return mensaInfo(mensa).meetingSpots;
}

export function lunchMeeting(lunch: Pick<Lobby, "meetingSpot"> & Partial<Pick<Lobby, "location">>) {
  const spots = meetingSpotsFor(mensaInfo(lunch.location).name);
  return spots.find(spot => spot.name === lunch.meetingSpot) ?? spots[0];
}

export function meetingPoint(lunch: Pick<Lobby, "meetingSpot" | "tableNumber"> & Partial<Pick<Lobby, "location">>) {
  const { name } = lunchMeeting(lunch);
  return lunch.tableNumber === undefined ? name : `${name} · Table ${lunch.tableNumber}`;
}

export function tableZone(number: number): string {
  return tablePlace(number).zone.name;
}

type Slot = Pick<Lobby, "date" | "time"> & Partial<Pick<Lobby, "id" | "location">>;

// Lunches have no fixed end, so a student keeps one lunch per day.
function overlaps(lobby: Lobby, slot: Slot) {
  return lobby.id !== slot.id && lobby.date === slot.date;
}

export function occupiedTables(lobbies: Lobby[], slot: Slot) {
  const venue = mensaInfo(slot.location).name;
  const taken = new Set<number>();
  for (const lunch of lobbies) {
    if (mensaInfo(lunch.location).name === venue && lunch.tableNumber !== undefined && overlaps(lunch, slot)) {
      taken.add(lunch.tableNumber);
    }
  }
  return taken;
}

export function assertTableFree(lobbies: Lobby[], lunch: Lobby) {
  if (lunch.tableNumber !== undefined && occupiedTables(lobbies, lunch).has(lunch.tableNumber)) {
    throw new Error(`Table ${lunch.tableNumber} is already booked that day. Change or remove it.`);
  }
}

// Resolve conflicts when demo fixtures roll forward. Leave unnumbered lunches alone.
export function assignDemoTables(lobbies: Lobby[]): Lobby[] {
  const assigned: Lobby[] = [];
  for (const lunch of lobbies) {
    if (!mensaInfo(lunch.location).hasTableMap || lunch.tableNumber === undefined) {
      assigned.push(lunch.tableNumber !== undefined && !mensaInfo(lunch.location).hasTableMap
        ? { ...lunch, tableNumber: undefined }
        : lunch);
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

// A lunch fits a break when it starts during it. Lunches have no fixed end.
export function fitsWindow(lobby: Pick<Lobby, "date" | "time">, window: TimeWindow): boolean {
  return lobby.date === (window.date ?? dateKey()) &&
    lobby.time >= window.start && lobby.time < window.end;
}

// null means unrestricted. An empty timetable day has no 45-minute opening.
export type LunchHours = TimeWindow | TimeWindow[] | null;

export function fitsHours(lunch: Pick<Lobby, "date" | "time">, hours: LunchHours): boolean {
  if (hours === null) return true;
  if (Array.isArray(hours)) return hours.some(window => fitsHours(lunch, window));
  return fitsWindow(lunch, { date: lunch.date, ...hours });
}

export const dateKey = campusDay;

// The Studierendenwerk Mensas open Monday to Friday only.
export function isOpenDay(date: string) {
  const weekday = new Date(date + "T12:00:00Z").getUTCDay();
  return weekday !== 0 && weekday !== 6;
}

/** The nth day the Mensa is open. Today counts as 0 when it is open. */
export function openDay(n = 0) {
  let seen = -1;
  for (let offset = 0; ; offset++) {
    const date = campusDay(offset);
    if (isOpenDay(date) && ++seen === n) return date;
  }
}

/** The first open day after the given date. */
export function nextOpenDay(date: string) {
  const cursor = new Date(date + "T12:00:00Z");
  do cursor.setUTCDate(cursor.getUTCDate() + 1);
  while (!isOpenDay(cursor.toISOString().slice(0, 10)));
  return cursor.toISOString().slice(0, 10);
}

/** The last open day before the given date. */
export function previousOpenDay(date: string) {
  const cursor = new Date(date + "T12:00:00Z");
  do cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (!isOpenDay(cursor.toISOString().slice(0, 10)));
  return cursor.toISOString().slice(0, 10);
}

/** Today when the Mensa is open, otherwise the next open day. */
export function lunchDay() {
  return openDay(0);
}

// Meal service ends at 14:30 from Monday to Thursday and at 14:00 on Fridays.
export function closingTime(date: string) {
  return new Date(date + "T12:00:00Z").getUTCDay() === 5 ? "14:00" : "14:30";
}

export function lunchStart(lunch: Pick<Lobby, "date" | "time">) {
  return campusTime(lunch.date, lunch.time);
}

// A lunch stays open until the Mensa closes. Chats close and history begins then.
export function lunchEnd(lunch: Pick<Lobby, "date" | "time">) {
  return campusTime(lunch.date, closingTime(lunch.date));
}

export function ended(lunch: Pick<Lobby, "date" | "time">, now = campusNow()) {
  return lunchEnd(lunch) <= now;
}

export function lunchDayOver() {
  return !isOpenDay(dateKey()) || ended({ date: dateKey(), time: LUNCH_TIMES[LUNCH_TIMES.length - 1] });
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
  const seeds: [string, string, Category, Language[], string, number, number, string[]][] = [
    [
      "New here? Let's do lunch.",
      "New city, new semester, new faces. Come as you are, grab something good, and let's make campus feel a little more like home.",
      "Just chatting",
      ["English"],
      "12:00",
      4,
      6,
      ["Making new friends", "Casual coffee chat"],
    ],
    [
      "Big ideas, small talk",
      "AI, side projects, and the ideas that keep you up at night. No pitch decks, just a relaxed lunch with curious people.",
      "Tech & ideas",
      ["English", "Hindi"],
      "12:15",
      3,
      5,
      ["AI & machine learning", "Side projects", "Startups & entrepreneurship"],
    ],
    [
      "What's good around campus?",
      "Swap favourite study spots, campus shortcuts, and places to spend a free afternoon. New to Garching? Pull up a chair.",
      "Campus life",
      ["German", "Turkish"],
      "12:30",
      3,
      6,
      ["Study spots & tips", "New at TUM"],
    ],
    [
      "Trails, tales & weekend plans",
      "Looking for your next hiking buddy? Let's swap favourite trails around Munich and dream up a weekend adventure.",
      "Outdoors",
      ["German", "English"],
      "12:30",
      2,
      5,
      ["Hiking & Alps", "Day trips"],
    ],
    [
      "A little taste of everywhere",
      "The foods we miss, the places we call home, and the best hidden gems in Munich. Bring your appetite and a story.",
      "Food & culture",
      ["Spanish", "Arabic"],
      "13:00",
      5,
      6,
      ["Cooking & baking", "Munich hidden gems", "Travel & culture"],
    ],
    [
      "One more game?",
      "Board games, co-op adventures, and friendly debates about the best game of all time. Everyone is welcome at this table.",
      "Gaming",
      ["English", "French"],
      "13:15",
      6,
      6,
      ["Board games", "Co-op & PC games"],
    ],
    [
      "Lunch after the campus tour",
      "Meet the other students from today's campus tour for a relaxed lunch.",
      "Campus life",
      ["English", "German"],
      "11:15",
      2,
      6,
      ["New at TUM", "Student clubs"],
    ],
  ];
  const lobbies = seeds.map(
    ([title, description, category, languages, time, count, capacity, tags], index): Lobby => {
      const members = Array.from(
        { length: count },
        (_, position) => people[(index + position) % people.length],
      );
      const inviteCode = `LL-GARCH${index + 1}`;
      return {
        id: `lunch-${index + 1}`,
        meetingSpot: index === 1 ? "Courtyard" : index === 4 ? "Windows" : "Main stairs",
        tableNumber: SAMPLE_TABLES[index],
        mood: (["Meet new people", "Networking", "Relaxed chat", "Quiet lunch", "Relaxed chat", "Meet new people", "Relaxed chat"] as const)[index],
        newcomers: index === 0 || index === 2,
        title, description, category, tags, languages, time, capacity,
        date: lunchDay(),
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
    date: previousOpenDay(dateKey()),
    members: [people[0], people[1], DEMO_USER],
  });
  const venueSeeds: [string, Mensa, MeetingSpot, string, string, Category, string[], Language[], string, number, number][] = [
    [
      "arcis-1", "Mensa Arcisstraße", "Foyer stairs",
      "Coffee & thesis ideas",
      "Chat about research topics, side projects, or where to grab espresso near Stammgelände.",
      "Tech & ideas", ["AI & machine learning", "Side projects", "Coffee & cafés"],
      ["English", "German"], "12:00", 3, 6,
    ],
    [
      "arcis-2", "Mensa Arcisstraße", "Courtyard benches",
      "Architecture & Munich walks",
      "Swap favourite city walks, galleries, and photography spots around Königsplatz.",
      "Arts & music", ["Design & sketching", "Photography", "Munich hidden gems"],
      ["German", "English"], "12:30", 2, 5,
    ],
    [
      "arcis-3", "Mensa Arcisstraße", "Main entrance",
      "Board games & lunch break",
      "Easy midday break to talk strategy games, co-op nights, and weekend tournaments.",
      "Gaming", ["Board games", "Chess & strategy"],
      ["English", "Spanish"], "13:00", 4, 6,
    ],
    [
      "weihen-1", "Mensa Weihenstephan", "Terrace steps",
      "Trails & bikes around Freising",
      "Swap cycling loops, Isar trails, and weekend trips into the Alps.",
      "Outdoors", ["Hiking & Alps", "Cycling", "Day trips"],
      ["German", "English"], "12:00", 2, 6,
    ],
    [
      "weihen-2", "Mensa Weihenstephan", "Coffee bar",
      "Lab life & baking swap",
      "Relaxed table for anyone studying life sciences, brewing, or favourite homemade recipes.",
      "Food & culture", ["Cooking & baking", "Science & research", "Coffee & cafés"],
      ["English", "Italian"], "12:30", 3, 5,
    ],
    [
      "weihen-3", "Mensa Weihenstephan", "Main entrance",
      "Study spots & campus clubs",
      "Meet fellow students in Freising and share quiet library corners.",
      "Campus life", ["Study spots & tips", "Student clubs", "Making new friends"],
      ["English", "German"], "11:30", 2, 6,
    ],
    [
      "martins-1", "Mensa Martinsried", "Main entrance",
      "Bioinformatics & side projects",
      "Informal lunch for curious minds working with data, code, and lab tools.",
      "Tech & ideas", ["AI & machine learning", "Science & research", "Side projects"],
      ["English"], "12:00", 3, 6,
    ],
    [
      "martins-2", "Mensa Martinsried", "Patio door",
      "Bouldering after the lab",
      "Looking for climbing or running partners in Munich? Pull up a chair.",
      "Sports", ["Bouldering & climbing", "Running", "Gym & fitness"],
      ["German", "English"], "12:15", 2, 5,
    ],
    [
      "martins-3", "Mensa Martinsried", "South windows",
      "Books, podcasts & coffee",
      "Share a great podcast episode, documentary, or sci-fi novel over lunch.",
      "Books & film", ["Book club", "Podcasts & documentaries", "Sci-fi & fantasy"],
      ["English", "French"], "13:00", 3, 6,
    ],
  ];
  for (const [index, [id, location, meetingSpot, title, description, category, tags, languages, time, count, capacity]] of venueSeeds.entries()) {
    const members = Array.from({ length: count }, (_, pos) => people[(index + pos) % people.length]);
    lobbies.push({
      id,
      mood: MOODS[index % MOODS.length],
      newcomers: index % 3 === 0,
      location,
      meetingSpot,
      title,
      description,
      category,
      tags,
      languages,
      time,
      capacity,
      date: lunchDay(),
      visibility: "public",
      inviteCode: `LL-${id.toUpperCase()}`,
      host: members[0],
      members,
    });
  }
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
  now = campusNow(),
): Lobby {
  if (lobby.members.some((existing) => existing.id === member.id)) return lobby;
  if (ended(lobby, now)) throw new Error("This lunch has ended.");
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
  const venue = input.location === undefined ? mensaInfo(DEFAULT_MENSA) : MENSAS.find((item) => item.name === input.location);
  if (!venue) throw new Error("Choose a campus Mensa.");
  if (input.tableNumber !== undefined && !TABLE_NUMBERS.includes(input.tableNumber)) throw new Error("Choose a numbered table on the map.");
  if (input.title.trim().length < 5 || input.title.trim().length > 70)
    throw new Error("Give your lunch a title between 5 and 70 characters.");
  if (!CATEGORIES.includes(input.category))
    throw new Error("Choose a topic for your lunch.");
  const languages = normalizeLanguages(input.languages);
  if (!languages.length) throw new Error("Choose at least one conversation language.");
  const tags = normalizeInterests(input.tags);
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
  if (!isOpenDay(input.date))
    throw new Error("The Mensa is closed at weekends. Choose a weekday.");
  if (!LUNCH_TIMES.includes(input.time))
    throw new Error("Choose a start time from 11:00 to 13:15.");
  return {
    ...input,
    location: venue.name,
    meetingSpot: lunchMeeting({ meetingSpot: input.meetingSpot, location: venue.name }).name,
    tableNumber: venue.hasTableMap ? input.tableNumber : undefined,
    ...(tags.length ? { tags } : { tags: undefined }),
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
    throw new Error("You already have a lunch that day.");
}

export function getPastLunchMates(lobbies: Lobby[], userId: string, today = dateKey()): Member[] {
  const mates = new Map<string, Member>();
  for (const lunch of lobbies) {
    if ((lunch.date > today || (lunch.date === today && !ended(lunch))) || !lunch.members.some((member) => member.id === userId)) continue;
    for (const member of lunch.members) {
      if (member.id !== userId) mates.set(member.id, member);
    }
  }
  return [...mates.values()];
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function interestParts(interest: string): string[] {
  const parts = interest
    .split(/\s*(?:&|,|\/)\s*/u)
    .map((part) => part.trim())
    .filter((part) => part.length >= 2 && !["and", "the", "for"].includes(part.toLowerCase()));
  return [...new Set([interest.trim(), ...parts])];
}

function containsWholeTerm(haystack: string, term: string) {
  const pattern = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(term)}(?![\\p{L}\\p{N}])`, "iu");
  return pattern.test(haystack);
}

export function interestMatchesLobby(interest: string, lobby: Pick<Lobby, "category" | "title" | "description" | "tags">) {
  const key = interest.trim().toLowerCase();
  if (!key) return false;
  if (lobby.category.toLowerCase() === key) return true;
  const tags = lobby.tags ?? [];
  if (tags.some((tag) => tag.toLowerCase() === key)) return true;
  const corpus = [lobby.title, lobby.description, ...tags].join(" ");
  return interestParts(interest).some((part) => containsWholeTerm(corpus, part));
}

export function normalizeInterests(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const unique = new Map<string, string>();
  for (const value of input) {
    if (typeof value !== "string") continue;
    const interest = value.trim().replace(/\s+/gu, " ");
    if (!/^[\p{L}\p{N}][\p{L}\p{N} &.,’'()+-]{0,44}$/u.test(interest)) continue;
    const key = interest.toLowerCase();
    if (!unique.has(key)) {
      const catalogHit = INTERESTS.find((item) => item.toLowerCase() === key) ??
        CATEGORIES.find((item) => item.toLowerCase() === key);
      unique.set(key, catalogHit ?? interest);
    }
  }
  return [...unique.values()];
}

export function recommendLunches(
  lobbies: Lobby[],
  preferences: Preferences,
  userId: string,
  { today = dateKey(), now = campusNow(), availability = null, friends = [], variety = "Balanced" }: {
    variety?: Variety;
    today?: string;
    now?: number;
    availability?: LunchHours;
    friends?: readonly string[];
  } = {},
) {
  const mensa = userMensa(preferences);
  const preferredLanguages = new Set(preferences.languages.map((language) => language.toLowerCase()));
  const selectedInterests = preferences.interests ?? [];
  const relatedCategories = new Set<Category>(preferences.topics);
  for (const item of selectedInterests) {
    const match = INTEREST_CATALOG.find((entry) => entry.name.toLowerCase() === item.toLowerCase());
    if (match) relatedCategories.add(match.category);
    const exactCat = CATEGORIES.find((cat) => cat.toLowerCase() === item.toLowerCase());
    if (exactCat) relatedCategories.add(exactCat);
  }
  const pastMateIds = new Set(getPastLunchMates(lobbies, userId, today).map((member) => member.id));
  const friendIds = new Set(friends.filter((id) => pastMateIds.has(id)));
  const eligible = lobbies
    .filter((lobby) =>
      mensaInfo(lobby.location).name === mensa &&
      lobby.visibility === "public" &&
      lobby.date >= today && !ended(lobby, now) &&
      (!availability || (lobby.date === today && fitsHours(lobby, availability))) &&
      lobby.members.length < lobby.capacity && !lobby.reserved && !lobby.waitlist &&
      !lobby.members.some((member) => member.id === userId) &&
      !hasOverlap(lobbies, lobby, [userId]),
    )
    .map((lobby) => ({
      lobby,
      sharedLanguages: lobby.languages.filter((language) => preferredLanguages.has(language.toLowerCase())),
      sharedInterests: selectedInterests.filter((interest) => interestMatchesLobby(interest, lobby)),
      moodMatch: !!preferences.mood && preferences.mood === lobby.mood,
      topicMatch: relatedCategories.has(lobby.category),
      pastLunchMates: lobby.members.filter((member) => pastMateIds.has(member.id)),
      friendsAtTable: lobby.members.filter((member) => friendIds.has(member.id)),
    }))
    .filter((match) => !preferredLanguages.size || match.sharedLanguages.length > 0);

  function priority(match: typeof eligible[number]) {
    const familiar = match.pastLunchMates.length > 0;
    if (variety === "Familiar") return match.friendsAtTable.length ? 2 : Number(familiar);
    if (variety === "Adventurous")
      return (familiar ? 0 : 2) + Number(!match.topicMatch && !match.sharedInterests.length);
    return 0;
  }
  return eligible.sort((first, second) =>
      Number(second.moodMatch) - Number(first.moodMatch) ||
      priority(second) - priority(first) ||
      second.sharedInterests.length - first.sharedInterests.length ||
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
  const valid = validateLunch(input);
  return {
    ...valid,
    location: valid.location ?? DEFAULT_MENSA,
    id: generateHex(16),
    host,
    members: [host],
    inviteCode: `LL-${generateHex(4).toUpperCase()}`,
  };
}

function randomHex(length: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function updateLobby(lobby: Lobby, input: NewLobby, host: Member): Lobby {
  if (lobby.host.id !== host.id) throw new Error("Only the host can edit this lunch.");
  const updated = validateLunch({ ...input, location: input.location ?? lobby.location });
  if (updated.capacity < lobby.members.length)
    throw new Error("Keep enough seats for everyone who has already joined.");
  return { ...lobby, ...updated, location: updated.location ?? lobby.location };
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
      lobbies: (Omit<Lobby, "category" | "languages" | "location"> & {
        category: Category | "Languages";
        languages?: Language[];
        language?: string;
        location?: string;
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
      .map(({ language, languages, category, tags, location: rawLocation, ...lobby }): Lobby => {
        const fixture = fixtures.find((item) => item.id === lobby.id);
        const location = MENSAS.find((item) => item.name === rawLocation)?.name ?? fixture?.location ?? DEFAULT_MENSA;
        const venue = mensaInfo(location);
        const meetingSpot = lunchMeeting({ meetingSpot: lobby.meetingSpot, location }).name;
        let tableNumber = venue.hasTableMap ? lobby.tableNumber : undefined;
        if (venue.hasTableMap && (tableNumber === undefined || !TABLE_NUMBERS.includes(tableNumber))) {
          tableNumber = fixture?.tableNumber;
        }
        const date = fixture && fixture.id !== PAST_SAMPLE_ID && !lobby.series && lobby.date < fixture.date &&
          !lobby.members.some((member) => member.id === DEMO_USER.id)
          ? fixture.date
          : lobby.date;
        const conversation = normalizeLanguages(
          languages ?? (typeof language === "string" ? language.split(/\s*(?:&|,|\/)\s*/) : fixture?.languages),
        );
        const normalizedTags = Array.isArray(tags) ? normalizeInterests(tags) : undefined;
        const baseLobby = {
          ...lobby,
          location,
          meetingSpot,
          tableNumber,
          ...(normalizedTags !== undefined ? { tags: normalizedTags } : {}),
        };
        if (category !== "Languages") return { ...baseLobby, date, category, languages: conversation };
        if (lobby.id === campusLunch.id) {
          return {
            ...baseLobby,
            date,
            title: campusLunch.title,
            description: campusLunch.description,
            category: campusLunch.category,
            languages: campusLunch.languages,
          };
        }
        return { ...baseLobby, date, category: "Just chatting", languages: conversation };
      });
    const saved = state.saved.filter((id) => lobbies.some((lobby) => lobby.id === id));
    for (const fixture of fixtures.filter((item) => item.inviteCode === DEMO_INVITE_CODE || item.id === PAST_SAMPLE_ID)) {
      if (!lobbies.some((lobby) => lobby.id === fixture.id)) lobbies.push(fixture);
    }
    const languages = normalizeLanguages(state.preferences?.languages);
    const topics = selectedOptions(state.preferences?.topics, CATEGORIES);
    const interests = Array.isArray(state.preferences?.interests) ? normalizeInterests(state.preferences.interests) : undefined;
    const mensa = MENSAS.find((item) => item.name === state.preferences?.mensa)?.name;
    const availability = state.availability?.date === dateKey() && validWindow(state.availability)
      ? state.availability : null;
    const friends = selectedOptions(state.friends, getPastLunchMates(lobbies, DEMO_USER.id).map((member) => member.id));
    const preferences: Preferences | null = state.preferences
      ? {
          languages,
          topics,
          ...(interests !== undefined ? { interests } : {}),
          ...(mensa !== undefined ? { mensa } : {}),
        }
      : null;
    return { ...state, lobbies: assignDemoTables(lobbies), saved, preferences, availability, friends };
  } catch {
    return initialState();
  }
}

export function withLunchNote<T extends AppState>(state: T, id: string, value: string): T {
  const lunchNotes = { ...state.lunchNotes };
  if (value) lunchNotes[id] = value.slice(0, 400);
  else delete lunchNotes[id];
  return { ...state, lunchNotes };
}
