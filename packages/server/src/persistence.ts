// [NET-02] Server-side JSON snapshot persistence (periodic atomic save + .bak backup + restart recovery)

import fs from "node:fs";
import path from "node:path";

export const DEFAULT_SNAPSHOT_INTERVAL_MS = 45_000;

export interface ShardSnapshotStoreOptions {
  filePath: string;
}

export class ShardSnapshotStore {
  readonly filePath: string;
  readonly backupPath: string;
  readonly tempPath: string;

  constructor(options: ShardSnapshotStoreOptions) {
    this.filePath = path.resolve(options.filePath);
    this.backupPath = `${this.filePath}.bak`;
    this.tempPath = `${this.filePath}.tmp`;
  }

  save<T>(snapshot: T): void {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });

    const serialized = JSON.stringify(snapshot, null, 2);
    fs.writeFileSync(this.tempPath, serialized, "utf8");

    if (fs.existsSync(this.filePath)) {
      fs.copyFileSync(this.filePath, this.backupPath);
    }

    fs.renameSync(this.tempPath, this.filePath);
  }

  load<T>(): T | null {
    for (const candidate of [this.filePath, this.backupPath]) {
      if (!fs.existsSync(candidate)) continue;
      try {
        const raw = fs.readFileSync(candidate, "utf8");
        return JSON.parse(raw) as T;
      } catch {
        // Fall through to backup file if primary snapshot was corrupted
      }
    }
    return null;
  }
}
