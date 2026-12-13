import type { Demo } from "./bookings";
import { suggestedStart } from "./demo";
import { dateKey, lunchMeeting, MOODS, type Lobby, type NewLobby } from "./lunch";
import { lunchHours } from "./schedule";

// Only copy the plan. A reunion has its own host, guest list, code and table.
export function reunionDraft(state: Demo, previous: Lobby): NewLobby {
  const options = Array.from({ length: 7 }, (_, index) => dateKey(index + 1));
  const slots = options.map(date => ({
    date, time: suggestedStart(state.lobbies, date, lunchHours(state, date)),
  }));
  const slot = slots.find(item => item.time);
  return {
    title: previous.title, description: "", category: previous.category,
    tags: [...(previous.tags ?? [])], languages: [...previous.languages],
    mood: previous.mood ?? MOODS[0], location: previous.location,
    meetingSpot: lunchMeeting(previous).name, capacity: previous.capacity,
    visibility: "private", date: slot?.date ?? options[0], time: slot?.time ?? "",
  };
}
