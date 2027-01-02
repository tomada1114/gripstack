import { readFileSync } from "node:fs";
import path from "node:path";

import {
  contentPaths,
  type LessonJson,
  parseLesson,
  type TextJson,
} from "@gripstack/contract";
import { expect, type Locator, type Page } from "@playwright/test";

import type { Locale } from "../../src/i18n/locales";
import { MESSAGES } from "./catalogs";
import { exportDirectory } from "../fresh-export";

export const THEME = "slow-database";

/** The lesson as the site publishes it: what it says comes from there, not from here. */
export function publishedLesson(locale: Locale): LessonJson {
  const file = path.join(exportDirectory, contentPaths.lesson(locale, THEME));
  const parsed = parseLesson(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.ok) {
    throw parsed.error;
  }
  return parsed.value;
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

/**
 * Go through the lesson from its first slide to its last question.
 *
 * @param look - Called on every step as it opened, and on a question again once it is
 * answered.
 */
export async function walk(
  page: Page,
  locale: Locale,
  look: (step: Step) => Promise<void>,
): Promise<void> {
  await page.goto(lessonAddress(locale));
  for (const step of steps(locale)) {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(step.heading);
    await look(step);
    if (step.answer !== null) {
      await page.getByRole("radio", { name: step.answer, exact: true }).click();
      await look(step);
    }
    await page
      .getByRole("button", { name: MESSAGES[locale].Lesson.next, exact: true })
      .click();
  }
}
