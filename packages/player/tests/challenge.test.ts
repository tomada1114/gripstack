import { type RecordingJson } from "@gripstack/contract";
import { describe, expect, it } from "vitest";

import {
  advance,
  canRun,
  currentStep,
  isDone,
  type LessonEvent,
  type LessonState,
  startLesson,
} from "../src/index.ts";
import { lesson, recording, text } from "./sample-lesson.ts";

const CHALLENGE = 4;

const run: LessonEvent = { type: "run" };
const again: LessonEvent = { type: "solve-again" };
const requested: LessonEvent = { type: "recording-requested" };
const failed: LessonEvent = { type: "recording-failed" };

function loaded(file: RecordingJson = recording): LessonEvent {
  return { type: "recording-loaded", recording: file };
}

function decide(decision: string, option: string): LessonEvent {
  return { type: "decide", decision, option };
}

/** Both decisions of the sample. */
function choose(history: string, search: string): readonly LessonEvent[] {
  return [decide("history", history), decide("item-search", search)];
}

function play(from: LessonState, ...events: readonly LessonEvent[]): LessonState {
  return events.reduce(advance, from);
}

/** The challenge, open, before its recording has arrived. */
const opened = play(startLesson(lesson), { type: "open", position: CHALLENGE });
/** The same with the recording. */
const ready = play(opened, loaded());

function challengeOf(state: LessonState) {
  const step = state.steps[CHALLENGE];
  if (step?.kind !== "challenge") {
    throw new TypeError("the sample ends in a challenge");
  }
  return step;
}

/** What every test shows: whether it passes, and the reason if there is one. */
function testsOf(state: LessonState) {
  return Object.fromEntries(
    challengeOf(state).tests.map(({ id, pass, reason }) => [
      id,
      reason === null ? pass : reason.map(({ value }) => value).join(""),
    ]),
  );
}

describe("a challenge before its first run", () => {
  it("shows the system as it is now, without a reason", () => {
    expect(testsOf(ready)).toStrictEqual({
      "few-orders": false,
      "many-orders": false,
      "partial-item": false,
    });
    expect(challengeOf(ready)).toMatchObject({ runs: 0, reasonsShown: false });
  });

  it("names its tests before the recording has said anything about them", () => {
    expect(challengeOf(opened).tests).toMatchObject([
      { id: "few-orders", text: text("A member with few orders"), pass: null },
      { id: "many-orders", pass: null },
      { id: "partial-item", pass: null },
    ]);
  });

  it("cannot be run until every decision has a pick", () => {
    const half = play(ready, decide("history", "user"));

    expect(canRun(challengeOf(ready))).toBe(false);
    expect(canRun(challengeOf(half))).toBe(false);
    expect(advance(half, run)).toBe(half);
    expect(canRun(challengeOf(play(half, decide("item-search", "btree"))))).toBe(true);
  });
});

