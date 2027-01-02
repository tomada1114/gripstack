import { describe, expect, it } from "vitest";

import type { ChallengeDraft } from "../src/entities/challenge.ts";
import type { Rule } from "../src/entities/checked.ts";
import { createLesson, type LessonDraft } from "../src/entities/lesson.ts";
import type { QuestionDraft } from "../src/entities/question.ts";
import type { RecordingFile } from "../src/entities/recording.ts";
import {
  at,
  lessonDraft,
  measured,
  ordersSlow,
  phoneBook,
  withChallenge,
  wording,
} from "./slow-database.ts";

/** What the build would say, as `[rule, at, found]`. */
function violations(draft: LessonDraft): (readonly [Rule, string, string])[] {
  const lesson = createLesson(draft);
  return lesson.ok
    ? []
    : lesson.violations.map(({ rule, at, found }) => [rule, at, found] as const);
}

function times<T>(count: number, make: (index: number) => T): T[] {
  return Array.from({ length: count }, (_, index) => make(index));
}

const slide = at(lessonDraft().lecture, 0);

function slides(count: number): LessonDraft {
  return lessonDraft({
    lecture: times(count, (index) => ({ ...slide, id: `slide-${String(index)}` })),
  });
}

function questions(count: number): QuestionDraft[] {
  return times(count, (index) => phoneBook(`question-${String(index)}`));
}

function practice(count: number): LessonDraft {
  return lessonDraft({
    finish: {
      kind: "practice",
      questions: times(count, (index) => phoneBook(`practice-${String(index)}`)),
    },
  });
}

function withQuestion(overrides: Partial<QuestionDraft>): LessonDraft {
  return lessonDraft({
    quiz: [{ ...phoneBook(), ...overrides }, phoneBook("second"), phoneBook("third")],
  });
}

function withRecording(overrides: Partial<RecordingFile>): LessonDraft {
  return withChallenge({ recording: { ...measured, ...overrides } });
}

/** The recording with the results of one combination replaced. */
function withRun(history: string, search: string, pass: boolean[]): LessonDraft {
  const names = ["few-orders", "many-orders", "partial-item"];
  return withRecording({
    runs: measured.runs.map((run) =>
      run.picks["history"] === history && run.picks["item-search"] === search
        ? {
            ...run,
            tests: Object.fromEntries(
              names.map((name, index) => [name, { pass: pass[index] === true }]),
            ),
          }
        : run,
    ),
  });
}

/** The decisions of the sample with one option of one decision changed. */
function withOption(
  option: string,
  overrides: Partial<ChallengeDraft["decisions"][number]["options"][number]>,
): LessonDraft {
  return withChallenge({
    decisions: ordersSlow.decisions.map((decision) => ({
      ...decision,
      options: decision.options.map((item) =>
        item.id === option ? { ...item, ...overrides } : item,
      ),
    })),
  });
}

describe("a lesson that keeps every rule", () => {
  it("is accepted with the settled copy and the measured results", () => {
    expect(violations(lessonDraft())).toStrictEqual([]);
  });

  it("needs no recording when it ends in practice questions", () => {
    expect(violations(practice(2))).toStrictEqual([]);
  });
});

describe("how many parts a lesson has", () => {
  it.each([
    ["3 slides", slides(3)],
    ["6 slides", slides(6)],
    ["3 questions", lessonDraft({ quiz: questions(3) })],
    ["5 questions", lessonDraft({ quiz: questions(5) })],
    ["3 practice questions", practice(3)],
  ])("accepts %s", (_name, draft) => {
    expect(violations(draft)).toStrictEqual([]);
  });

  it.each([
    ["2 slides", slides(2), "slide-count", "lecture", "2, not 3 to 6"],
    ["7 slides", slides(7), "slide-count", "lecture", "7, not 3 to 6"],
    [
      "2 questions",
      lessonDraft({ quiz: questions(2) }),
      "question-count",
      "quiz",
      "2, not 3 to 5",
    ],
    [
      "6 questions",
      lessonDraft({ quiz: questions(6) }),
      "question-count",
      "quiz",
      "6, not 3 to 5",
    ],
    ["1 practice question", practice(1), "practice-count", "practice", "1, not 2 to 3"],
    [
      "4 practice questions",
      practice(4),
      "practice-count",
      "practice",
      "4, not 2 to 3",
    ],
  ])("refuses %s", (_name, draft, rule, at, found) => {
    expect(violations(draft)).toStrictEqual([[rule, at, found]]);
  });
});

