import type { Demo } from "./bookings";
import {
  CATEGORIES, dateKey, DEMO_USER, fitsHours, friendlyDate, INTERESTS, interestMatchesLobby,
  LANGUAGES, type Lobby, LUNCH_MINUTES, MENSAS, MOODS, recommendLunches, timeEnd, userMensa,
} from "./lunch";
import { lunchHours } from "./schedule";

type Result = { lunch?: Lobby; reason: string; source: "local" | "ai" };
export const conciergeInterests = [...CATEGORIES, ...INTERESTS];
type Filters = {
  day: 0 | 1 | 2 | null;
  start: string | null;
  end: string | null;
  mood: typeof MOODS[number] | null;
  interest: typeof conciergeInterests[number] | null;
  language: typeof LANGUAGES[number] | null;
  friends: boolean;
};

const clock = (v: unknown) => v === null || (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v));
export function validFilters(data: unknown): data is Filters {
  if (!data || typeof data !== "object") return false;
  const f = data as Filters;
  return Object.keys(data).length === 7 && [null, 0, 1, 2].includes(f.day) &&
    clock(f.start) && clock(f.end) && typeof f.friends === "boolean" &&
    (f.mood === null || MOODS.includes(f.mood)) &&
    (f.interest === null || conciergeInterests.includes(f.interest)) &&
    (f.language === null || LANGUAGES.includes(f.language));
}

