import {
  alsoCheck,
  type Branded,
  checked,
  type Checked,
  checkedList,
  checkedObject,
  countViolations,
  type Violation,
} from "./checked.ts";
import { type Challenge, type ChallengeDraft, createChallenge } from "./challenge.ts";
import { createId, duplicateIds, type ItemId, type ThemeSlug } from "./ids.ts";
import { createQuestion, type Question, type QuestionDraft } from "./question.ts";
import { createSlide, type Slide, type SlideDraft } from "./slide.ts";

export type FinishDraft =
  | { readonly kind: "challenge"; readonly challenge: ChallengeDraft }
  | { readonly kind: "practice"; readonly questions: readonly QuestionDraft[] };

/** A lesson as written, before any rule was checked. */
export interface LessonDraft {
  readonly slug: string;
  readonly lecture: readonly SlideDraft[];
  readonly quiz: readonly QuestionDraft[];
  readonly finish: FinishDraft;
  /** The IDs of items this lesson once had. */
  readonly retired: readonly string[];
}

export type Finish =
  | { readonly kind: "challenge"; readonly challenge: Challenge }
  | { readonly kind: "practice"; readonly questions: readonly Question[] };

interface LessonParts {
  readonly slug: ThemeSlug;
  readonly lecture: readonly Slide[];
  readonly quiz: readonly Question[];
  readonly finish: Finish;
  readonly retired: readonly ItemId[];
}

/**
 * The lesson of one theme, which is the aggregate: its parts are reached through it, and
 * only {@link createLesson} hands one out, so whoever holds a `Lesson` holds a valid one.
 */
export type Lesson = Branded<LessonParts, "Lesson">;

const SLIDES = [3, 6] as const;
const QUIZ = [3, 5] as const;
const PRACTICE = [2, 3] as const;

function createFinish(draft: FinishDraft): Checked<Finish> {
  if (draft.kind === "challenge") {
    const challenge = createChallenge(draft.challenge);
    return challenge.ok
      ? checked({ kind: "challenge", challenge: challenge.value }, [])
      : challenge;
  }
  const questions = checkedList(
    draft.questions.map((question) => createQuestion(question, "practice")),
  );
  const count = countViolations(
    "practice-count",
    "practice",
    draft.questions.length,
    PRACTICE,
  );
  return questions.ok
    ? checked({ kind: "practice", questions: questions.value }, count)
    : alsoCheck(questions, count);
}

/** The ID of every item a lesson has, in order. */
export function itemIdsOf(lesson: Lesson): readonly ItemId[] {
  const { finish } = lesson;
  return [
    ...lesson.quiz.map(({ id }) => id),
    ...(finish.kind === "challenge"
      ? [finish.challenge.id]
      : finish.questions.map(({ id }) => id)),
  ];
}

/** A file used in two places is checked twice and reported once. */
function withoutRepeats(violations: readonly Violation[]): readonly Violation[] {
  return [...new Map(violations.map((item) => [JSON.stringify(item), item])).values()];
}

/** Check a lesson against every rule, and report all that it breaks at once. */
export function createLesson(draft: LessonDraft): Checked<Lesson> {
  const items = [
    ...draft.quiz.map(({ id }) => id),
    ...(draft.finish.kind === "challenge"
      ? [draft.finish.challenge.id]
      : draft.finish.questions.map(({ id }) => id)),
    ...draft.retired,
  ];
  const parts = alsoCheck(
    checkedObject<LessonParts>({
      slug: createId(draft.slug, "the folder"),
      lecture: checkedList(draft.lecture.map(createSlide)),
      quiz: checkedList(draft.quiz.map((item) => createQuestion(item, "quiz"))),
      finish: createFinish(draft.finish),
      retired: checkedList(draft.retired.map((id) => createId(id, "retired"))),
    }),
    [
      ...countViolations("slide-count", "lecture", draft.lecture.length, SLIDES),
      ...countViolations("question-count", "quiz", draft.quiz.length, QUIZ),
      ...duplicateIds(
        draft.lecture.map(({ id }) => id),
        "lecture",
      ),
      ...duplicateIds(items, "items", "item-id-reused"),
    ],
  );
  return parts.ok
    ? checked(parts.value as Lesson, [])
    : { ok: false, violations: withoutRepeats(parts.violations) };
}