describe("a run", () => {
  it.each([
    ["user", "btree", { few: true, many: false, partial: false }],
    ["user", "trigram", { few: true, many: false, partial: true }],
    ["created", "btree", { few: false, many: true, partial: false }],
    ["created", "trigram", { few: false, many: true, partial: true }],
    ["user-created", "btree", { few: true, many: true, partial: false }],
    ["user-created", "trigram", { few: true, many: true, partial: true }],
  ])("of %s and %s ends as it was recorded", (history, search, expected) => {
    const state = play(ready, ...choose(history, search), run);

    expect(testsOf(state)).toStrictEqual({
      "few-orders": expected.few,
      "many-orders": expected.many,
      "partial-item": expected.partial,
    });
    expect(challengeOf(state).runs).toBe(1);
    expect(isDone(challengeOf(state))).toBe(
      history === "user-created" && search === "trigram",
    );
  });

  it("gives no reason when the first one fails, and the reasons from the second", () => {
    const first = play(ready, ...choose("user", "btree"), run);
    const second = play(first, decide("history", "user-created"), run);

    expect(testsOf(first)).toStrictEqual({
      "few-orders": true,
      "many-orders": false,
      "partial-item": false,
    });
    expect(challengeOf(first).reasonsShown).toBe(false);
    expect(testsOf(second)).toStrictEqual({
      "few-orders": true,
      "many-orders": true,
      "partial-item": "It sorts from the first character.",
    });
    expect(challengeOf(second)).toMatchObject({ runs: 2, reasonsShown: true });
  });

  it("explains every test it fails", () => {
    const state = play(ready, ...choose("created", "btree"), run, run);

    expect(testsOf(state)).toStrictEqual({
      "few-orders": "It walks everyone's orders.",
      "many-orders": true,
      "partial-item": "It sorts from the first character.",
    });
  });

  it("says one reason for a test that two picks fail, that of the first decision", () => {
    const { finish } = lesson;
    if (finish.kind !== "challenge") {
      throw new TypeError("the sample ends in a challenge");
    }
    const decisions = finish.challenge.decisions.map((decision) => ({
      ...decision,
      options: decision.options.map((option) => ({
        ...option,
        reasons: { ...option.reasons, "many-orders": text(`${option.id} is slow`) },
      })),
    }));
    const state = play(
      startLesson({
        ...lesson,
        finish: { kind: "challenge", challenge: { ...finish.challenge, decisions } },
      }),
      { type: "open", position: CHALLENGE },
      loaded(),
      ...choose("user", "btree"),
      run,
      run,
    );

    expect(testsOf(state)).toMatchObject({ "many-orders": "user is slow" });
  });

  it("clears the challenge on the run that passes every test", () => {
    const state = play(
      ready,
      ...choose("user", "btree"),
      run,
      decide("history", "user-created"),
      run,
      decide("item-search", "trigram"),
      run,
    );

    expect(isDone(currentStep(state))).toBe(true);
    expect(challengeOf(state)).toMatchObject({
      runs: 3,
      cleared: true,
      reasonsShown: true,
    });
  });

  it("leaves no trace of a reason when the first two are enough", () => {
    const state = play(
      ready,
      ...choose("user-created", "btree"),
      run,
      decide("item-search", "trigram"),
      run,
    );

    expect(challengeOf(state)).toMatchObject({
      runs: 2,
      cleared: true,
      reasonsShown: false,
    });
  });

  it("keeps its result while the reader picks again", () => {
    const first = play(ready, ...choose("user", "btree"), run);
    const changed = play(first, ...choose("user-created", "trigram"));

    expect(challengeOf(changed).tests).toStrictEqual(challengeOf(first).tests);
    expect(challengeOf(changed)).toMatchObject({
      runs: 1,
      picks: { history: "user-created", "item-search": "trigram" },
    });
  });

  it("is still there when the reader comes back from another step", () => {
    const state = play(ready, ...choose("user", "btree"), run);

    expect(
      play(state, { type: "open", position: 0 }, { type: "open", position: CHALLENGE }),
    ).toStrictEqual(state);
  });
});

describe("solving it again", () => {
  const cleared = play(
    ready,
    ...choose("user", "btree"),
    run,
    run,
    ...choose("user-created", "trigram"),
    run,
  );

  it("starts from the state before the first run", () => {
    const state = play(cleared, again);

    expect(testsOf(state)).toStrictEqual(testsOf(ready));
    expect(challengeOf(state)).toMatchObject({ runs: 0, picks: {}, cleared: false });
  });

  it("counts from run 1, without reasons on the first", () => {
    const state = play(cleared, again, ...choose("user", "btree"), run);

    expect(testsOf(state)).toMatchObject({ "many-orders": false });
    expect(challengeOf(state).runs).toBe(1);
  });

  it("is an attempt of its own, which can do without the reasons", () => {
    const state = play(cleared, again, ...choose("user-created", "trigram"), run);

    expect(challengeOf(cleared).reasonsShown).toBe(true);
    expect(challengeOf(state)).toMatchObject({ cleared: true, reasonsShown: false });
  });
});

