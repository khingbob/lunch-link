/// <reference types="node" />
import { presentationNow } from "../packages/lunch-core/src/clock";
import { networkInterfaces } from "node:os";
import type { Connect } from "vite";
import { createRooms } from "../packages/lunch-core/src/roomStore";

export { createRooms };

function lanOrigin(port?: number) {
  const interfaces = Object.entries(networkInterfaces()).sort(([a], [b]) =>
    Number(b.startsWith("en")) - Number(a.startsWith("en")));
  const lan = interfaces.flatMap(([, addresses]) => addresses ?? [])
    .find(addr => addr.family === "IPv4" && !addr.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(addr.address));
  return lan && port ? "http://" + lan.address + ":" + port : undefined;
}

export function roomMiddleware(): Connect.NextHandleFunction {
  const live = createRooms();
  const presentation = createRooms(presentationNow);
  return async (req, res, next) => {
    if (req.url?.split("?")[0] !== "/api/rooms") return next();
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")) {
        throw new Error("Send a JSON request.");
      }
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 32_768) throw new Error("Lunch details too long.");
        chunks.push(chunk);
      }
      const request = new URL(req.url!, "http://localhost").searchParams.get("demo") === "1" ? presentation : live;
      const reply = request(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      res.end(JSON.stringify("status" in reply ? reply : { ...reply, origin: lanOrigin(req.socket.localPort) }));
    } catch (error) {
      res.statusCode = 400;
      const message = error instanceof Error && error.constructor === Error ? error.message : "Invalid room request.";
      res.end(JSON.stringify({ error: message, expired: message.startsWith("Invite unavailable.") }));
    }
  };
}
