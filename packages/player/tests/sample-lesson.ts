import {
  type ChallengeJson,
  type LessonJson,
  type QuestionJson,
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

const challenge: ChallengeJson = {
  itemId: "orders-slow",
  heading: text("Orders grew, and searches became slow"),
  task: text("Pick one index for each."),
  pass: text("Fast"),
  fail: text("Slow"),
  tests: [],
  decisions: [],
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
