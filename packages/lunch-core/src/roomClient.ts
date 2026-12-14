import { demoNow, isPresentation, presentationNow, roomPath } from "./clock";
import { crowdLunches } from "./crowd";
import { ended } from "./lunch";
import { createRooms } from "./roomStore";

// When the demo server can't be reached (no Wi-Fi, or a static deployment without it), the same
// room logic runs on this device instead. Chats get a sample thread and fictional replies, so the
// chat, invite and guest screens still open. Nothing is shared with other devices in this mode.
// The demo needs no network: everything runs on this device.
const ALWAYS_LOCAL = true;
let local = ALWAYS_LOCAL;
let stores: Partial<Record<"live" | "presentation", ReturnType<typeof createRooms>>> = {};

function store() {
  const key = isPresentation() ? "presentation" : "live";
  return stores[key] ??= createRooms(key === "live" ? demoNow : presentationNow, {
    sampleChat: true,
    sampleLunch: () => crowdLunches().find(l => !ended(l) && l.members.length < l.capacity),
  });
}

/** True once this device has switched to its own offline copy of the demo rooms. */
export function offlineRooms() { return local; }

/** Test hook: forget the offline store and probe the server again. */
export function resetOfflineRooms() { local = ALWAYS_LOCAL; stores = {}; }

export type Reply<T> = { ok: boolean; data: T & { error?: string; expired?: boolean } };

export async function callRooms<T>(base: string, body: object, signal?: AbortSignal, fallbackOnAbort = true): Promise<Reply<T>> {
  if (!local) {
    try {
      const response = await fetch(base + roomPath(), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body), signal,
      });
      // A static host answers with its HTML page or an empty error instead of the room API.
      if (response.headers.get("content-type")?.includes("application/json")) {
        return { ok: response.ok, data: await response.json() };
      }
    } catch (issue) {
      if (signal?.aborted && !fallbackOnAbort) throw issue;
    }
    local = true;
  }
  try {
    return { ok: true, data: store()(body as never) as unknown as Reply<T>["data"] };
  } catch (issue) {
    const error = issue instanceof Error && issue.constructor === Error ? issue.message : "Invalid room request.";
    return { ok: false, data: { error, expired: error.startsWith("Invite unavailable.") } as unknown as Reply<T>["data"] };
  }
}
