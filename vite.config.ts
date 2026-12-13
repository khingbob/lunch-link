import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { roomMiddleware } from "./server/rooms";

export default defineConfig({
  plugins: [react(), {
    name: "lunchlink-demo-rooms",
    configureServer(server) {
      server.middlewares.use(roomMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(roomMiddleware());
    },
  }],
});
