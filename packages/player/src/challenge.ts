import { type ChallengeJson, type RecordingJson } from "@gripstack/contract";

import { outcomesOf, reasonFor, type TestOutcome } from "./test-outcome.ts";

/** The recording, which a client fetches after the lesson. */
export type RecordingState =
  | { readonly status: "loading" }
  | { readonly status: "failed" }
  | { readonly status: "ready"; readonly file: RecordingJson };

/**
 * The challenge, and what the reader has decided and run.
 *
 * @remarks
 * The result of a run is here at once. Showing one test after another, and the moment
 * before "cleared", are for the screen to do.
 */
export interface ChallengeStep {
  readonly kind: "challenge";
  readonly part: "finish";
  readonly challenge: ChallengeJson;
  readonly recording: RecordingState;
  /** The option picked for each decision, by the ID of the decision. */
  readonly picks: Readonly<Record<string, string>>;
  /** The results of the last run, or of the system as it is now before the first. */
  readonly tests: readonly TestOutcome[];
  /** How often the tests have run since the start, or since solving it again. */
  readonly runs: number;
  /** A run was asked for and waits for the recording. It is not in `runs` yet. */
  readonly waiting: boolean;
  /** The last run passed every test. */
  readonly cleared: boolean;
  /**
   * A reason was shown, which no later run takes back. Solving it again is another
   * attempt and starts without.
   */
  readonly reasonsShown: boolean;
}

export type ChallengeEvent =
  | { readonly type: "decide"; readonly decision: string; readonly option: string }
  | { readonly type: "run" }
  /** Start over after it was cleared. */
  | { readonly type: "solve-again" };

export type RecordingEvent =
  /** It is fetched once more after it failed. */
  | { readonly type: "recording-requested" }
  | { readonly type: "recording-failed" }
  | { readonly type: "recording-loaded"; readonly recording: RecordingJson };

/** The failed run from which on the reasons are shown. */
const FIRST_RUN_WITH_REASONS = 2;

export function startChallenge(challenge: ChallengeJson): ChallengeStep {
  return {
    kind: "challenge",
    part: "finish",
    challenge,
    recording: { status: "loading" },
    picks: {},
    tests: challenge.tests.map((test) => ({ ...test, pass: null, reason: null })),
    runs: 0,
    waiting: false,
    cleared: false,
    reasonsShown: false,
  };
}

/**
 * Run the tests against a recording that is there.
 *
 * @remarks
 * A recording that does not know the combination belongs to another version of the
 * challenge, so the run waits for another one as if this one had not arrived.
 */
function runWith(step: ChallengeStep, file: RecordingJson): ChallengeStep {
  const { challenge, picks } = step;
  const { decisions } = challenge;
  // A run with a decision more would fit by the others alone, with any result.
  const recorded = file.runs.find(
    (run) =>
      Object.keys(run.picks).length === decisions.length &&
      decisions.every(({ id }) => run.picks[id] === picks[id]),
  );
  const tests = outcomesOf(challenge, recorded?.tests);
  if (tests === undefined) {
    return { ...step, recording: { status: "failed" }, waiting: true };
  }
  const runs = step.runs + 1;
  const cleared = tests.every(({ pass }) => pass);
  const explains = !cleared && runs >= FIRST_RUN_WITH_REASONS;
  return {
    ...step,
    tests: explains
      ? tests.map((test) => ({
          ...test,
          reason: test.pass === true ? null : reasonFor(challenge, picks, test.id),
        }))
      : tests,
    runs,
    waiting: false,
    cleared,
    reasonsShown: step.reasonsShown || explains,
  };
}

/** Whether the tests can be run: every decision has a pick, and no run waits. */
export function canRun({ challenge, picks, cleared, waiting }: ChallengeStep): boolean {
  return (
    !cleared &&
    !waiting &&
    challenge.decisions.every(({ id }) => picks[id] !== undefined)
  );
}

function decide(step: ChallengeStep, decision: string, option: string): ChallengeStep {
  const isOffered = step.challenge.decisions.some(
    ({ id, options }) => id === decision && options.some((one) => one.id === option),
  );
  return step.cleared || !isOffered || step.picks[decision] === option
    ? step
    : { ...step, picks: { ...step.picks, [decision]: option } };
}

/** Put the recording in, and show the system as it is now until the first run. */
function receive(step: ChallengeStep, file: RecordingJson): ChallengeStep {
  const before = outcomesOf(step.challenge, file.before);
  if (before === undefined) {
    return { ...step, recording: { status: "failed" } };
  }
  const ready: ChallengeStep = {
    ...step,
    recording: { status: "ready", file },
    tests: step.runs === 0 ? before : step.tests,
  };
  return ready.waiting ? runWith(ready, file) : ready;
}

export function changeChallenge(
  step: ChallengeStep,
  event: ChallengeEvent,
): ChallengeStep {
  switch (event.type) {
    case "decide":
      return decide(step, event.decision, event.option);
    case "run":
      if (!canRun(step)) {
        return step;
      }
      return step.recording.status === "ready"
        ? runWith(step, step.recording.file)
        : { ...step, waiting: true };
    case "solve-again":
      return step.cleared && step.recording.status === "ready"
        ? receive(startChallenge(step.challenge), step.recording.file)
        : step;
  }
}

export function changeRecording(
  step: ChallengeStep,
  event: RecordingEvent,
): ChallengeStep {
  const { status } = step.recording;
  switch (event.type) {
    case "recording-requested":
      return status === "failed" ? { ...step, recording: { status: "loading" } } : step;
    case "recording-failed":
      return status === "loading" ? { ...step, recording: { status: "failed" } } : step;
    case "recording-loaded":
      return status !== "ready" && event.recording.itemId === step.challenge.itemId
        ? receive(step, event.recording)
        : step;
  }
}
