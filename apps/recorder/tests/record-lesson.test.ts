import { type Recording, type RecordingFile } from "@gripstack/content";
import { describe, expect, it } from "vitest";

import { outcomeLines } from "../src/presenters/outcome-lines.ts";
import {
  type DisposableSystem,
  recordLesson,
  type RecordedLessons,
  type RecordLessonOutput,
} from "../src/use-cases/record-lesson.ts";
import { challengeOf, fakeSystem, needs } from "./fake-challenge.ts";

const theme = "slow-database";

/** One lesson in memory, with what was saved for it. */
function lessonsWith(parts: Partial<RecordedLessons> = {}): RecordedLessons & {
  readonly saved: readonly Recording[];
} {
  const saved: Recording[] = [];
  return {
    saved,
    themes: () => [theme],
    challenge: () => ({ ok: true, value: challengeOf() }),
    matches: () => true,
    save: (_, recording) => {
      saved.push(recording);
    },
    ...parts,
  };
}

function disposable(system = fakeSystem(needs)): DisposableSystem & {
  readonly closed: () => number;
} {
  let closed = 0;
  return {
    run: (picks) => system.run(picks),
    close: () => {
      closed += 1;
      return Promise.resolve();
    },
    closed: () => closed,
  };
}

function record(
  lessons: RecordedLessons,
  system: DisposableSystem,
  check = false,
): Promise<RecordLessonOutput> {
  return recordLesson(
    {
      theme,
      check,
      source: { kind: "recorded", product: "PostgreSQL 16.16" },
      recordedAt: "2027-01-02",
    },
    lessons,
    () => Promise.resolve(system),
  );
}

describe("recordLesson", () => {
  it("saves what it measured, and closes the system", async () => {
    const lessons = lessonsWith();
    const system = disposable();

    const output = await record(lessons, system);

    expect(output).toMatchObject({
      outcome: "saved",
      measured: lessons.saved[0] as RecordingFile,
    });
    expect(lessons.saved[0]?.recordedAt).toBe("2027-01-02");
    expect(system.closed()).toBe(1);
    expect(outcomeLines(theme, output).at(-1)).toBe(
      "slow-database: wrote record.json.",
    );
  });

  it.each([true, false])(
    "saves nothing when it checks, and says whether the recording matches: %s",
    async (matches) => {
      const lessons = lessonsWith({ matches: () => matches });

      const output = await record(lessons, disposable(), true);

      expect(output.outcome).toBe(matches ? "same" : "different");
      expect(lessons.saved).toStrictEqual([]);
    },
  );

  it.each([true, false])(
    "saves nothing when the results break a rule, and shows both (check: %s)",
    async (check) => {
      const lessons = lessonsWith();
      const system = disposable(fakeSystem({ ...needs, both: ["history wrong"] }));

      const output = await record(lessons, system, check);

      expect(output.outcome).toBe("results-broken");
      expect(lessons.saved).toStrictEqual([]);
      expect(system.closed()).toBe(1);
      const lines = outcomeLines(theme, output);
      expect(lines[1]).toContain("before: read fail");
      expect(lines.at(-1)).toContain("[recording-answer]");
    },
  );

  it("starts no system for a challenge that breaks a rule", async () => {
    const violation = {
      at: "lesson.yaml",
      rule: "source-missing",
      found: "no file",
    } as const;
    const lessons = lessonsWith({
      challenge: () => ({ ok: false, violations: [violation] }),
    });

    const output = await recordLesson(
      {
        theme,
        check: false,
        source: { kind: "recorded", product: "PostgreSQL 16.16" },
        recordedAt: "2027-01-02",
      },
      lessons,
      () => Promise.reject(new Error("A system was started.")),
    );

    expect(outcomeLines(theme, output)).toStrictEqual([
      "slow-database: the challenge breaks the rules of a lesson. Nothing was run.",
      "  lesson.yaml: no file [source-missing]",
    ]);
  });

  it("closes the system when a run stops", async () => {
    const system: DisposableSystem & { readonly closed: () => number } = {
      ...disposable(),
      run: () => Promise.reject(new Error("The server went away.")),
    };

    await expect(record(lessonsWith(), system)).rejects.toThrow(
      "The server went away.",
    );
    expect(system.closed()).toBe(1);
  });
});
