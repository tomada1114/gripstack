import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  contentPaths,
  type LessonJson,
  type Parsed,
  parseLesson,
  parseRecording,
  parseThemeList,
  type RecordingJson,
  type RunJson,
} from "@gripstack/contract";
import {
  advance,
  type ChallengeStep,
  currentStep,
  isDone,
  type LessonState,
  type QuestionStep,
  startLesson,
} from "@gripstack/player";
import { describe, expect, it } from "vitest";

import { main } from "../src/cli.ts";
import { practiceCopy, SAMPLE, temporaryFolder } from "./sample-folder.ts";

// Every lesson that is published can be solved, in every language, by somebody who
// picks every option on the way.

const LANGUAGES = ["ja", "en"];
const LESSONS = fileURLToPath(new URL("../../../lessons", import.meta.url));

interface Published {
  readonly lesson: LessonJson;
  readonly recording: RecordingJson | null;
}

/** Build a folder of lessons and read every one back, as a client does. */
function publish(lessons: string): readonly Published[] {
  const out = temporaryFolder();
  const { code, message } = main(["--lessons", lessons, "--out", out]);
  expect({ code, message }).toMatchObject({ code: 0 });

  function read<T>(address: string, parse: (value: unknown) => Parsed<T>): T {
    const parsed = parse(JSON.parse(readFileSync(path.join(out, address), "utf8")));
    if (!parsed.ok) {
      throw parsed.error;
    }
    return parsed.value;
  }

  return LANGUAGES.flatMap((language) =>
    read(contentPaths.themeList(language), parseThemeList)
      .changes.flatMap(({ themes }) => themes)
      .flatMap((theme) => (theme.status === "ready" ? [theme.slug] : []))
      .map((slug) => {
        const lesson = read(contentPaths.lesson(language, slug), parseLesson);
        const { finish } = lesson;
        return {
          lesson,
          recording:
            finish.kind === "challenge"
              ? read(contentPaths.recording(finish.challenge.itemId), parseRecording)
              : null,
        };
      }),
  );
}

function passes({ tests }: RunJson): boolean {
  return Object.values(tests).every(({ pass }) => pass);
}

/** Pick every option, the answer last. */
function answer(state: LessonState, { question }: QuestionStep): LessonState {
  const misses = question.options
    .map(({ id }) => id)
    .filter((id) => id !== question.answer);
  const missed = misses.reduce((before, option) => {
    const after = advance(before, { type: "pick", option });
    expect(isDone(currentStep(after))).toBe(false);
    return after;
  }, state);
  return advance(missed, { type: "pick", option: question.answer });
}

function challengeIn(state: LessonState): ChallengeStep {
  const step = currentStep(state);
  if (step.kind !== "challenge") {
    throw new TypeError(`on a ${step.kind}`);
  }
  return step;
}

/** Run every combination, the one that passes last, and compare it with its recording. */
function clear(state: LessonState, { runs }: RecordingJson): LessonState {
  const inOrder = [...runs.filter((run) => !passes(run)), ...runs.filter(passes)];
  return inOrder.reduce((before, { picks, tests }, index) => {
    const decided = Object.entries(picks).reduce(
      (one, [decision, option]) => advance(one, { type: "decide", decision, option }),
      before,
    );
    const after = advance(decided, { type: "run" });
    const step = challengeIn(after);

    expect(step.runs).toBe(index + 1);
    expect(step.tests.map(({ id, pass }) => [id, pass])).toStrictEqual(
      step.challenge.tests.map(({ id }) => [id, tests[id]?.pass]),
    );
    // From the second failed run on, a failed test has a reason and no other has one.
    expect(step.tests.map(({ reason }) => reason !== null)).toStrictEqual(
      step.tests.map(({ pass }) => index > 0 && pass === false),
    );
    return after;
  }, state);
}

/** Go from the first slide to the end, and return what was opened on the way. */
function playThrough({ lesson, recording }: Published): LessonState {
  const start = startLesson(lesson);
  const loaded =
    recording === null
      ? start
      : advance(start, { type: "recording-loaded", recording });

  return start.steps.reduce((state, _, index) => {
    expect(state.position).toBe(index);
    const step = currentStep(state);
    const solved =
      step.kind === "question"
        ? answer(state, step)
        : step.kind === "challenge" && recording !== null
          ? clear(state, recording)
          : state;
    return advance(solved, { type: "next" });
  }, loaded);
}

/** The lessons that do not end on their last step with every step done. */
function unsolved(published: readonly Published[]): readonly string[] {
  return published
    .map((entry) => ({ ...entry.lesson, end: playThrough(entry) }))
    .filter(
      ({ end: { position, steps } }) =>
        position !== steps.length - 1 || !steps.every(isDone),
    )
    .map(({ slug, language }) => `${language}/${slug}`);
}

describe("a published lesson is solved from the first slide to the last step", () => {
  it.each([
    ["a challenge", () => SAMPLE],
    ["practice questions", practiceCopy],
  ])("when it ends in %s", (_, folder) => {
    const published = publish(folder());

    expect(published.map(({ lesson }) => lesson.language)).toStrictEqual(LANGUAGES);
    expect(unsolved(published)).toStrictEqual([]);
  });

  it("for every theme that is ready in this repository", () => {
    expect(unsolved(publish(LESSONS))).toStrictEqual([]);
  });
});