describe("a question", () => {
  const { options } = phoneBook();
  const first = at(options, 0);

  it("has at least 3 options", () => {
    expect(violations(withQuestion({ options: options.slice(1) }))).toStrictEqual([
      ["option-count", "quiz/phone-book", "2, not 3 to 4"],
    ]);
  });

  it("has at most 4 options", () => {
    const five = [...options, { ...first, id: "fourth" }, { ...first, id: "more" }];

    expect(violations(withQuestion({ options: five.slice(0, 4) }))).toStrictEqual([]);
    expect(violations(withQuestion({ options: five }))).toStrictEqual([
      ["option-count", "quiz/phone-book", "5, not 3 to 4"],
    ]);
  });

  it("names one of its options as the answer", () => {
    expect(violations(withQuestion({ answer: "nickname" }))).toStrictEqual([
      ["answer-unknown", "quiz/phone-book", "nickname"],
    ]);
  });

  it("has a reason for every option", () => {
    const draft = withQuestion({
      options: [{ ...first, reason: {} }, ...options.slice(1)],
    });

    expect(violations(draft)).toStrictEqual([
      ["text-missing", "quiz/phone-book/option/surname/reason (ja)", "no text"],
      ["text-missing", "quiz/phone-book/option/surname/reason (en)", "no text"],
    ]);
  });
});

describe("IDs", () => {
  it.each(["Phone-Book", "phone_book", "phone book", "2", "", "phone--book", "電話帳"])(
    "refuses %j as a name",
    (id) => {
      expect(violations(withQuestion({ id }))).toContainEqual([
        "id-format",
        `quiz/${id}`,
        id,
      ]);
    },
  );

  it("refuses two slides, options or tests of the same name", () => {
    const { lecture } = lessonDraft();
    const { options } = phoneBook();
    const { tests } = ordersSlow;

    expect(
      violations(lessonDraft({ lecture: [...lecture, ...lecture.slice(0, 1)] })),
    ).toStrictEqual([["id-duplicate", "lecture", "full-scan"]]);
    expect(
      violations(withQuestion({ options: [...options, ...options.slice(0, 1)] })),
    ).toStrictEqual([["id-duplicate", "quiz/phone-book", "surname"]]);
    expect(
      violations(withChallenge({ tests: [...tests, ...tests.slice(0, 1)] })),
    ).toStrictEqual([["id-duplicate", "challenge/orders-slow", "few-orders"]]);
  });

  it("refuses a question with the ID of the challenge", () => {
    expect(violations(withQuestion({ id: "orders-slow" }))).toStrictEqual([
      ["item-id-reused", "items", "orders-slow"],
    ]);
  });

  it("refuses an item with the ID of a retired one", () => {
    expect(violations(lessonDraft({ retired: ["phone-book"] }))).toStrictEqual([
      ["item-id-reused", "items", "phone-book"],
    ]);
  });
});

describe("the definition of a challenge", () => {
  const history = at(ordersSlow.decisions, 0);
  const search = at(ordersSlow.decisions, 1);
  const noRecording = { recording: null };
  const missing = ["recording-missing", "challenge/orders-slow", "no record.json"];

  it("has 2 or 3 decisions", () => {
    const four = times(4, (index) => ({ ...search, id: `search-${String(index)}` }));

    expect(
      violations(withChallenge({ ...noRecording, decisions: [history] })),
    ).toStrictEqual([
      missing,
      ["decision-count", "challenge/orders-slow", "1, not 2 to 3"],
    ]);
    expect(
      violations(withChallenge({ ...noRecording, decisions: four })),
    ).toStrictEqual([
      missing,
      ["decision-count", "challenge/orders-slow", "4, not 2 to 3"],
    ]);
  });

  it("has 2 or 3 options in a decision, the answer among them", () => {
    const one = { ...search, options: search.options.slice(0, 1) };

    expect(
      violations(withChallenge({ ...noRecording, decisions: [history, one] })),
    ).toStrictEqual([
      missing,
      ["answer-unknown", "challenge/orders-slow/decision/item-search", "trigram"],
      ["option-count", "challenge/orders-slow/decision/item-search", "1, not 2 to 3"],
    ]);
  });

  it("has 3 or 4 tests", () => {
    const more = times(2, (index) => ({
      ...at(ordersSlow.tests, 0),
      id: `more-${String(index)}`,
    }));
    const tests = [...ordersSlow.tests, ...more];

    expect(violations(withChallenge({ ...noRecording, tests }))).toStrictEqual([
      missing,
      ["test-count", "challenge/orders-slow", "5, not 3 to 4"],
    ]);
  });
});

