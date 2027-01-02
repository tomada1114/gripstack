import { type Branded, type Checked, checked, type Violation } from "./checked.ts";
import {
  answerOf,
  type ChallengeDefinition,
  combinationsOf,
  namePicks,
} from "./challenge-definition.ts";

/** The result of one test in one run. */
export interface TestResult {
  readonly pass: boolean;
  /** What was measured to decide it. For whoever checks the recording; not published. */
  readonly measured?: Readonly<Record<string, unknown>>;
}

/** The results of every test, by the ID of the test. */
export type TestResults = Readonly<Record<string, TestResult>>;

export interface Run {
  readonly picks: Readonly<Record<string, string>>;
  readonly tests: TestResults;
}

/** The content of a `record.json`. */
export interface RecordingFile {
  readonly source: {
    readonly kind: "recorded" | "re-enacted";
    readonly product: string;
  };
  /** The day of the recording, `YYYY-MM-DD`. */
  readonly recordedAt: string;
  /** The results in the state the reader starts from. */
  readonly before: TestResults;
  readonly runs: readonly Run[];
}

/** The evidence of a challenge: complete, and in favour of its one answer. */
export type Recording = Branded<RecordingFile, "Recording">;

/** The tests that a run does not pass. */
export function failedTests(tests: TestResults): readonly string[] {
  return Object.keys(tests).filter((id) => tests[id]?.pass === false);
}

function combinationViolations(
  definition: ChallengeDefinition,
  runs: readonly Run[],
  at: string,
): readonly Violation[] {
  const rule = "recording-combinations";
  const decisions = definition.decisions.length;
  const expected = combinationsOf(definition).map((picks) =>
    namePicks(definition, picks),
  );
  const recorded = runs.map(({ picks }) =>
    Object.keys(picks).length === decisions
      ? namePicks(definition, picks)
      : `${namePicks(definition, picks)}, and a decision the lesson does not have`,
  );
  return [
    ...expected
      .filter((name) => !recorded.includes(name))
      .map((name) => ({ rule, at, found: `no run of ${name}` }) as const),
    ...recorded
      .filter((name) => !expected.includes(name))
      .map((name) => ({ rule, at, found: `a run of ${name}` }) as const),
    ...recorded
      .filter((name, index) => recorded.indexOf(name) !== index)
      .map((name) => ({ rule, at, found: `a second run of ${name}` }) as const),
  ];
}

function testViolations(
  definition: ChallengeDefinition,
  file: RecordingFile,
  at: string,
): readonly Violation[] {
  const ids = definition.tests.map(({ id }): string => id);
  const places = [
    { where: "before", tests: file.before },
    ...file.runs.map(({ picks, tests }) => ({
      where: namePicks(definition, picks),
      tests,
    })),
  ];
  return places.flatMap(({ where, tests }) => [
    ...ids
      .filter((id) => !Object.hasOwn(tests, id))
      .map((id) => ({
        rule: "recording-tests" as const,
        at: `${at}/${where}`,
        found: `no result of ${id}`,
      })),
    ...Object.keys(tests)
      .filter((id) => !ids.includes(id))
      .map((id) => ({
        rule: "recording-tests" as const,
        at: `${at}/${where}`,
        found: `a result of ${id}, which is no test of the lesson`,
      })),
  ]);
}

/**
 * Exactly one combination passes every test, and it is the lesson's answer.
 *
 * @remarks
 * This also holds the rule that any one change of the answer fails a test: a changed
 * combination that passed would be a second one.
 */
function answerViolations(
  definition: ChallengeDefinition,
  runs: readonly Run[],
  at: string,
): readonly Violation[] {
  const passing = runs
    .filter(({ tests }) => failedTests(tests).length === 0)
    .map(({ picks }) => namePicks(definition, picks));
  const answer = namePicks(definition, answerOf(definition));
  if (passing.length === 1 && passing[0] === answer) {
    return [];
  }
  const count =
    passing.length === 1
      ? "1 combination passes"
      : `${String(passing.length)} combinations pass`;
  const which = passing.length === 0 ? "" : `: ${passing.join("; ")}`;
  return [
    {
      rule: "recording-answer",
      at,
      found: `${count}${which}. The answer is ${answer}`,
    },
  ];
}

function isDay(value: string): boolean {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : null;
  return (
    day !== null && !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value)
  );
}

/** Check a recording against the challenge it was made for. */
export function createRecording(
  definition: ChallengeDefinition,
  file: RecordingFile,
): Checked<Recording> {
  const at = `challenge/${definition.id}/recording`;
  const incomplete = [
    ...combinationViolations(definition, file.runs, at),
    ...testViolations(definition, file, at),
  ];
  const neverFails = definition.tests
    .filter(({ id }) => file.runs.every(({ tests }) => tests[id]?.pass !== false))
    .map(({ id }) => ({
      rule: "test-never-fails" as const,
      at: `challenge/${definition.id}/test/${id}`,
      found: "every combination passes it",
    }));
  return checked(file as Recording, [
    ...(isDay(file.recordedAt)
      ? []
      : [{ rule: "recording-date" as const, at, found: file.recordedAt }]),
    // What an incomplete recording says about the answer is not worth reading.
    ...(incomplete.length > 0
      ? incomplete
      : [...answerViolations(definition, file.runs, at), ...neverFails]),
  ]);
}
