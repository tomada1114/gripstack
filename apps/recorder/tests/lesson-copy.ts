import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { onTestFinished } from "vitest";

/** The sample lesson that `packages/content` is tested with. */
const SAMPLE = path.join(
  import.meta.dirname,
  "../../../packages/content/tests/lessons/slow-database",
);

/** A `lessons/` folder that is gone after the test. */
export function emptyLessons(): string {
  const lessons = mkdtempSync(path.join(tmpdir(), "gripstack-recorder-"));
  onTestFinished(() => {
    rmSync(lessons, { recursive: true, force: true });
  });
  return lessons;
}

/** The sample as its writer has it before recording: no texts and no `record.json`. */
export function lessonsToRecord(): string {
  const lessons = emptyLessons();
  for (const part of ["lesson.yaml", "code"]) {
    cpSync(path.join(SAMPLE, part), path.join(lessons, "slow-database", part), {
      recursive: true,
    });
  }
  return lessons;
}
