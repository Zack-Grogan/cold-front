import cors from "cors";
import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { DEFAULT_SERVER_PORT, ROOM_NAME } from "@cold-front/shared";
import { ColdFrontRoom } from "./rooms/ColdFrontRoom.js";

const PORT = Number(process.env.PORT ?? DEFAULT_SERVER_PORT);
const HOST = process.env.HOST ?? "0.0.0.0";

function parseAllowedOrigins(): string[] | true {
  const raw = process.env.CORS_ORIGINS?.trim();
  if (!raw || raw === "*") return true;
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const server = new Server({
  transport: new WebSocketTransport(),
  express: (app) => {
    const origins = parseAllowedOrigins();
    app.use(
      cors({
        origin: origins,
        credentials: false,
      })
    );

    app.get("/health", (_req, res) => {
      res.json({
        ok: true,
        game: "cold-front",
        room: ROOM_NAME,
        timestamp: new Date().toISOString(),
      });
    });
  },
});

server.define(ROOM_NAME, ColdFrontRoom);

server
  .listen(PORT, HOST)
  .then(() => {
    console.log(`[cold-front] Authoritative server listening on http://${HOST}:${PORT}`);
    console.log(`[cold-front] Room "${ROOM_NAME}" ready (max 32 players per shard)`);
  })
  .catch((err) => {
    console.error("[cold-front] Failed to start server:", err);
    process.exit(1);
  });
