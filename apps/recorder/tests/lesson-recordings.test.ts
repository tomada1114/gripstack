import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { type Recording } from "@gripstack/content";
import { describe, expect, it } from "vitest";

import { createLessonRecordings } from "../src/gateways/lesson-recordings.ts";
import { lessonsToRecord } from "./lesson-copy.ts";

const theme = "slow-database";

// Only the gateway's own work is looked at here, so the recording holds no runs.
const recording = {
  source: { kind: "recorded", product: "PostgreSQL 16.16" },
  recordedAt: "2027-01-02",
  before: { "few-orders": { pass: false, measured: { rowsRead: 2_000_000 } } },
  runs: [],
} as unknown as Recording;

describe("createLessonRecordings", () => {
  it("finds a theme once its recording is saved, and matches it on another day", () => {
    const lessons = createLessonRecordings(lessonsToRecord());
    expect(lessons.themes()).toStrictEqual([]);
    expect(lessons.matches(theme, recording)).toBe(false);

    lessons.save(theme, recording);

    expect(lessons.themes()).toStrictEqual([theme]);
    expect(lessons.matches(theme, { ...recording, recordedAt: "2028-02-29" })).toBe(
      true,
    );
  });

  it("does not match a recording that was edited by hand", () => {
    const root = lessonsToRecord();
    const lessons = createLessonRecordings(root);
    lessons.save(theme, recording);
    const file = path.join(root, theme, "record.json");
    writeFileSync(file, readFileSync(file, "utf8").replace("2000000", "20"));

    expect(lessons.matches(theme, recording)).toBe(false);
  });

  it("reads the challenge with the code of its options", () => {
    const challenge = createLessonRecordings(lessonsToRecord()).challenge(theme);

    expect(challenge).toMatchObject({ ok: true });
  });
});