describe("the recording of a challenge", () => {
  const where = "challenge/orders-slow/recording";
  const answer = "history=user-created, item-search=trigram";

  it("is refused when no combination passes", () => {
    expect(
      violations(withRun("user-created", "trigram", [true, true, false])),
    ).toStrictEqual([
      ["recording-answer", where, `0 combinations pass. The answer is ${answer}`],
    ]);
  });

  it("is refused when a second combination, one change away, passes too", () => {
    expect(violations(withRun("user", "trigram", [true, true, true]))).toStrictEqual([
      [
        "recording-answer",
        where,
        `2 combinations pass: history=user, item-search=trigram; ${answer}. The answer is ${answer}`,
      ],
    ]);
  });

  it("is refused when another combination passes than the one the lesson names", () => {
    const draft = withChallenge({
      decisions: ordersSlow.decisions.map((decision) =>
        decision.id === "history" ? { ...decision, answer: "user" } : decision,
      ),
    });

    expect(violations(draft)).toStrictEqual([
      [
        "recording-answer",
        where,
        `1 combination passes: ${answer}. The answer is history=user, item-search=trigram`,
      ],
    ]);
  });

  it("holds every combination once, and no other", () => {
    const first = at(measured.runs, 0);
    const rest = measured.runs.slice(1);
    const unknown = { ...first, picks: { history: "user", "item-search": "hash" } };

    expect(violations(withRecording({ runs: rest }))).toStrictEqual([
      ["recording-combinations", where, "no run of history=user, item-search=btree"],
    ]);
    expect(
      violations(withRecording({ runs: [...measured.runs, first] })),
    ).toStrictEqual([
      [
        "recording-combinations",
        where,
        "a second run of history=user, item-search=btree",
      ],
    ]);
    expect(
      violations(withRecording({ runs: [...measured.runs, unknown] })),
    ).toStrictEqual([
      ["recording-combinations", where, "a run of history=user, item-search=hash"],
    ]);
  });

  it("refuses a run with a decision the lesson does not have", () => {
    const first = at(measured.runs, 0);
    const rest = measured.runs.slice(1);
    const extra = { ...first, picks: { ...first.picks, cache: "redis" } };

    expect(violations(withRecording({ runs: [extra, ...rest] }))).toContainEqual([
      "recording-combinations",
      where,
      "a run of history=user, item-search=btree, and a decision the lesson does not have",
    ]);
  });

  it("has a result of every test, the state before included, and of no other", () => {
    const before = { ...measured.before, "no-such-test": { pass: true } };
    const fewer = Object.fromEntries(Object.entries(measured.before).slice(1));

    expect(violations(withRecording({ before }))).toStrictEqual([
      [
        "recording-tests",
        `${where}/before`,
        "a result of no-such-test, which is no test of the lesson",
      ],
    ]);
    expect(violations(withRecording({ before: fewer }))).toStrictEqual([
      ["recording-tests", `${where}/before`, "no result of few-orders"],
    ]);
  });

  it("fails every test in at least one combination", () => {
    const runs = measured.runs.map((run) => ({
      ...run,
      tests: { ...run.tests, "easy-test": { pass: true } },
    }));
    const draft = withChallenge({
      tests: [
        ...ordersSlow.tests,
        { id: "easy-test", text: wording("いつも通る", "It always passes") },
      ],
      recording: {
        ...measured,
        before: { ...measured.before, "easy-test": { pass: false } },
        runs,
      },
    });

    expect(violations(draft)).toStrictEqual([
      [
        "test-never-fails",
        "challenge/orders-slow/test/easy-test",
        "every combination passes it",
      ],
    ]);
  });

  it.each(["2027-1-2", "2027-02-30", "2027-13-01", "yesterday", ""])(
    "refuses %j as its day",
    (recordedAt) => {
      expect(violations(withRecording({ recordedAt }))).toStrictEqual([
        ["recording-date", where, recordedAt],
      ]);
    },
  );
});

describe("the reasons of a challenge", () => {
  it("has one for every test that an option fails", () => {
    expect(violations(withOption("btree", { reasons: {} }))).toStrictEqual([
      [
        "reason-missing",
        "challenge/orders-slow/decision/item-search/option/btree",
        "it fails partial-item without a reason",
      ],
    ]);
  });

  it("does not accept a reason for another test instead", () => {
    const reason = wording("別のテストの理由です。", "It is about another test.");

    expect(
      violations(withOption("btree", { reasons: { "few-orders": reason } })),
    ).toHaveLength(1);
  });

  it("refuses one for a test that does not exist", () => {
    const reason = wording("理由です。", "A reason.");

    expect(
      violations(withOption("trigram", { reasons: { "few-order": reason } })),
    ).toStrictEqual([
      [
        "reason-unknown",
        "challenge/orders-slow/decision/item-search/option/trigram",
        "few-order",
      ],
    ]);
  });

  it("has one for a test that fails only when two options meet", () => {
    expect(
      violations(withRun("created", "btree", [false, false, false])),
    ).toStrictEqual([
      [
        "reason-missing",
        "challenge/orders-slow",
        "history=created, item-search=btree fails many-orders, and none of these options has a reason for it",
      ],
    ]);
  });
});
