import {
  boolean,
  byName,
  list,
  object,
  oneOf,
  parse,
  type Parsed,
  string,
} from "./decode.ts";

/** How the results came about. */
export interface RecordingSourceJson {
  /** `re-enacted` when something had to be replaced by a local stand-in. */
  readonly kind: "recorded" | "re-enacted";
  /** What was run, with its version, such as `PostgreSQL 16.16`. */
  readonly product: string;
}

export interface TestResultJson {
  readonly pass: boolean;
}

export interface RunJson {
  /** The picked option of every decision, by the ID of the decision. */
  readonly picks: Readonly<Record<string, string>>;
  /** The result of every test, by the ID of the test. */
  readonly tests: Readonly<Record<string, TestResultJson>>;
}

/**
 * The results of one challenge, the same in every display language.
 *
 * @remarks
 * What was measured to reach a result is not published, so that no screen can show it.
 */
export interface RecordingJson {
  readonly itemId: string;
  readonly source: RecordingSourceJson;
  /** The day of the recording, `YYYY-MM-DD`. */
  readonly recordedAt: string;
  /** The results before the reader has picked anything. */
  readonly before: Readonly<Record<string, TestResultJson>>;
  /** One run for each combination of the options. */
  readonly runs: readonly RunJson[];
}

const results = byName(object<TestResultJson>({ pass: boolean }));

const recording = object<RecordingJson>({
  itemId: string,
  source: object<RecordingSourceJson>({
    kind: oneOf("recorded", "re-enacted"),
    product: string,
  }),
  recordedAt: string,
  before: results,
  runs: list(object<RunJson>({ picks: byName(string), tests: results })),
});

/** Check the JSON of one recording. */
export function parseRecording(value: unknown): Parsed<RecordingJson> {
  return parse(recording, value);
}