describe("a recording that is not there", () => {
  const asked = play(opened, ...choose("user", "btree"), run);

  it("makes the run wait, which counts as no run", () => {
    expect(challengeOf(asked)).toMatchObject({
      waiting: true,
      recording: { status: "loading" },
      runs: 0,
    });
    expect(canRun(challengeOf(asked))).toBe(false);
  });

  it("finishes the run that waited as soon as it arrives", () => {
    const state = play(asked, loaded());

    expect(testsOf(state)).toMatchObject({ "few-orders": true, "many-orders": false });
    expect(challengeOf(state)).toMatchObject({ waiting: false, runs: 1 });
  });

  it("runs what is picked when it arrives, if the reader picked again meanwhile", () => {
    const state = play(asked, decide("history", "created"), loaded());

    expect(testsOf(state)).toMatchObject({ "few-orders": false, "many-orders": true });
    expect(challengeOf(state).runs).toBe(1);
  });

  it("can fail and be asked for again, with the picks kept", () => {
    const lost = play(asked, failed);
    const retried = play(lost, requested);

    expect(challengeOf(lost)).toMatchObject({
      waiting: true,
      recording: { status: "failed" },
      runs: 0,
      picks: { history: "user", "item-search": "btree" },
    });
    expect(challengeOf(retried).recording).toStrictEqual({ status: "loading" });
    expect(challengeOf(play(retried, loaded())).runs).toBe(1);
  });

  it("makes a run wait that is asked for after it failed", () => {
    const state = play(opened, failed, ...choose("user", "btree"), run);

    expect(challengeOf(state)).toMatchObject({
      waiting: true,
      recording: { status: "failed" },
      runs: 0,
    });
  });

  it("may arrive, or not, while the reader is at another step", () => {
    const start = startLesson(lesson);

    expect(testsOf(play(start, loaded()))).toMatchObject({ "few-orders": false });
    expect(challengeOf(play(start, failed)).recording.status).toBe("failed");
    expect(play(start, loaded()).position).toBe(0);
  });

  // The page and the recording are two files, so a page that stayed open over a release
  // can meet a recording of another version of the challenge.
  it.each<[string, RecordingJson]>([
    ["the combination", { ...recording, runs: [] }],
    [
      "a test of the run",
      { ...recording, runs: recording.runs.map((old) => ({ ...old, tests: {} })) },
    ],
    [
      "the combination as it has it, one decision short",
      {
        ...recording,
        runs: recording.runs.map((old) => ({
          ...old,
          picks: { ...old.picks, cache: "none" },
        })),
      },
    ],
    ["a test before the first run", { ...recording, before: {} }],
  ])("counts as failed when it does not know %s", (_, old) => {
    const state = play(opened, loaded(old), ...choose("user", "btree"), run);

    expect(challengeOf(state)).toMatchObject({
      waiting: true,
      recording: { status: "failed" },
      runs: 0,
    });
    expect(challengeOf(play(state, requested, loaded())).runs).toBe(1);
  });
});

describe("a recording that knows only some of the combinations", () => {
  it("keeps the last result, however often it arrives", () => {
    const old = { ...recording, runs: recording.runs.slice(0, 1) };
    const first = play(opened, loaded(old), ...choose("user", "btree"), run);
    const state = play(
      first,
      decide("history", "created"),
      run,
      requested,
      loaded(old),
    );

    expect(challengeOf(state).tests).toStrictEqual(challengeOf(first).tests);
    expect(challengeOf(state)).toMatchObject({
      waiting: true,
      recording: { status: "failed" },
      runs: 1,
    });
  });
});

describe("an event that does not fit a challenge", () => {
  const cleared = play(ready, ...choose("user-created", "trigram"), run);
  const waiting = play(opened, ...choose("user", "btree"), run);

  it.each<[string, LessonState, LessonEvent]>([
    ["a decision on a slide", startLesson(lesson), decide("history", "user")],
    ["a run on a slide", startLesson(lesson), run],
    ["solving a slide again", startLesson(lesson), again],
    ["an unknown decision", ready, decide("nothing", "user")],
    ["an option of another decision", ready, decide("history", "trigram")],
    [
      "the pick that is made",
      play(ready, decide("history", "user")),
      decide("history", "user"),
    ],
    ["next before it is cleared", ready, { type: "next" }],
    ["solving again what is not cleared", ready, again],
    ["a decision once it is cleared", cleared, decide("history", "user")],
    ["a run once it is cleared", cleared, run],
    ["a second run while one waits", waiting, run],
    ["a second recording", ready, loaded()],
    [
      "the recording of another challenge",
      opened,
      loaded({ ...recording, itemId: "other" }),
    ],
    ["a failure after the recording arrived", ready, failed],
    ["asking for a recording that is loading", opened, requested],
    ["asking for a recording that is there", ready, requested],
  ])("changes nothing: %s", (_, state, event) => {
    expect(advance(state, event)).toBe(state);
  });
});
