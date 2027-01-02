import { startLesson } from "@gripstack/player";
import { describe, expect, it } from "vitest";

import { isChange } from "../src/core/changes";
import { partSizes, positionFrom, stepId } from "../src/core/lesson-steps";

import { words } from "./lesson-texts";
import { sampleLesson } from "./sample-lesson";

const withChallenge = sampleLesson({
  kind: "challenge",
  challenge: {
    itemId: "the-challenge",
    heading: words("Slow"),
    task: words("Pick one."),
    pass: words("Fast"),
    fail: words("Slow"),
    tests: [],
    decisions: [],
    explanation: [],
  },
});

describe("the steps of a lesson", () => {
  it("are named after the slide, the question or the challenge", () => {
    expect(startLesson(withChallenge).steps.map(stepId)).toStrictEqual([
      "full-scan",
      "btree",
      "quiz-1",
      "quiz-2",
      "the-challenge",
    ]);
  });

  it.each([
    ["a challenge", withChallenge, [2, 2, 1]],
    ["practice questions", sampleLesson(), [2, 2, 2]],
  ])("are counted by part when %s ends them", (_label, lesson, sizes) => {
    expect(partSizes(startLesson(lesson).steps)).toStrictEqual(sizes);
  });

  it.each([
    ["#btree", 1],
    ["#full-scan", 0],
    ["", 0],
    ["#", 0],
    ["#no-such-step", 0],
  ])("are found from the address %j at %i", (hash, position) => {
    expect(positionFrom(["full-scan", "btree"], hash)).toBe(position);
  });
});

describe("isChange", () => {
  it.each([
    ["growth", true],
    ["no-such-change", false],
  ])("tells whether the site has a name for %s", (slug, known) => {
    expect(isChange(slug)).toBe(known);
  });
});
