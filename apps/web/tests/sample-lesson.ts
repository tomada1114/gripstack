import type { LessonJson, QuestionJson } from "@gripstack/contract";

import { figureTexts, words } from "./lesson-texts";

function question(itemId: string): QuestionJson {
  return {
    itemId,
    situation: words(`The situation of ${itemId}.`),
    question: words(`The question of ${itemId}?`),
    options: ["first", "second", "third"].map((id) => ({
      id,
      text: words(`The ${id} option`),
      code: null,
      reason: words(`The reason of the ${id} option.`),
    })),
    answer: "second",
  };
}

/** Two slides of `slow-database`, which have figures, two questions, and a finish. */
export function sampleLesson(
  finish: LessonJson["finish"] = {
    kind: "practice",
    questions: [question("practice-1"), question("practice-2")],
  },
): LessonJson {
  return {
    slug: "slow-database",
    language: "en",
    change: "growth",
    title: "A sample",
    lecture: figureTexts("slow-database", "en")
      .slice(0, 2)
      .map(({ slide, texts }) => ({
        id: slide,
        heading: words(`The heading of ${slide}`),
        text: words(`The text of \`${slide}\`.`),
        figure: texts,
        code: null,
      })),
    quiz: [question("quiz-1"), question("quiz-2")],
    finish,
  };
}
