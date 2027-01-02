import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { describe, expect, it } from "vitest";

import { runCommand } from "../src/run-command.ts";
import { lessonsToRecord } from "./lesson-copy.ts";

const server = process.env["RECORDER_TEST_SERVER"];

const passes = (rowsRead: number): object => ({ pass: true, measured: { rowsRead } });
const fails = (rowsRead: number): object => ({ pass: false, measured: { rowsRead } });

// The test records a whole challenge twice, which took 104 seconds on 4 cores on
// 2027-01-02. A CI runner can be slower, and is still well inside this.
const TIMEOUT = 360_000;

describe("recording slow-database on PostgreSQL", () => {
  it(
    "writes what the requirements say, and measures the same when run again",
    async () => {
      if (server === undefined) {
        throw new Error("RECORDER_TEST_SERVER names no server.");
      }
      const lessons = lessonsToRecord();
      const command = { server, theme: "slow-database" };
      const print = (): void => undefined;

      const written = await runCommand(
        { ...command, check: false },
        { lessons, today: "2027-01-02", print },
      );

      expect(written).toBe(true);
      const file = path.join(lessons, "slow-database", "record.json");
      // The rows are the table in the requirements document.
      const btree = fails(2_000_000);
      const trigram = passes(17);
      const user = { "few-orders": passes(52), "many-orders": fails(100_000) };
      const created = { "few-orders": fails(934_992), "many-orders": passes(381) };
      const userCreated = { "few-orders": passes(20), "many-orders": passes(20) };
      const run = (
        history: string,
        itemSearch: string,
        tests: Readonly<Record<string, object>>,
      ): object => ({ picks: { history, "item-search": itemSearch }, tests });
      expect(JSON.parse(readFileSync(file, "utf8"))).toStrictEqual({
        source: { kind: "recorded", product: "PostgreSQL 16.16" },
        recordedAt: "2027-01-02",
        before: {
          "few-orders": fails(2_000_000),
          "many-orders": fails(2_000_000),
          "partial-item": fails(2_000_000),
        },
        runs: [
          run("user", "btree", { ...user, "partial-item": btree }),
          run("user", "trigram", { ...user, "partial-item": trigram }),
          run("created", "btree", { ...created, "partial-item": btree }),
          run("created", "trigram", { ...created, "partial-item": trigram }),
          run("user-created", "btree", { ...userCreated, "partial-item": btree }),
          run("user-created", "trigram", { ...userCreated, "partial-item": trigram }),
        ],
      });

      const same = await runCommand(
        { ...command, check: true },
        { lessons, today: "2027-01-03", print },
      );

      expect(same).toBe(true);
    },
    TIMEOUT,
  );
});
