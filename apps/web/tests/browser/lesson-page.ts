import { readFileSync } from "node:fs";
import path from "node:path";

import {
  type ChallengeJson,
  contentPaths,
  type LessonJson,
  type Parsed,
  parseLesson,
  parseRecording,
  type RecordingJson,
  type RunJson,
  type TextJson,
} from "@gripstack/contract";
import { expect, type Locator, type Page } from "@playwright/test";

import type { Locale } from "../../src/i18n/locales";
import { MESSAGES } from "./catalogs";
import { exportDirectory } from "../fresh-export";

export const THEME = "slow-database";

function published<T>(address: string, parse: (input: unknown) => Parsed<T>): T {
  const file = path.join(exportDirectory, address);
  const parsed = parse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.ok) {
    throw parsed.error;
  }
  return parsed.value;
}

/** The lesson as the site publishes it: what it says comes from there, not from here. */
export function publishedLesson(locale: Locale): LessonJson {
  return published(contentPaths.lesson(locale, THEME), parseLesson);
}

/** The challenge at the end of that lesson. */
export function publishedChallenge(locale: Locale): ChallengeJson {
  const { finish } = publishedLesson(locale);
  if (finish.kind !== "challenge") {
    throw new Error("These tests need a lesson that ends in a challenge.");
  }
  return finish.challenge;
}

/** What every combination of the options came to. */
export function publishedRecording(): RecordingJson {
  const { itemId } = publishedChallenge("en");
  return published(contentPaths.recording(itemId), parseRecording);
}

function passed({ tests }: RunJson): number {
  return Object.values(tests).filter(({ pass }) => pass).length;
}

/** Every recorded run, from the one that fails the most tests to the one that clears. */
export function recordedRuns(): { all: RunJson[]; worst: RunJson; clearing: RunJson } {
  const all = publishedRecording().runs.toSorted((a, b) => passed(a) - passed(b));
  const [worst] = all;
  const clearing = all.at(-1);
  if (worst === undefined || clearing === undefined || worst === clearing) {
    throw new Error("These tests need a run that fails and one that clears.");
  }
  return { all, worst, clearing };
}

/** A text without the marks around its code. */
export function plain(text: TextJson): string {
  return text.map(({ value }) => value).join("");
}

/** One step of the published lesson, and what a reader does there to go on. */
export interface Step {
  readonly id: string;
  readonly heading: string;
  /** The option to pick, on a question. */
  readonly answer: string | null;
}

/** The slides and the questions of the lesson, in order. */
export function steps(locale: Locale): readonly Step[] {
  const { lecture, quiz } = publishedLesson(locale);
  return [
    ...lecture.map(({ id, heading }) => ({
      id,
      heading: plain(heading),
      answer: null,
    })),
    ...quiz.map(({ itemId, question, options, answer }) => ({
      id: itemId,
      heading: plain(question),
      answer: plain(options.find(({ id }) => id === answer)?.text ?? []),
    })),
  ];
}

export function lessonAddress(locale: Locale, step = ""): string {
  return `/${locale}/themes/${THEME}/${step === "" ? "" : `#${step}`}`;
}

/** The way on from the open step, also while it is invisible and only takes its room. */
export function nextButton(page: Page, locale: Locale): Locator {
  return page
    .locator("xpath=//main//button[not(ancestor::*[@hidden])]")
    .filter({ hasText: new RegExp(`^${MESSAGES[locale].Lesson.next}$`) });
}

/** The button that runs the tests, also while they run. */
export function runButton(page: Page, locale: Locale): Locator {
  const { run, running } = MESSAGES[locale].Challenge;
  return page.getByRole("button", { name: new RegExp(`^(${run}|${running})$`) });
}

/** The tests of the open challenge, and what stands around them. */
export function testList(page: Page, locale: Locale): Locator {
  const title = page.getByRole("heading", { name: MESSAGES[locale].Challenge.tests });
  return page.locator("section").filter({ has: title });
}

/** What a screen reader hears when this run is over. */
export function countOf(locale: Locale, run: RunJson): string {
  return MESSAGES[locale].Challenge.passing
    .replace("{passed}", String(passed(run)))
    .replace("{total}", String(Object.keys(run.tests).length));
}

/** Pick the options of a recorded run in the open challenge. */
export async function decide(page: Page, locale: Locale, run: RunJson): Promise<void> {
  for (const { id, text, options } of publishedChallenge(locale).decisions) {
    const picked = options.find((option) => option.id === run.picks[id]);
    await page
      .getByRole("radiogroup", { name: plain(text) })
      .getByRole("radio", { name: plain(picked?.text ?? []), exact: true })
      .click();
  }
}

/** Pick the options of a recorded run, run the tests, and wait for the last result. */
export async function runTests(
  page: Page,
  locale: Locale,
  run: RunJson,
): Promise<void> {
  await decide(page, locale, run);
  await runButton(page, locale).click();
  await expect(testList(page, locale).getByRole("status")).toHaveText(
    countOf(locale, run),
  );
}

/**
 * Go through the lesson from its first slide until its challenge is cleared. Motion is
 * reduced: no run of the tests is waited for, and no box is measured as it moves in.
 *
 * @param look - Called on every step as it opened, on a question again once it is
 * answered, and on the challenge again after each of two failed runs and once cleared.
 */
export async function walk(
  page: Page,
  locale: Locale,
  look: (step: Step) => Promise<void>,
): Promise<void> {
  const heading = page.getByRole("heading", { level: 1 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(lessonAddress(locale));
  for (const step of steps(locale)) {
    await expect(heading).toHaveText(step.heading);
    await look(step);
    if (step.answer !== null) {
      await page.getByRole("radio", { name: step.answer, exact: true }).click();
      await look(step);
    }
    await page
      .getByRole("button", { name: MESSAGES[locale].Lesson.next, exact: true })
      .click();
  }

  const challenge = publishedChallenge(locale);
  const { worst, clearing } = recordedRuns();
  const step = {
    id: challenge.itemId,
    heading: plain(challenge.heading),
    answer: null,
  };
  await expect(heading).toHaveText(step.heading);
  await look(step);
  for (const run of [worst, worst]) {
    await runTests(page, locale, run);
    await look(step);
  }
  await runTests(page, locale, clearing);
  const { cleared } = MESSAGES[locale].Challenge;
  await expect(heading).toHaveText(cleared);
  await look({ ...step, heading: cleared });
}
