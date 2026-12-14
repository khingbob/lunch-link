import { lunchStart, type Lobby } from "./lunch";

export { lunchEnd } from "./lunch";

/** The group chat helps people find each other, so it stays open until 15 minutes after the start. */
export const CHAT_GRACE_MINUTES = 15;

export function chatEnd(lunch: Pick<Lobby, "date" | "time">) {
  return lunchStart(lunch) + CHAT_GRACE_MINUTES * 60_000;
}
