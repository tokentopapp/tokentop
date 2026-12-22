import { Database } from "bun:sqlite";
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { applyMigrations } from "./migrations/index.ts";

let db: Database;

mock.module("./db.ts", () => ({
  isDatabaseInitialized: () => true,
  getDatabase: () => db,
}));

const { pruneOldData } = await import("./retention.ts");

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 0, 31);

function addSession(id: number): void {
  db.prepare(
    `INSERT INTO agent_sessions (id, agent_id, session_id, first_seen_at, last_seen_at)
     VALUES (?, 'claude-code', ?, 0, 0)`,
  ).run(id, `s${id}`);
}

function addSnapshot(sessionId: number, daysAgo: number): number {
  const { lastInsertRowid } = db
    .prepare("INSERT INTO agent_session_snapshots (timestamp, agent_session_id) VALUES (?, ?)")
    .run(NOW - daysAgo * DAY_MS, sessionId);
  db.prepare(
    `INSERT INTO agent_session_stream_snapshots (agent_session_snapshot_id, provider, model)
     VALUES (?, 'anthropic', 'claude-sonnet-4')`,
  ).run(lastInsertRowid);
  return Number(lastInsertRowid);
}

beforeEach(() => {
  db = new Database(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  applyMigrations(db);
});

describe("pruneOldData", () => {
  test("keeps the latest snapshot of a session that has been idle past the retention window", () => {
    addSession(1);
    addSnapshot(1, 20);
    const latestOfIdle = addSnapshot(1, 10);
    addSession(2);
    addSnapshot(2, 10);
    const recentOfActive = [addSnapshot(2, 3), addSnapshot(2, 1)];

    expect(pruneOldData(NOW).agentSessionSnapshots).toBe(2);

    const kept = db.prepare("SELECT id FROM agent_session_snapshots ORDER BY id").values().flat();
    expect(kept).toEqual([latestOfIdle, ...recentOfActive]);

    const keptStreams = db
      .prepare(
        "SELECT agent_session_snapshot_id FROM agent_session_stream_snapshots ORDER BY agent_session_snapshot_id",
      )
      .values()
      .flat();
    expect(keptStreams).toEqual(kept);
  });
});
