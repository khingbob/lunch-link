import { attending, type Demo } from "./bookings";
import {
  dateKey, DEMO_USER, getPastLunchMates, interestMatchesLobby, normalizeInterests, type Lobby,
} from "./lunch";

export type LunchDNAProps = { state: Demo; lunch: Lobby };

// Only fictional students have sample profile data. Other devices share no preferences.
const hobbies = [
  { ids: ["daniel", "amina"], interest: "Photography", clue: "Golden hour is worth waiting for.",
    question: "What’s the first thing on campus you’d show a friend in a photo?" },
  { ids: ["sophie", "daniel"], interest: "Board games", clue: "A good night starts with a roll of the dice.",
    question: "Which game could you teach the table before lunch is over?" },
  { ids: ["amina", "luca"], interest: "Bouldering & climbing", clue: "Chalk helps with the tricky moves.",
    question: "Which campus building would make the best climbing wall?" },
  { ids: ["luca", "maya"], interest: "Live music & concerts", clue: "The best seats might be standing room.",
    question: "Who would you book for a free concert on campus?" },
  { ids: ["maya", "leo"], interest: "Cooking & baking", clue: "A pinch of salt can make it sweeter.",
    question: "What would you cook for this table on a student budget?" },
  { ids: ["leo", "sophie"], interest: "Cycling", clue: "A flat tyre can ruin the whole afternoon.",
    question: "Where would you cycle if you had the afternoon off?" },
  { ids: ["daniel", "lina"], interest: "Book club", clue: "Everyone has a different take on the ending.",
    question: "Which book would you like to read again for the first time?" },
];

function secretHobby(lunch: Lobby, members: Lobby["members"], interests: string[]) {
  for (const { ids, interest, clue, question } of hobbies) {
    const names = members.filter(member => ids.includes(member.id)).map(member => member.name);
    if (interests.includes(interest)) names.unshift("You");
    if (names.length < 2 || interestMatchesLobby(interest, lunch)) continue;
    const round = JSON.stringify([lunch.id, interest, names]);
    return { names, interest, clue, question, round };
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
  const secret = secretHobby(lunch, members, interests);
  // Guests never send interests. Use the venue when there's no known overlap.
  const icebreaker = members.length < 2 ? null : secret ? {
    round: secret.round,
    headline: `${secret.names.length} of you share an interest in ${secret.interest.toLowerCase()}`,
    question: secret.question,
    note: "Based on fictional demo profiles",
  } : {
    round: JSON.stringify([lunch.id, lunch.location]),
    headline: `Around ${lunch.location}`,
    question: "Where would you take a new student for a ten-minute walk after lunch?",
    note: "",
  };
  return { topics, languages, familiar, secret, icebreaker };
}

export function dnaRows({ topics, languages, familiar }: NonNullable<ReturnType<typeof lunchDNA>>, lunch: Lobby) {
  return [
    { label: topics.length ? "Your topic matches" : "Table topic", value: topics.join(", ") || lunch.category },
    { label: languages.length ? "Your languages here" : "Table languages", value: (languages.length ? languages : lunch.languages).join(", ") },
    { label: "Past lunch mates", value: familiar.join(", ") || "None at this table" },
  ];
}
