import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { runCommand } from "../src/run-command.ts";
import { emptyLessons, lessonsToRecord } from "./lesson-copy.ts";

// Nothing listens there, so a test that reached for a server would fail.
const server = "postgres://postgres@127.0.0.1:1/postgres";

function surroundings(lessons: string): {
  lessons: string;
  today: string;
  lines: string[];
  print: (line: string) => void;
} {
  const lines: string[] = [];
  return { lessons, today: "2027-01-02", lines, print: (line) => lines.push(line) };
}

describe("runCommand, before it needs a server", () => {
  it.each([
    ["no lesson is recorded yet", lessonsToRecord],
    ["there is no lesson at all", emptyLessons],
    ["there is no lessons folder", () => path.join(emptyLessons(), "missing")],
  ])("has nothing to check when %s, and says so", async (_, lessons) => {
    const world = surroundings(lessons());

    expect(await runCommand({ check: true, server, theme: undefined }, world)).toBe(
      true,
    );
    expect(world.lines).toStrictEqual(["No lesson has a recording to check."]);
  });

  it("refuses a recorded theme it has no setup for, and does not pass over it", async () => {
    const lessons = emptyLessons();
    mkdirSync(path.join(lessons, "same-seat"));
    writeFileSync(path.join(lessons, "same-seat", "record.json"), "{}\n");

    await expect(
      runCommand({ check: true, server, theme: undefined }, surroundings(lessons)),
    ).rejects.toMatchObject({ code: "ERR_RECORDER_USAGE" });
  });

  it("names what is wrong with a challenge it cannot read", async () => {
    const lessons = lessonsToRecord();
    rmSync(path.join(lessons, "slow-database/code/trigram.sql"));
    const world = surroundings(lessons);

    expect(
      await runCommand({ check: false, server, theme: "slow-database" }, world),
    ).toBe(false);
    expect(world.lines.join("\n")).toContain("trigram.sql");
  });
});
