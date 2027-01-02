import { type QuestionJson, type QuestionOptionJson } from "@gripstack/contract";

/** A question of the quiz or a practice question, and what was picked there. */
export interface QuestionStep {
  readonly kind: "question";
  readonly part: "quiz" | "finish";
  readonly question: QuestionJson;
  /** The option picked last. */
  readonly picked: string | null;
  /** Every option that was picked, in that order, each with the reason to show. */
  readonly opened: readonly QuestionOptionJson[];
  /** `null` until the first pick. No later pick changes it. */
  readonly firstPickWasAnswer: boolean | null;
}

export function startQuestion(
  part: QuestionStep["part"],
  question: QuestionJson,
): QuestionStep {
  return {
    kind: "question",
    part,
    question,
    picked: null,
    opened: [],
    firstPickWasAnswer: null,
  };
}

/** Pick an option. It may be any of them, before the answer was picked and after. */
export function pickOption(step: QuestionStep, id: string): QuestionStep {
  const option = step.question.options.find((candidate) => candidate.id === id);
  if (option === undefined || id === step.picked) {
    return step;
  }
  return {
    ...step,
    picked: id,
    opened: step.opened.some((other) => other.id === id)
      ? step.opened
      : [...step.opened, option],
    firstPickWasAnswer: step.firstPickWasAnswer ?? id === step.question.answer,
  };
}

/** Whether the answer was picked. */
export function isAnswered({ question, opened }: QuestionStep): boolean {
  return opened.some(({ id }) => id === question.answer);
}
