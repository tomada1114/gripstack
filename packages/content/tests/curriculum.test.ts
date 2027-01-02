import { describe, expect, it } from "vitest";

import { violationsOf } from "../src/entities/checked.ts";
import {
  checkLessons,
  createCurriculum,
  type CurriculumDraft,
} from "../src/entities/curriculum.ts";
import { createLesson, type LessonDraft } from "../src/entities/lesson.ts";
import { at, lessonDraft, phoneBook, wording } from "./slow-database.ts";

function theme(slug: string) {
  return { slug, title: wording("テーマの名前", "The name of a theme") };
}

const draft: CurriculumDraft = {
  changes: [
    { slug: "growth", themes: [theme("slow-database"), theme("cost-control")] },
    { slug: "leaks", themes: [theme("owning-login")] },
  ],
};

function valid<T>(
  result: { ok: true; value: T } | { ok: false; violations: unknown },
): T {
  if (!result.ok) {
    throw new Error(JSON.stringify(result.violations));
  }
  return result.value;
}

function lesson(overrides: Partial<LessonDraft>) {
  return valid(createLesson(lessonDraft(overrides)));
}

/** A second lesson that shares no item with the first. */
const other: Partial<LessonDraft> = {
  slug: "owning-login",
  quiz: [phoneBook("fourth"), phoneBook("fifth"), phoneBook("sixth")],
  finish: {
    kind: "practice",
    questions: [phoneBook("monthly-invoices"), phoneBook("no-mail")],
  },
};

describe("the curriculum", () => {
  it("holds the themes of every change in order", () => {
    const { changes } = valid(createCurriculum(draft));

    expect(
      changes.map(({ slug, themes }) => [slug, themes.map((item) => item.slug)]),
    ).toStrictEqual([
      ["growth", ["slow-database", "cost-control"]],
      ["leaks", ["owning-login"]],
    ]);
  });

  it("refuses a theme under two changes, and a change listed twice", () => {
    const growth = at(draft.changes, 0);

    expect(
      violationsOf(createCurriculum({ changes: [...draft.changes, growth] })),
    ).toStrictEqual([
      { rule: "id-duplicate", at: "changes", found: "growth" },
      { rule: "id-duplicate", at: "themes", found: "slow-database" },
      { rule: "id-duplicate", at: "themes", found: "cost-control" },
    ]);
  });

  it("refuses a theme without a name in one display language", () => {
    const themes = [{ slug: "slow-database", title: { ja: "名前" } }];

    expect(
      violationsOf(createCurriculum({ changes: [{ slug: "growth", themes }] })),
    ).toStrictEqual([
      { rule: "text-missing", at: "theme/slow-database/title (en)", found: "no text" },
    ]);
  });
});

describe("the lessons of the curriculum", () => {
  const curriculum = valid(createCurriculum(draft));

  it("are accepted when each has its theme and its own items", () => {
    expect(
      violationsOf(checkLessons(curriculum, [lesson({}), lesson(other)])),
    ).toStrictEqual([]);
  });

  it("are refused when a folder is no theme", () => {
    expect(
      violationsOf(checkLessons(curriculum, [lesson({ slug: "slow-databse" })])),
    ).toStrictEqual([
      { rule: "theme-unlisted", at: "slow-databse", found: "no theme of this name" },
    ]);
  });

  it.each([
    [
      "a question",
      { quiz: [phoneBook("third"), phoneBook("fifth"), phoneBook("sixth")] },
      "third",
    ],
    ["a retired item", { retired: ["orders-slow"] }, "orders-slow"],
  ])("are refused when %s takes the ID of another lesson", (_name, overrides, id) => {
    const lessons = [lesson({}), lesson({ ...other, ...overrides })];

    expect(violationsOf(checkLessons(curriculum, lessons))).toStrictEqual([
      {
        rule: "item-id-reused",
        at: "owning-login",
        found: `${id}, which belongs to slow-database`,
      },
    ]);
  });
});
