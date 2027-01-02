import {
  type ChallengeJson,
  type FinishJson,
  type LessonJson,
  type SlideJson,
} from "@gripstack/contract";

import {
  isAnswered,
  pickOption,
  type QuestionStep,
  startQuestion,
} from "./question.ts";

export interface SlideStep {
  readonly kind: "slide";
  readonly part: "lecture";
  readonly slide: SlideJson;
}

export interface ChallengeStep {
  readonly kind: "challenge";
  readonly part: "finish";
  readonly challenge: ChallengeJson;
}

/** One thing to read or to solve, with what the reader has done there. */
export type LessonStep = SlideStep | QuestionStep | ChallengeStep;

/** A lesson somebody is going through. Plain data: a copy of it is as good. */
export interface LessonState {
  /** Every step in order: the lecture, the quiz, the finish. */
  readonly steps: readonly LessonStep[];
  /** The index in `steps` of the one that is open. */
  readonly position: number;
}

/** What can happen in a lesson. */
export type LessonEvent =
  /** Go on to the next step, which takes that the open one is done. */
  | { readonly type: "next" }
  /**
   * Open any step by its index, done or not: the way back, and the way in from an
   * address.
   */
  | { readonly type: "open"; readonly position: number }
  /** Pick an option of the open question. */
  | { readonly type: "pick"; readonly option: string };

function finishSteps(finish: FinishJson): readonly LessonStep[] {
  switch (finish.kind) {
    case "challenge":
      return [{ kind: "challenge", part: "finish", challenge: finish.challenge }];
    case "practice":
      return finish.questions.map((question) => startQuestion("finish", question));
  }
}

/** A lesson at its first slide, with nothing done. */
export function startLesson(lesson: LessonJson): LessonState {
  return {
    steps: [
      ...lesson.lecture.map(
        (slide) => ({ kind: "slide", part: "lecture", slide }) as const,
      ),
      ...lesson.quiz.map((question) => startQuestion("quiz", question)),
      ...finishSteps(lesson.finish),
    ],
    position: 0,
  };
}

/** The step that is open. */
export function currentStep({ steps, position }: LessonState): LessonStep {
  const step = steps[position];
  if (step === undefined) {
    // The content build refuses such a lesson, and no event leads here.
    throw new RangeError("The lesson has no step to open.");
  }
  return step;
}

/** Whether the reader may go on: a slide always, a question once it is answered. */
export function isDone(step: LessonStep): boolean {
  switch (step.kind) {
    case "slide":
      return true;
    case "question":
      return isAnswered(step);
    case "challenge":
      return false;
  }
}

function openStep(state: LessonState, position: number): LessonState {
  return position === state.position || state.steps[position] === undefined
    ? state
    : { ...state, position };
}

function replaceStep(state: LessonState, step: LessonStep): LessonState {
  return step === state.steps[state.position]
    ? state
    : {
        ...state,
        steps: state.steps.map((other, index) =>
          index === state.position ? step : other,
        ),
      };
}

/**
 * The state after an event.
 *
 * @remarks
 * An event that does not fit the open step is no error: the same state comes back, the
 * very object, so that a caller can tell that nothing changed.
 */
export function advance(state: LessonState, event: LessonEvent): LessonState {
  const step = currentStep(state);
  switch (event.type) {
    case "next":
      return isDone(step) ? openStep(state, state.position + 1) : state;
    case "open":
      return openStep(state, event.position);
    case "pick":
      return step.kind === "question"
        ? replaceStep(state, pickOption(step, event.option))
        : state;
  }
}
