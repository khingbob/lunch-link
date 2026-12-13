import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { conciergeMiddleware } from "./server/concierge";
import { roomMiddleware } from "./server/rooms";

export default defineConfig({
  plugins: [react(), {
    name: "lunchlink-demo-rooms",
    configureServer(server) {
      server.middlewares.use(conciergeMiddleware());
      server.middlewares.use(roomMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(conciergeMiddleware());
      server.middlewares.use(roomMiddleware());
    },
  }],
});
