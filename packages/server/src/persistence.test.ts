import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ShardSnapshotStore } from "./persistence.js";

describe("ShardSnapshotStore [NET-02]", () => {
  it("saves atomically with backup and recovers if primary snapshot is corrupted", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cold-front-snap-"));
    const filePath = path.join(dir, "shard-1.json");
    const store = new ShardSnapshotStore({ filePath });

    store.save({ version: 1, seed: 42, structures: ["wall-1"] });
    store.save({ version: 2, seed: 42, structures: ["wall-1", "hearth-1"] });

    expect(store.load<{ version: number; structures: string[] }>()).toEqual({
      version: 2,
      seed: 42,
      structures: ["wall-1", "hearth-1"],
    });

    // Corrupt primary file; store should fall back to .bak (version 1)
    fs.writeFileSync(filePath, "{broken json", "utf8");
    expect(store.load<{ version: number; structures: string[] }>()).toEqual({
      version: 1,
      seed: 42,
      structures: ["wall-1"],
    });

    fs.rmSync(dir, { recursive: true, force: true });
  });
});
