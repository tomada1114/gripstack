import type { LessonStep } from "@gripstack/player";

/** What a step is called in the address of a lesson, such as `btree` in `#btree`. */
export function stepId(step: LessonStep): string {
  switch (step.kind) {
    case "slide":
      return step.slide.id;
    case "question":
      return step.question.itemId;
    case "challenge":
      return step.challenge.itemId;
  }
}

/** The index of the step an address names. The first one for any other address. */
export function positionFrom(ids: readonly string[], hash: string): number {
  return Math.max(ids.indexOf(hash.replace(/^#/, "")), 0);
}

/** How many steps the lecture, the quiz and the finish have, in that order. */
export function partSizes(steps: readonly LessonStep[]): readonly number[] {
  return (["lecture", "quiz", "finish"] as const).map(
    (part) => steps.filter((step) => step.part === part).length,
  );
}
