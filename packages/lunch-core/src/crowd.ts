import {
  DEFAULT_MENSA, DEMO_USER, LUNCH_TIMES, mensaInfo, MENSAS, MOODS, openDay, previousOpenDay, dateKey,
  type Category, type Language, type Lobby, type Member,
} from "./lunch";

// Fictional students who fill the demo with lunches to browse, join and chat in.
// The first six reuse the photo avatars. Everyone else shows an initial.
export const CROWD: Member[] = [
  { id: "sophie", name: "Sophie", avatar: 47 },
  { id: "daniel", name: "Daniel", avatar: 11 },
  { id: "amina", name: "Amina", avatar: 44 },
  { id: "luca", name: "Luca", avatar: 13 },
  { id: "maya", name: "Maya", avatar: 49 },
  { id: "leo", name: "Leo", avatar: 14 },
  ...[
    "Lukas", "Hannah", "Jonas", "Mia", "Felix", "Lena", "Mehmet", "Aylin", "Raj", "Priya",
    "Wei", "Mei", "Kenji", "Yuki", "Carlos", "Lucía", "Olena", "Dmytro", "Fatima", "Youssef",
    "Chiara", "Marco", "Ingrid", "Emre", "Sara", "Tobias",
  ].map(name => ({
    id: "crowd-" + name.normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase(),
    name,
    avatar: 0,
  })),
];

type Idea = { title: string; description: string; category: Category; tags: string[]; languages: Language[] };

