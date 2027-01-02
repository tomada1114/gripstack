import {
  type ChallengeJson,
  type LessonJson,
  type QuestionJson,
  type RecordingJson,
  type RunJson,
  type SlideJson,
  type TextJson,
} from "@gripstack/contract";

// A short lesson in the published shape. The questions and the challenge are those of
// the first lesson, with its texts cut down.

export function text(value: string): TextJson {
  return [{ kind: "text", value }];
}

function slide(id: string): SlideJson {
  return { id, heading: text(id), text: text(`About ${id}`), figure: {}, code: null };
}

function option(id: string) {
  return { id, text: text(id), code: null, reason: text(`Why ${id}`) };
}

/** Its answer is `first-name`. */
export function question(itemId: string): QuestionJson {
  return {
    itemId,
    situation: text("A phone book is sorted by surname, then first name."),
    question: text("Which is slow to find?"),
    options: [option("surname"), option("full-name"), option("first-name")],
    answer: "first-name",
  };
}

function design(id: string, reasons: Readonly<Record<string, TextJson>>) {
  return { id, text: text(id), code: null, reasons };
}

const challenge: ChallengeJson = {
  itemId: "orders-slow",
  heading: text("Orders grew, and searches became slow"),
  task: text("Pick one index for each."),
  pass: text("Fast"),
  fail: text("Slow"),
  tests: [
    { id: "few-orders", text: text("A member with few orders") },
    { id: "many-orders", text: text("So does a member with many orders") },
    { id: "partial-item", text: text("Searching by part of an item code") },
  ],
  decisions: [
    {
      id: "history",
      text: text("Index for the order history"),
      options: [
        design("user", {
          "many-orders": text("It reads all of that member's orders."),
        }),
        design("created", { "few-orders": text("It walks everyone's orders.") }),
        design("user-created", {}),
      ],
    },
    {
      id: "item-search",
      text: text("Index for the item search"),
      options: [
        design("btree", { "partial-item": text("It sorts from the first character.") }),
        design("trigram", {}),
      ],
    },
  ],
  explanation: [text("Choose by the conditions.")],
};

/** Two slides, two questions, and a challenge. */
export const lesson: LessonJson = {
  slug: "slow-database",
  language: "en",
  change: "growth",
  title: "Where to start when the database is slow",
  lecture: [slide("full-scan"), slide("btree")],
  quiz: [question("phone-book"), question("reads-all-rows")],
  finish: { kind: "challenge", challenge },
};

/** The same, with two practice questions in place of the challenge. */
export const practiceLesson: LessonJson = {
  ...lesson,
  finish: {
    kind: "practice",
    questions: [question("few-writes"), question("many-writes")],
  },
};

function results(few: boolean, many: boolean, partial: boolean): RunJson["tests"] {
  return {
    "few-orders": { pass: few },
    "many-orders": { pass: many },
    "partial-item": { pass: partial },
  };
}

/** What PostgreSQL answered to every combination of the challenge. */
export const recording: RecordingJson = {
  itemId: "orders-slow",
  source: { kind: "recorded", product: "PostgreSQL 16.16" },
  recordedAt: "2027-01-02",
  before: results(false, false, false),
  runs: [
    ["user", "btree", results(true, false, false)] as const,
    ["user", "trigram", results(true, false, true)] as const,
    ["created", "btree", results(false, true, false)] as const,
    ["created", "trigram", results(false, true, true)] as const,
    ["user-created", "btree", results(true, true, false)] as const,
    ["user-created", "trigram", results(true, true, true)] as const,
  ].map(([history, search, tests]) => ({
    picks: { history, "item-search": search },
    tests,
  })),
};
