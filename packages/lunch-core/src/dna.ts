import { attending, type Demo } from "./bookings";
import {
  dateKey, DEMO_USER, getPastLunchMates, interestMatchesLobby, normalizeInterests, type Lobby,
} from "./lunch";

export type LunchDNAProps = { state: Demo; lunch: Lobby };

// Only fictional students have sample profile data. Other devices share no preferences.
const hobbies = [
  { ids: ["daniel", "amina"], interest: "Photography", clue: "Golden hour is worth waiting for." },
  { ids: ["sophie", "daniel"], interest: "Board games", clue: "A good night starts with a roll of the dice." },
  { ids: ["amina", "luca"], interest: "Bouldering & climbing", clue: "Chalk helps with the tricky moves." },
  { ids: ["luca", "maya"], interest: "Live music & concerts", clue: "The best seats might be standing room." },
  { ids: ["maya", "leo"], interest: "Cooking & baking", clue: "A pinch of salt can make it sweeter." },
  { ids: ["leo", "sophie"], interest: "Cycling", clue: "A flat tyre can ruin the whole afternoon." },
  { ids: ["daniel", "lina"], interest: "Book club", clue: "Everyone has a different take on the ending." },
];

function secretHobby(lunch: Lobby, members: Lobby["members"], interests: string[]) {
  for (const { ids, interest, clue } of hobbies) {
    const names = members.filter(member => ids.includes(member.id)).map(member => member.name);
    if (interests.includes(interest)) names.unshift("You");
    if (names.length < 2 || interestMatchesLobby(interest, lunch)) continue;
    const round = JSON.stringify([lunch.id, interest, names]);
    return { names, interest, clue, round };
  }
}

export function lunchDNA(state: Demo, lunch: Lobby) {
  if (state.user?.id !== DEMO_USER.id || !attending(lunch)) return null;
  const interests = normalizeInterests(state.preferences?.interests);
  const topics = interests.filter(interest => interestMatchesLobby(interest, lunch));
  if (state.preferences?.topics.includes(lunch.category) && !topics.includes(lunch.category)) {
    topics.push(lunch.category);
  }
  const spoken = state.preferences?.languages.map(language => language.toLowerCase());
  const languages = lunch.languages.filter(language => spoken?.includes(language.toLowerCase()));
  const today = dateKey();
  const cutoff = lunch.date < today ? lunch.date : today;
  const past = new Set(getPastLunchMates(state.lobbies, DEMO_USER.id, cutoff).map(member => member.id));
  const members = [...new Map(lunch.members.map(member => [member.id, member])).values()];
  const familiar = members.filter(member => past.has(member.id)).map(member => member.name);
  return { topics, languages, familiar, secret: secretHobby(lunch, members, interests) };
}

export function dnaRows({ topics, languages, familiar }: NonNullable<ReturnType<typeof lunchDNA>>, lunch: Lobby) {
  return [
    { label: topics.length ? "Your topic matches" : "Table topic", value: topics.join(", ") || lunch.category },
    { label: languages.length ? "Your languages here" : "Table languages", value: (languages.length ? languages : lunch.languages).join(", ") },
    { label: "Past lunch mates", value: familiar.join(", ") || "None at this table" },
  ];
}
