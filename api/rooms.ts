import { createRooms } from "../server/rooms.js";
import { presentationNow } from "../packages/lunch-core/src/clock.js";

// Disposable demo sessions only. Each warm instance has its own bounded stores.
const live = createRooms();
const demo = createRooms(presentationNow);
const headers = { "Cache-Control": "no-store" };

export default {
  async fetch(request: Request) {
    if (request.method !== "POST") {
      return Response.json({ error: "Use POST." }, { status: 405, headers: { ...headers, Allow: "POST" } });
    }
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
      return Response.json({ error: "Send a JSON request." }, { status: 415, headers });
    }
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > 32_768) {
      return Response.json({ error: "Lunch details too long." }, { status: 413, headers });
    }
    try {
      const room = new URL(request.url).searchParams.get("demo") === "1" ? demo : live;
      const reply = room(JSON.parse(new TextDecoder().decode(bytes)));
      return Response.json(reply, { headers });
    } catch (error) {
      const message = error instanceof Error && error.constructor === Error ? error.message : "Invalid room request.";
      return Response.json({ error: message, expired: message.startsWith("Invite unavailable.") }, { status: 400, headers });
    }
  },
};
