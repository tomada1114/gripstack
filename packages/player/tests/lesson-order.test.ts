import { type LessonJson } from "@gripstack/contract";
import { describe, expect, it } from "vitest";

import {
  advance,
  currentStep,
  isDone,
  type LessonEvent,
  type LessonState,
  startLesson,
} from "../src/index.ts";
import { lesson, practiceLesson, text } from "./sample-lesson.ts";

const next: LessonEvent = { type: "next" };

function pick(option: string): LessonEvent {
  return { type: "pick", option };
}

function open(position: number): LessonEvent {
  return { type: "open", position };
}

function play(
  from: LessonJson | LessonState,
  ...events: readonly LessonEvent[]
): LessonState {
  return events.reduce(advance, "steps" in from ? from : startLesson(from));
}

/** The current step, which the test knows to be a question. */
function questionOf(state: LessonState) {
  const step = currentStep(state);
  if (step.kind !== "question") {
    throw new TypeError(`on a ${step.kind}`);
  }
  return step;
}

/** What tells one step from another, without what was done there. */
function nameOf(state: LessonState): string {
  const step = currentStep(state);
  switch (step.kind) {
    case "slide":
      return `${step.part}: ${step.slide.id}`;
    case "question":
      return `${step.part}: ${step.question.itemId}`;
    case "challenge":
      return `${step.part}: ${step.challenge.itemId}`;
  }
}

describe("the order of a lesson", () => {
  it("is the lecture, the quiz and the challenge", () => {
    const states = [
      play(lesson),
      play(lesson, next),
      play(lesson, next, next),
      play(lesson, next, next, pick("first-name"), next),
      play(lesson, next, next, pick("first-name"), next, pick("first-name"), next),
    ];

    expect(states.map(nameOf)).toStrictEqual([
      "lecture: full-scan",
      "lecture: btree",
      "quiz: phone-book",
      "quiz: reads-all-rows",
      "finish: orders-slow",
    ]);
  });

  it("ends in practice questions where the finish is not a challenge", () => {
    const state = play(practiceLesson, open(4));

    expect(nameOf(state)).toBe("finish: few-writes");
    expect(nameOf(play(state, pick("first-name"), next))).toBe("finish: many-writes");
  });

  it("names every step from the start, for a screen that shows how far it is", () => {
    expect(startLesson(lesson).steps.map(({ part }) => part)).toStrictEqual([
      "lecture",
      "lecture",
      "quiz",
      "quiz",
      "finish",
    ]);
  });

  it("stays on the last step once it is done", () => {
    const state = play(practiceLesson, open(5), pick("first-name"));

    expect(isDone(currentStep(state))).toBe(true);
    expect(advance(state, next)).toBe(state);
  });
});

describe("a question", () => {
  it("waits for the first pick", () => {
    const state = play(lesson, open(2));

    expect(questionOf(state)).toMatchObject({
      picked: null,
      opened: [],
      firstPickWasAnswer: null,
    });
    expect(isDone(currentStep(state))).toBe(false);
  });

  it("opens the reason of a pick that misses and stays, the others still pickable", () => {
    const missed = play(lesson, open(2), pick("surname"));

    expect(questionOf(missed)).toMatchObject({
      picked: "surname",
      opened: [{ id: "surname", reason: text("Why surname") }],
      firstPickWasAnswer: false,
    });
    expect(advance(missed, next)).toBe(missed);
    expect(questionOf(play(missed, pick("full-name")))).toMatchObject({
      picked: "full-name",
      opened: [{ id: "surname" }, { id: "full-name" }],
    });
  });

  it("is done when the answer is picked, after however many misses", () => {
    const state = play(lesson, open(2), pick("surname"), pick("first-name"));

    expect(isDone(currentStep(state))).toBe(true);
    expect(nameOf(play(state, next))).toBe("quiz: reads-all-rows");
  });

  it("lets the other reasons be opened after the answer, and stays done", () => {
    const state = play(lesson, open(2), pick("first-name"), pick("surname"));

    expect(questionOf(state)).toMatchObject({
      picked: "surname",
      opened: [{ id: "first-name" }, { id: "surname" }],
    });
    expect(isDone(currentStep(state))).toBe(true);
  });

  it.each([
    ["a miss", ["surname", "first-name", "first-name"], false],
    ["the answer", ["first-name", "surname", "full-name"], true],
  ])("remembers that the first pick was %s", (_, picks, expected) => {
    const state = play(lesson, open(2), ...picks.map(pick));

    expect(questionOf(state).firstPickWasAnswer).toBe(expected);
  });

  it("opens a reason once, however often its option is picked", () => {
    const state = play(
      lesson,
      open(2),
      pick("surname"),
      pick("full-name"),
      pick("surname"),
    );

    expect(questionOf(state)).toMatchObject({
      picked: "surname",
      opened: [{ id: "surname" }, { id: "full-name" }],
    });
  });

  it("goes on from a state that was stored as JSON", () => {
    const state = play(lesson, open(2), pick("surname"), pick("full-name"));
    const restored = JSON.parse(JSON.stringify(state)) as LessonState;

    expect(play(restored, pick("surname"))).toStrictEqual(play(state, pick("surname")));
  });

  it("keeps its picks apart from those of another question", () => {
    const state = play(lesson, open(2), pick("first-name"), next, pick("surname"));

    expect(questionOf(state)).toMatchObject({ picked: "surname" });
    expect(questionOf(play(state, open(2)))).toMatchObject({ picked: "first-name" });
  });
});

describe("going back", () => {
  it("shows an earlier step with what was done there", () => {
    const state = play(
      lesson,
      open(2),
      pick("surname"),
      pick("first-name"),
      next,
      open(0),
    );

    expect(nameOf(state)).toBe("lecture: full-scan");
    expect(questionOf(play(state, next, next))).toMatchObject({
      picked: "first-name",
      opened: [{ id: "surname" }, { id: "first-name" }],
      firstPickWasAnswer: false,
    });
  });

  it("opens any part of the lesson, whatever is done before it", () => {
    expect(nameOf(play(lesson, open(4)))).toBe("finish: orders-slow");
  });
});

describe("an event that does not fit", () => {
  it.each<[string, LessonState, LessonEvent]>([
    ["a pick on a slide", play(lesson), pick("surname")],
    ["a pick on a challenge", play(lesson, open(4)), pick("surname")],
    ["an option the question does not have", play(lesson, open(2)), pick("nobody")],
    ["next before the answer", play(lesson, open(2)), next],
    ["a step before the first", play(lesson), open(-1)],
    ["a step after the last", play(lesson), open(5)],
    ["a step between two", play(lesson), open(0.5)],
    ["no step at all", play(lesson), open(Number.NaN)],
    ["the step that is open", play(lesson, next), open(1)],
  ])("changes nothing: %s", (_, state, event) => {
    expect(advance(state, event)).toBe(state);
  });

  it("leaves the state it was given as it was", () => {
    const before = play(lesson, open(2));
    const copy = structuredClone(before);

    advance(before, pick("surname"));

    expect(before).toStrictEqual(copy);
  });
});