const IDEAS: Idea[] = [
  { title: "Coffee after the lecture", description: "Grab a tray and decompress after a long morning of lectures.", category: "Just chatting", tags: ["Casual coffee chat", "Making new friends"], languages: ["English", "German"] },
  { title: "New in Munich? Sit with us", description: "First semester in the city? Swap tips on housing, transport and where to find good bread.", category: "Campus life", tags: ["Life in Munich", "Moving abroad"], languages: ["English"] },
  { title: "Exchange students' table", description: "From everywhere, studying here for a semester or two. Come say hi.", category: "Campus life", tags: ["Exchange semesters", "Making new friends"], languages: ["English", "Spanish"] },
  { title: "Thesis struggles & wins", description: "Writing a thesis? Share what's working, what isn't and how you stay sane.", category: "Tech & ideas", tags: ["Science & research", "Study spots & tips"], languages: ["English", "German"] },
  { title: "Startup ideas over Schnitzel", description: "Half-baked business ideas welcome. No pitch decks, just honest feedback.", category: "Tech & ideas", tags: ["Startups & entrepreneurship", "Side projects"], languages: ["English"] },
  { title: "Robots, drones and soldering", description: "For anyone who builds things that move, blink or occasionally catch fire.", category: "Tech & ideas", tags: ["Robotics & hardware", "Formula Student"], languages: ["English", "German"] },
  { title: "Code review, but make it lunch", description: "Talk side projects, favourite tools and the bug that took three days.", category: "Tech & ideas", tags: ["Software development", "AI & machine learning"], languages: ["English", "Hindi"] },
  { title: "Internship hunt support group", description: "Compare applications, interviews and which companies actually reply.", category: "Campus life", tags: ["Internships & careers", "Student clubs"], languages: ["English", "German"] },
  { title: "Weekend in the Alps?", description: "Plan an easy hike or a day trip. Beginners very welcome.", category: "Outdoors", tags: ["Hiking & Alps", "Day trips"], languages: ["German", "English"] },
  { title: "Ski season planning", description: "Find people to share a car, a cabin or a first nervous run down a blue slope.", category: "Outdoors", tags: ["Skiing & snowboarding", "Weekend plans"], languages: ["German", "English"] },
  { title: "Bike commuters unite", description: "Routes, repairs and the eternal question of Munich bike theft.", category: "Outdoors", tags: ["Cycling", "Life in Munich"], languages: ["German"] },
  { title: "Isar picnic planning", description: "Swap favourite riverside spots and plan a sunny afternoon together.", category: "Outdoors", tags: ["Picnics & parks", "Camping"], languages: ["English", "Italian"] },
  { title: "Dishes from home", description: "The foods we miss and where in Munich to find something close.", category: "Food & culture", tags: ["Cooking & baking", "Travel & culture"], languages: ["English", "Turkish"] },
  { title: "Veggie cooking swap", description: "Share easy vegetarian recipes that survive a student budget.", category: "Food & culture", tags: ["Vegetarian cooking", "Cooking & baking"], languages: ["English", "German"] },
  { title: "Street food scouts", description: "Rank the best street food in Munich. Strong opinions encouraged.", category: "Food & culture", tags: ["Street food", "Munich hidden gems"], languages: ["English", "Spanish"] },
  { title: "Coffee nerds", description: "Pour-over, espresso and the best cafés to study in.", category: "Food & culture", tags: ["Coffee & cafés", "Study spots & tips"], languages: ["English", "Ukrainian"] },
  { title: "Board game recruitment drive", description: "Looking for players for a weekly game night. Lunch is the audition.", category: "Gaming", tags: ["Board games", "Tabletop RPGs"], languages: ["English", "German"] },
  { title: "Chess and strategy", description: "Bring a pocket set or just talk openings and favourite strategy games.", category: "Gaming", tags: ["Chess & strategy", "Board games"], languages: ["English", "Russian"] },
  { title: "Co-op gamers' lunch", description: "Find a squad for the weekend and argue about the best co-op game.", category: "Gaming", tags: ["Co-op & PC games", "Console games"], languages: ["English", "French"] },
  { title: "Esports and LAN plans", description: "Ranked grind, tournaments and a possible campus LAN party.", category: "Gaming", tags: ["Esports", "Co-op & PC games"], languages: ["English", "Korean"] },
  { title: "Concerts this month", description: "Who's going where? Share tickets, playlists and gig recommendations.", category: "Arts & music", tags: ["Live music & concerts", "Playlists & indie"], languages: ["English", "German"] },
  { title: "Musicians looking for a band", description: "Play something? Find people to jam with after class.", category: "Arts & music", tags: ["Playing instruments", "Live music & concerts"], languages: ["English", "Portuguese"] },
  { title: "Photo walk planning", description: "Plan a photo walk around the city and share favourite shots.", category: "Arts & music", tags: ["Photography", "Munich hidden gems"], languages: ["English", "Japanese"] },
  { title: "Sketchbook lunch", description: "Bring a sketchbook or just talk design, typography and drawing.", category: "Arts & music", tags: ["Design & sketching", "Photography"], languages: ["English", "Mandarin"] },
  { title: "Five-a-side after lunch?", description: "Looking for players for a casual football game this week.", category: "Sports", tags: ["Football & team sports", "Running"], languages: ["German", "English"] },
  { title: "Bouldering beginners", description: "Never climbed before? Plan a first easy session at a Munich gym.", category: "Sports", tags: ["Bouldering & climbing", "Gym & fitness"], languages: ["English", "German"] },
  { title: "Running club recruits", description: "Easy evening runs along the Isar. All paces welcome.", category: "Sports", tags: ["Running", "Swimming"], languages: ["English"] },
  { title: "Tennis and padel partners", description: "Find someone to book a court with. Rackets optional at lunch.", category: "Sports", tags: ["Tennis & padel", "Gym & fitness"], languages: ["German", "Spanish"] },
  { title: "Book club, no homework", description: "Tell us what you're reading. Finishing the book is optional.", category: "Books & film", tags: ["Book club", "Sci-fi & fantasy"], languages: ["English", "German"] },
  { title: "Film night picks", description: "Plan the next cinema trip and recommend something unexpected.", category: "Books & film", tags: ["Cinema & indie film", "TV shows"], languages: ["English", "French"] },
  { title: "Anime and manga corner", description: "Current seasons, all-time favourites and what to read next.", category: "Books & film", tags: ["Anime & manga", "TV shows"], languages: ["English", "Japanese"] },
  { title: "Podcast swap", description: "Bring one episode everyone should hear and leave with three more.", category: "Books & film", tags: ["Podcasts & documentaries", "Book club"], languages: ["English"] },
  { title: "Quiet lunch, good company", description: "Not in the mood for big talk? Eat together, chat a little, no pressure.", category: "Just chatting", tags: ["Making new friends", "Casual coffee chat"], languages: ["English", "German"] },
  { title: "Pet photos mandatory", description: "Show us your dog, cat or very patient houseplant.", category: "Just chatting", tags: ["Pets", "Making new friends"], languages: ["English", "Arabic"] },
];

