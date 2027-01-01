import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { DEFAULT_SERVER_PORT, ROOM_NAME } from "@cold-front/shared";
import { ColdFrontRoom } from "./rooms/ColdFrontRoom.js";

const PORT = Number(process.env.PORT ?? DEFAULT_SERVER_PORT);
const HOST = process.env.HOST ?? "0.0.0.0";

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:2567",
  "http://127.0.0.1:2567",
  "https://html-classic.itch.zone",
  "https://itch.io",
];

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST_DIR = path.resolve(__dirname, "../../client/dist");

function parseAllowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS?.trim();
  if (!raw) return DEFAULT_ALLOWED_ORIGINS;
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

    if (fs.existsSync(CLIENT_DIST_DIR)) {
      app.use(express.static(CLIENT_DIST_DIR));
    }
  },
});

server.define(ROOM_NAME, ColdFrontRoom);

server
  .listen(PORT, HOST)
  .then(() => {
    console.log(`[cold-front] Authoritative server listening on http://${HOST}:${PORT}`);
    console.log(`[cold-front] Room "${ROOM_NAME}" ready (max 32 players per shard)`);
    if (fs.existsSync(CLIENT_DIST_DIR)) {
      console.log(`[cold-front] Serving browser client from ${CLIENT_DIST_DIR}`);
    }
  })
  .catch((err) => {
    console.error("[cold-front] Failed to start server:", err);
    process.exit(1);
  });