async function extract(text: string, base: string, signal?: AbortSignal): Promise<Filters | undefined> {
  const request = new AbortController();
  const cancel = () => request.abort();
  const timer = setTimeout(cancel, 5500);
  signal?.addEventListener("abort", cancel);
  try {
    const response = await fetch(base + "/api/concierge", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }), signal: request.signal,
    });
    if (response.ok && response.status !== 204) {
      const data: unknown = await response.json();
      if (validFilters(data)) return data;
    }
  } catch {
    // The local parser also works on static hosting and offline.
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// Unqualified 1 and 2 mean afternoon in the context of a campus lunch.
function timeBounds(query: string, filters?: Filters) {
  const text = query.replace(/\b(half an hour|halbe[nr]? stunde)\b/g, "30 minutes")
    .replace(/\b(thirty|dreissig)\b/g, "30")
    .replace(/\b(eleven|elf)\b/g, "11").replace(/\b(twelve|noon|zw[oö]lf|mittag)\b/g, "12")
    .replace(/\b(thirteen|dreizehn|eins)\b/g, "13").replace(/\b(fourteen|vierzehn|zwei)\b/g, "14")
    .replace(/\b(at|to|until|and|by|from|after|before|around|past) (one|two)\b/g,
      (_, prep, hour) => prep + " " + (hour === "one" ? "13" : "14"))
    .replace(/\b(one|two)\b(?=\s*p\.?m)/g, word => word === "one" ? "13" : "14")
    .replace(/halb (\d+)/g, (_, hour) => Number(hour) - 1 + ":30")
    .replace(/(half past|quarter past|viertel nach) (\d+)/g, (_, part, hour) => hour + (part === "half past" ? ":30" : ":15"))
    .replace(/(\d+) (?:uhr )?(fifteen|fünfzehn|15|30|45)\b(?! min)/g, "$1:$2");
  const duration = text.match(/\b(\d+)[ -]*min\w*/);
  const timed = text.replace(duration?.[0] ?? "", "");
  const prefix = timed.split(/\d/, 1)[0].trim();
  const times = [...timed.matchAll(/\b(\d{1,2})(?:[:.](\d\d))?\s*(a\.?m\.?|p\.?m\.?|uhr)?\b/g)]
    .map(([, h, m, suffix]) => {
      const hour = Number(h);
      if (suffix?.startsWith("a") && hour === 12) return Number(m ?? 0);
      const pm = suffix?.startsWith("p") || (!suffix?.startsWith("a") && hour >= 1 && hour <= 5);
      return ((pm && hour < 12 ? hour + 12 : hour) * 60) + Number(m ?? 0);
    });
  const [a, b] = times;
  let start = 0, end = 24 * 60;
  if (a === undefined) {
    if (filters?.start) start = minutes(filters.start);
    if (filters?.end) end = minutes(filters.end);
  } else if (b !== undefined) {
    start = a;
    end = b;
  } else if (/\b(until|before|by|bis|vor)$/.test(prefix)) end = a;
  else if (/\b(after|nach)$/.test(prefix)) start = a + 1;
  else if (/\b(from|ab|starting)$/.test(prefix)) start = a;
  else {
    const tolerance = /\b(around|about|gegen|ungefähr)$/.test(prefix) ? 15 : 0;
    start = a - tolerance;
    end = a + LUNCH_MINUTES + tolerance;
  }
  return { start, end, tooShort: end - start < LUNCH_MINUTES || (!!duration && Number(duration[1]) < LUNCH_MINUTES) };
}

const languageAliases: Record<string, string> = {
  englisch: "English", deutsch: "German", spanisch: "Spanish", französisch: "French",
  arabisch: "Arabic", türkisch: "Turkish", italienisch: "Italian",
};
const interestAliases: Record<string, string> = {
  ki: "AI & machine learning", tech: "Tech & ideas", coding: "Software development",
  wandern: "Hiking & Alps", bergen: "Hiking & Alps", hike: "Hiking & Alps", alpen: "Hiking & Alps",
  bouldern: "Bouldering & climbing", klettern: "Bouldering & climbing", brettspiele: "Board games",
  kaffee: "Coffee & cafés", bücher: "Book club", books: "Book club", musik: "Arts & music",
  games: "Gaming", gaming: "Gaming", sport: "Sports", studium: "Campus life",
  nebenprojekte: "Side projects", kochen: "Cooking & baking", reisen: "Travel & culture",
};

function alias(words: string[], aliases: Record<string, string>) {
  const match = words.find(word => Object.hasOwn(aliases, word));
  return match ? aliases[match] : undefined;
}

function topic(query: string, custom: string[]) {
  const choices = [...conciergeInterests, ...custom];
  const terms = choices.flatMap(name => name.split(" & ").map(part => ({ name, term: part.toLowerCase() })));
  const words = query.split(/[^\p{L}\p{N}]+/u);
  const phrase = " " + words.join(" ") + " ";
  const direct = terms.sort((a, b) => b.term.length - a.term.length)
    .find(({ term }) => term.length >= 2 && phrase.includes(" " + term + " "));
  return direct?.name ?? alias(words, interestAliases);
}

function moodFor(query: string) {
  if (/\b(quiet|silent|peaceful|ruhig\w*|still\w*|leise\w*)\b/.test(query)) return "Quiet lunch";
  if (/\b(networking|network|netzwerken|kontakte)\b/.test(query)) return "Networking";
  if (/\b(new (people|friends|faces)|neue (leute|freunde)|kennenlernen)\b/.test(query)) return "Meet new people";
  if (/\b(relaxed|casual|chill|entspannt\w*|locker\w*)\b/.test(query)) return "Relaxed chat";
}

export async function askConcierge(state: Demo, text: string, base: string, signal?: AbortSignal): Promise<Result> {
  const query = text.trim().toLowerCase().replaceAll("ß", "ss");
  if (!query || signal?.aborted) return { source: "local", reason: "Try a lunch time, language or interest." };
  const venue = MENSAS.find(m => query.includes(m.shortName.toLowerCase().replaceAll("ß", "ss")));
  if (venue && venue.name !== userMensa(state.preferences)) {
    return { source: "local", reason: "Switch to " + venue.name + " to find a table there." };
  }
  const filters = await extract(text, base, signal);
  if (signal?.aborted) return { source: "local", reason: "Search cancelled." };
  const source = filters ? "ai" : "local";
  const { start, end, tooShort } = timeBounds(query, filters);
  if (tooShort) return { source, reason: "Lunch takes 45 minutes. Try a longer break." };
  const day = /(übermorgen|\bday after tomorrow)\b/.test(query) ? 2 :
    /\b(morgen|tomorrow)\b/.test(query) ? 1 : /\b(heute|today)\b/.test(query) ? 0 : filters?.day ?? 0;
  const date = dateKey(day);
  const hours = lunchHours(state, date);
  const preferences = state.preferences ?? { topics: [], languages: [] };
  const words = query.split(/[^\p{L}]+/u);
  const language = LANGUAGES.find(l => words.includes(l.toLowerCase())) ??
    alias(words, languageAliases) ?? filters?.language;
  const interest = topic(query, preferences.interests ?? []) ?? filters?.interest;
  const mood = moodFor(query) ?? filters?.mood;
  const friends = !/\b(new friends|neue freunde)\b/.test(query) &&
    (/\b(friends?|freund(?:e|en|in|innen)?)\b/.test(query) || filters?.friends);
  const newcomer = /\b(first[- ]timer|new here|newcomer|neu hier|erstes mal)\b/.test(query);
  const matches = recommendLunches(state.lobbies, {
    ...preferences, languages: language ? [language] : preferences.languages,
  }, state.user?.id ?? DEMO_USER.id, { friends: state.friends, variety: state.variety });
  const match = matches.find(({ lobby, friendsAtTable }) =>
    lobby.date === date && fitsHours(lobby, hours) &&
    minutes(lobby.time) >= start && minutes(timeEnd(lobby.time)) <= end &&
    (!friends || friendsAtTable.length > 0) && (!newcomer || lobby.newcomers) &&
    (!interest || interestMatchesLobby(interest, lobby)) && (!mood || lobby.mood === mood));
  if (!match) return { source, reason: "No open table fits this request and your lunch hours. Try another time or topic." };
  const lunch = match.lobby;
  const reason = [friendlyDate(date) + " " + lunch.time + "–" + timeEnd(lunch.time),
    friends && "A friend is going", newcomer && "First-timer friendly", mood,
    interest && conciergeInterests.some(i => i === interest) && interest, language ?? match.sharedLanguages[0],
  ].filter(Boolean).join(" · ");
  return { source, reason, lunch };
}