// A small, stable hash so the same day and Mensa always produce the same lunches.
function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

const DAYS = 10;

/** Lunches hosted by the fictional students over the next two weeks of Mensa days. */
export function crowdLunches(): Lobby[] {
  const lunches: Lobby[] = [];
  const dates = Array.from({ length: DAYS }, (_, index) => openDay(index));
  for (const date of dates) {
    for (const [venueIndex, venue] of MENSAS.entries()) {
      const seed = hash(date + venue.name);
      const count = venue.kind === "Mensa" ? 3 + (seed % 3) : 1 + (seed % 2);
      for (let slot = 0; slot < count; slot++) {
        const pick = hash(`${date}|${venue.name}|${slot}`);
        const idea = IDEAS[(pick + venueIndex * 7) % IDEAS.length];
        const capacity = 4 + (pick % 5);
        // Leave most tables with room. About one in eight is already full.
        const size = pick % 8 === 0 ? capacity : 1 + (pick >>> 3) % (capacity - 1);
        const start = (pick >>> 6) % CROWD.length;
        const members = Array.from({ length: size }, (_, i) => CROWD[(start + i * 5) % CROWD.length]);
        const id = `crowd-${venueIndex}-${date}-${slot}`;
        lunches.push({
          id,
          title: idea.title,
          description: idea.description,
          category: idea.category,
          tags: idea.tags,
          languages: idea.languages,
          mood: MOODS[pick % MOODS.length],
          newcomers: pick % 5 < 2,
          capacity,
          date,
          time: LUNCH_TIMES[(pick >>> 9) % LUNCH_TIMES.length],
          location: venue.name,
          meetingSpot: venue.meetingSpots[pick % venue.meetingSpots.length].name,
          tableNumber: venue.hasTableMap ? 1 + (pick % 96) : undefined,
          visibility: "public",
          inviteCode: `LL-${(pick % 0xfffff).toString(16).toUpperCase().padStart(5, "0")}`,
          host: members[0],
          members,
        });
      }
    }
  }
  return lunches;
}

const person = (id: string) => CROWD.find(member => member.id === id)!;

// Regulars the demo student keeps running into, so friendships and recaps have something to show.
const REGULARS = ["sophie", "daniel", "crowd-mehmet", "crowd-priya", "maya", "crowd-jonas", "crowd-chiara"];
export const HISTORY_FRIENDS = ["sophie", "daniel", "crowd-mehmet", "crowd-priya"];

/** About seven weeks of lunches the demo student has already had, two or three a week. */
export function crowdHistory(): Lobby[] {
  const lunches: Lobby[] = [];
  let date = dateKey();
  for (let index = 0; index < 18; index++) {
    // Skip a day now and then, so there are two or three lunches a week.
    date = previousOpenDay(date);
    if (index % 2 === 1) date = previousOpenDay(date);
    const pick = hash("history" + index);
    const idea = IDEAS[(index * 5 + 3) % IDEAS.length];
    const location = index % 6 === 4 ? "Mensa Arcisstraße" : DEFAULT_MENSA;
    const venue = mensaInfo(location);
    const regulars = [REGULARS[index % REGULARS.length], REGULARS[(index + 2) % REGULARS.length]];
    const stranger = CROWD[6 + (pick % (CROWD.length - 6))];
    const others = [...new Set([...regulars, stranger.id])].map(person).slice(0, 2 + (pick % 2));
    const members = [others[0], DEMO_USER, ...others.slice(1)];
    lunches.push({
      id: `history-${index}`,
      title: idea.title,
      description: idea.description,
      category: idea.category,
      tags: idea.tags,
      languages: idea.languages,
      mood: MOODS[pick % MOODS.length],
      capacity: Math.max(members.length, 4 + (pick % 3)),
      date,
      time: LUNCH_TIMES[3 + (pick % 4)],
      location,
      meetingSpot: venue.meetingSpots[pick % venue.meetingSpots.length].name,
      visibility: "public",
      inviteCode: `LL-H${index}`,
      host: members[0],
      members,
    });
  }
  return lunches;
}

export const HISTORY_NOTES: Record<string, string> = {
  "history-0": "Mehmet knows a great bouldering gym near Garching. Ask for the name.",
  "history-3": "Priya is organising a board game night. Bring Catan.",
};
