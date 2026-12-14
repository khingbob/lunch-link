import type { Demo } from "./bookings";
import {
  assertNoOverlap, createLobby, dateKey, ended, DEMO_USER, fitsHours, fitsWindow, hasOverlap, LUNCH_TIMES,
  MENSAS, normalizeLanguages, userMensa, type Lobby, type Member, type Mensa, type LunchHours,
} from "./lunch";

export type RouletteProps = {
  state: Demo;
  date: string;
  hours: LunchHours;
  onConfirm: (lunch: Lobby) => void;
  onCancel: () => void;
};

type Student = {
  member: Member;
  languages: string[];
  interests: string[];
  start: string;
  end: string;
};

type Group = {
  students: [Student, Student];
  date: string;
  time: string;
  location: Mensa;
  language: string;
  shared: string[];
};

// Fictional students opted into Roulette only. Each campus has a separate
// roster, with the same recurring daily breaks for the demo.
const garching = ["Noor", "Ben", "Emil", "Clara", "Tariq", "Anya"];
const pool = [
  "Hana", "Felix", "Sam", "Mira", "Jonas", "Zoe", "Ines", "Tomas", "Kaya", "Paul", "Nadia", "Ari",
  "Nico", "Yara", "Ada", "Max", "Priya", "Jan", "Lea", "Omar", "Rosa", "Kenji", "Elif", "Matteo",
];
// Each Mensa gets its own six names, so rosters stay distinct between campuses.
function names(location: Mensa) {
  const index = MENSAS.findIndex(({ name }) => name === location);
  if (index <= 0) return garching;
  return Array.from({ length: 6 }, (_, i) => pool[((index - 1) * 6 + i) % pool.length]);
}

const breaks = [
  { start: "11:00", end: "14:00", languages: ["English", "German"], interests: ["Side projects", "Coffee & cafés"] },
  { start: "11:00", end: "12:45", languages: ["English", "Spanish"], interests: ["Board games", "Running"] },
  { start: "11:00", end: "13:15", languages: ["English", "German", "French"], interests: ["Book club", "Hiking & Alps"] },
  { start: "11:45", end: "14:00", languages: ["English", "French"], interests: ["Photography", "Live music & concerts"] },
  { start: "12:00", end: "14:00", languages: ["German", "Spanish"], interests: ["Student clubs", "Cooking & baking"] },
  { start: "12:30", end: "14:00", languages: ["English", "German"], interests: ["Cycling", "Making new friends"] },
];

export function rouletteGroups(state: Demo, date: string, hours: LunchHours): Group[] {
  if (!state.user || !state.preferences || date < dateKey()) return [];
  const location = userMensa(state.preferences);
  const languages = normalizeLanguages(state.preferences.languages);
  if (!languages.length) languages.push("English", "German");
  const interests = state.preferences.interests ?? [];
  const pool = breaks.map((profile, index) => {
    const name = names(location)[index];
    return { ...profile, member: { id: `roulette-${name}`, name, avatar: 0 } };
  });
  const starts = LUNCH_TIMES.filter(time =>
    !ended({ date, time }) && fitsHours({ date, time }, hours) &&
    !hasOverlap(state.lobbies, { date, time }, [DEMO_USER.id]),
  );
  const groups: Group[] = [];
  for (const [index, first] of pool.entries()) {
    for (const second of pool.slice(index + 1)) {
      const language = languages.find(l => first.languages.includes(l) && second.languages.includes(l));
      if (!language) continue;
      const time = starts.find(time =>
        fitsWindow({ date, time }, { ...first, date }) && fitsWindow({ date, time }, { ...second, date }) &&
        !hasOverlap(state.lobbies, { date, time }, [first.member.id, second.member.id]),
      );
      if (!time) continue;
      const shared = interests.filter(i => first.interests.includes(i) || second.interests.includes(i));
      groups.push({ date, time, location, students: [first, second], language, shared });
    }
  }
  return groups.sort((a, b) => b.shared.length - a.shared.length);
}

// Start with a random best match, then cycle through distinct alternatives.
export function roulettePick(groups: Group[], draw: number, turn: number) {
  if (!groups.length) return undefined;
  const best = groups.filter(group => group.shared.length === groups[0].shared.length);
  return groups[(Math.floor(draw * best.length) + turn) % groups.length];
}

export function confirmRoulette(state: Demo, group: Group, generateHex?: (bytes: number) => string): Lobby {
  const { students: [first, second], date, time, location, language, shared } = group;
  const members = [first.member, second.member, DEMO_USER];
  assertNoOverlap(state.lobbies, group, members.map(m => m.id));
  const lunch = createLobby({
    title: "Lunch Roulette", description: "A private lunch for three. What brought you to campus today?",
    date, time, location, visibility: "private", languages: [language], capacity: members.length,
    category: "Just chatting", tags: shared,
  }, first.member, generateHex);
  return { ...lunch, members };
}

export function rouletteNoMatch(state: Demo) {
  const spoken = normalizeLanguages(state.preferences?.languages);
  const supported = [...new Set(breaks.flatMap(s => s.languages))].sort();
  if (spoken.length && !spoken.some(language => supported.includes(language))) {
    return `The demo students speak ${supported.join(", ")}. If you speak one of these, add it in your preferences.`;
  }
  return "We couldn’t find two students who share a language with you and have the same 45 minutes free. Try another break or day.";
}
