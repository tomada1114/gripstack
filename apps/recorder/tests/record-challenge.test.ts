import { type ChallengeDefinition, type TestResult } from "@gripstack/content";
import { check } from "prettier";
import { describe, expect, it } from "vitest";

import {
  isSameRecording,
  recordingText,
  resultLines,
} from "../src/presenters/recording-text.ts";
import {
  recordChallenge,
  type RecordChallengeOutput,
} from "../src/use-cases/record-challenge.ts";
import { type SystemUnderTest } from "../src/use-cases/system-under-test.ts";

/** Two decisions of two options; `right` is the answer of both. */
function challengeOf(
  codeOf = (option: string): string | null => option,
): ChallengeDefinition {
  const decision = (id: string): object => ({
    id,
    answer: "right",
    options: ["wrong", "right"].map((option) => {
      const source = codeOf(`${id} ${option}`);
      return { id: option, run: source === null ? null : { name: "run.sql", source } };
    }),
  });
  return {
    id: "orders-slow",
    tests: [{ id: "read" }, { id: "search" }, { id: "both" }],
    decisions: [decision("history"), decision("item-search")],
  } as unknown as ChallengeDefinition;
}

/** A system that passes a test when the code it needs was applied in the same run. */
function fakeSystem(
  needs: Readonly<Record<string, readonly string[]>>,
): SystemUnderTest & {
  readonly applied: readonly string[][];
} {
  const applied: string[][] = [];
  return {
    applied,
    run(picks) {
      const codes = picks.map(({ code }) => code);
      applied.push(codes);
      const results = Object.entries(needs).map(
        ([test, needed]): [string, TestResult] => {
          const pass = needed.every((code) => codes.includes(code));
          return [test, { pass, measured: { rowsRead: pass ? 20 : 2_000_000 } }];
        },
      );
      return Promise.resolve(Object.fromEntries(results));
    },
  };
}

const needs = {
  read: ["history right"],
  search: ["item-search right"],
  both: ["history right", "item-search right"],
};

function record(
  system: SystemUnderTest,
  challenge = challengeOf(),
  recordedAt = "2027-01-02",
): Promise<RecordChallengeOutput> {
  return recordChallenge({
    challenge,
    system,
    source: { kind: "recorded", product: "PostgreSQL 16.16" },
    recordedAt,
  });
}

describe("recordChallenge", () => {
  it("runs the state before any pick, then every combination in the order of the lesson", async () => {
    const system = fakeSystem(needs);

    const { measured, recording } = await record(system);

    expect(system.applied).toStrictEqual([
      [],
      ["history wrong", "item-search wrong"],
      ["history wrong", "item-search right"],
      ["history right", "item-search wrong"],
      ["history right", "item-search right"],
    ]);
    expect(measured.before["read"]).toStrictEqual({
      pass: false,
      measured: { rowsRead: 2_000_000 },
    });
    expect(measured.runs[1]).toStrictEqual({
      picks: { history: "wrong", "item-search": "right" },
      tests: {
        read: { pass: false, measured: { rowsRead: 2_000_000 } },
        search: { pass: true, measured: { rowsRead: 20 } },
        both: { pass: false, measured: { rowsRead: 2_000_000 } },
      },
    });
    expect(recording.ok).toBe(true);
  });

  it("keeps what it measured when another combination than the answer passes", async () => {
    const { measured, recording } = await record(
      fakeSystem({ ...needs, read: [], both: ["item-search right"] }),
    );

    expect(measured.runs).toHaveLength(4);
    expect(recording).toMatchObject({
      ok: false,
      violations: [{ rule: "recording-answer" }, { rule: "test-never-fails" }],
    });
  });

  it("refuses an option without code before it runs anything", async () => {
    const system = fakeSystem(needs);
    const challenge = challengeOf((code) =>
      code === "item-search wrong" ? null : code,
    );

    await expect(record(system, challenge)).rejects.toMatchObject({
      code: "ERR_RECORDER_OPTION",
      message: "The lesson gives no code to run for item-search/wrong.",
    });
    expect(system.applied).toStrictEqual([]);
  });
});

describe("recordingText", () => {
  it("is formatted as the format check wants it", async () => {
    const { measured } = await record(fakeSystem(needs));

    expect(await check(recordingText(measured), { parser: "json" })).toBe(true);
  });
});

describe("isSameRecording", () => {
  it("accepts a recording of another day with the same results", async () => {
    const committed = recordingText((await record(fakeSystem(needs))).measured);
    const { measured } = await record(fakeSystem(needs), challengeOf(), "2028-02-29");

    expect(isSameRecording(committed, measured)).toBe(true);
  });

  it.each([
    ["a changed measurement", (text: string) => text.replace("2000000", "1999999")],
    ["a changed verdict", (text: string) => text.replace("false", "true")],
    ["other formatting", (text: string) => text.trimEnd()],
    ["no day", (text: string) => text.replace(/^.*recordedAt.*\n/m, "")],
    ["an empty file", () => ""],
  ])("refuses %s", async (_, edit) => {
    const { measured } = await record(fakeSystem(needs));

    expect(isSameRecording(edit(recordingText(measured)), measured)).toBe(false);
  });
});

describe("resultLines", () => {
  it("names each run by its picks, and says what every test measured", async () => {
    const lines = resultLines((await record(fakeSystem(needs))).measured);

    expect(lines).toHaveLength(5);
    expect(lines[2]).toBe(
      'wrong, right: read fail {"rowsRead":2000000}; search pass {"rowsRead":20}; both fail {"rowsRead":2000000}',
    );
  });
});
