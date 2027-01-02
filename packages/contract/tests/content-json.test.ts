import { describe, expect, it } from "vitest";

import {
  contentPaths,
  type LessonJson,
  parseLesson,
  parseRecording,
  parseThemeList,
  type RecordingJson,
  ShapeError,
  type TextJson,
  type ThemeListJson,
} from "../src/index.ts";

function text(value: string): TextJson {
  return [{ kind: "text", value }];
}

const question = {
  itemId: "phone-book",
  situation: text("A phone book is sorted by surname."),
  question: text("Which is slow to find?"),
  options: [
    { id: "surname", text: text("Smith"), code: null, reason: text("In one place.") },
    {
      id: "first-name",
      text: [
        { kind: "code", value: "WHERE first = 'Mary'" },
        { kind: "text", value: " alone" },
      ],
      code: { language: "sql", source: "SELECT 1;" },
      reason: text("Under any surname."),
    },
  ],
  answer: "first-name",
} as const;

const lesson: LessonJson = {
  slug: "slow-database",
  language: "en",
  change: "growth",
  title: "Where to start when the database is slow",
  lecture: [
    {
      id: "full-scan",
      heading: text("More rows"),
      text: text("Every row is read."),
      figure: { rows: text("10 rows") },
      code: null,
    },
  ],
  quiz: [question],
  finish: {
    kind: "challenge",
    challenge: {
      itemId: "orders-slow",
      heading: text("Orders grew"),
      task: text("Pick one each."),
      pass: text("Fast"),
      fail: text("Slow"),
      tests: [{ id: "few-orders", text: text("At once") }],
      decisions: [
        {
          id: "history",
          text: text("Index for the history"),
          options: [
            {
              id: "user",
              text: text("(user_id)"),
              code: null,
              reasons: { "few-orders": text("It reads all of them.") },
            },
          ],
        },
      ],
      explanation: [text("First."), text("Second.")],
    },
  },
};

const recording: RecordingJson = {
  itemId: "orders-slow",
  source: { kind: "recorded", product: "PostgreSQL 16.16" },
  recordedAt: "2027-01-02",
  before: { "few-orders": { pass: false } },
  runs: [{ picks: { history: "user" }, tests: { "few-orders": { pass: true } } }],
};

const themeList: ThemeListJson = {
  language: "ja",
  changes: [
    {
      slug: "growth",
      themes: [
        { status: "ready", slug: "slow-database", title: "DB が重いとき" },
        { status: "preparing", title: "費用をどこで抑えるか" },
      ],
    },
  ],
};

/** What a client reads: the file after it has been through JSON. */
function overTheWire(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

describe("the published JSON", () => {
  it("reads a lesson that ends in a challenge", () => {
    expect(parseLesson(overTheWire(lesson))).toStrictEqual({ ok: true, value: lesson });
  });

  it("reads a lesson that ends in practice questions", () => {
    const practice: LessonJson = {
      ...lesson,
      finish: { kind: "practice", questions: [question, question] },
    };

    expect(parseLesson(overTheWire(practice))).toStrictEqual({
      ok: true,
      value: practice,
    });
  });

  it("reads a recording", () => {
    expect(parseRecording(overTheWire(recording))).toStrictEqual({
      ok: true,
      value: recording,
    });
  });

  it("reads a theme list with a ready theme and one that is only a name", () => {
    expect(parseThemeList(overTheWire(themeList))).toStrictEqual({
      ok: true,
      value: themeList,
    });
  });

  it("leaves out a field it does not know, so that an older client keeps working", () => {
    const newer = {
      ...recording,
      addedLater: 1,
      before: { "few-orders": { pass: false, measured: { rowsRead: 2_000_000 } } },
    };

    expect(parseRecording(newer)).toStrictEqual({ ok: true, value: recording });
  });
});

describe("a file in another shape", () => {
  it.each([
    ["no object", [], "", "an object"],
    ["a missing field", { ...lesson, title: undefined }, "title", "a string"],
    ["a list that is none", { ...lesson, quiz: {} }, "quiz", "a list"],
    [
      "a wrong value deep inside",
      { ...lesson, quiz: [{ ...question, answer: 2 }] },
      "quiz[0].answer",
      "a string",
    ],
    [
      "a text that is a plain string",
      { ...lesson, lecture: [{ ...lesson.lecture[0], heading: "More rows" }] },
      "lecture[0].heading",
      "a list",
    ],
    [
      "an unknown kind of text",
      {
        ...lesson,
        lecture: [{ ...lesson.lecture[0], heading: [{ kind: "html", value: "" }] }],
      },
      "lecture[0].heading[0].kind",
      "one of text, code",
    ],
    [
      "an unknown finish",
      { ...lesson, finish: { kind: "exam" } },
      "finish.kind",
      "one of challenge, practice",
    ],
    ["no finish", { ...lesson, finish: null }, "finish", "an object"],
  ])("refuses a lesson with %s", (_name, value, path, expected) => {
    const parsed = parseLesson(value);

    expect(parsed).toMatchObject({
      ok: false,
      error: { code: "ERR_CONTRACT_SHAPE", path, expected },
    });
    expect(!parsed.ok && parsed.error).toBeInstanceOf(ShapeError);
  });

  it("refuses a recording whose result is not a boolean", () => {
    const value = { ...recording, before: { "few-orders": { pass: "yes" } } };

    expect(parseRecording(value)).toMatchObject({
      ok: false,
      error: { path: "before.few-orders.pass", expected: "true or false" },
    });
  });

  it("refuses results that are not named", () => {
    expect(parseRecording({ ...recording, before: [] })).toMatchObject({
      ok: false,
      error: { path: "before", expected: "an object" },
    });
  });

  it("refuses a theme whose status it does not know", () => {
    const value = { language: "ja", changes: [{ slug: "growth", themes: [{}] }] };

    expect(parseThemeList(value)).toMatchObject({
      ok: false,
      error: {
        path: "changes[0].themes[0].status",
        expected: "one of ready, preparing",
      },
    });
  });
});

describe("the address of a file", () => {
  it("has one tree per display language, and one file per recording outside them", () => {
    expect([
      contentPaths.themeList("ja"),
      contentPaths.lesson("en", "slow-database"),
      contentPaths.recording("orders-slow"),
    ]).toStrictEqual([
      "/content/v1/ja/themes.json",
      "/content/v1/en/lessons/slow-database.json",
      "/content/v1/recordings/orders-slow.json",
    ]);
  });
});
