import {
  byName,
  list,
  nullable,
  object,
  parse,
  type Parsed,
  string,
  variant,
} from "./decode.ts";
import { code, type CodeJson, text, type TextJson } from "./text.ts";

export interface SlideJson {
  readonly id: string;
  readonly heading: TextJson;
  readonly text: TextJson;
  /** The texts inside the slide's figure, by the name the figure asks for. */
  readonly figure: Readonly<Record<string, TextJson>>;
  readonly code: CodeJson | null;
}

export interface QuestionOptionJson {
  readonly id: string;
  readonly text: TextJson;
  readonly code: CodeJson | null;
  /** Shown when the option is picked, the answer included. */
  readonly reason: TextJson;
}

/** A question of the quiz or a practice question. */
export interface QuestionJson {
  /** What progress is stored against. Never changes and is never reused. */
  readonly itemId: string;
  readonly situation: TextJson;
  readonly question: TextJson;
  readonly options: readonly QuestionOptionJson[];
  /** The ID of the one option that is the answer. */
  readonly answer: string;
}

export interface ChallengeTestJson {
  readonly id: string;
  readonly text: TextJson;
}

export interface ChallengeOptionJson {
  readonly id: string;
  readonly text: TextJson;
  readonly code: CodeJson | null;
  /** Why the option fails a test, by the ID of that test. Empty for the answer. */
  readonly reasons: Readonly<Record<string, TextJson>>;
}

export interface DecisionJson {
  readonly id: string;
  readonly text: TextJson;
  readonly options: readonly ChallengeOptionJson[];
}

/**
 * A challenge without its results.
 *
 * @remarks
 * Which combination passes is not here: the recording says it, and a second copy could
 * disagree with what was run.
 */
export interface ChallengeJson {
  /** What progress is stored against, and the name of the recording's file. */
  readonly itemId: string;
  readonly heading: TextJson;
  /** What the reader has to do, in one line. */
  readonly task: TextJson;
  /** The word for a test that passes, such as "Fast". */
  readonly pass: TextJson;
  /** The word for a test that fails, such as "Slow". */
  readonly fail: TextJson;
  readonly tests: readonly ChallengeTestJson[];
  readonly decisions: readonly DecisionJson[];
  /** Why the design works, by paragraph. Shown when cleared. */
  readonly explanation: readonly TextJson[];
}

export type FinishJson =
  | { readonly kind: "challenge"; readonly challenge: ChallengeJson }
  | { readonly kind: "practice"; readonly questions: readonly QuestionJson[] };

/** One lesson in one display language. */
export interface LessonJson {
  /** The theme's slug, as in the URL. */
  readonly slug: string;
  readonly language: string;
  /** The slug of the change the theme prepares for, such as `growth`. */
  readonly change: string;
  readonly title: string;
  readonly lecture: readonly SlideJson[];
  readonly quiz: readonly QuestionJson[];
  readonly finish: FinishJson;
}

const question = object<QuestionJson>({
  itemId: string,
  situation: text,
  question: text,
  options: list(
    object<QuestionOptionJson>({
      id: string,
      text,
      code: nullable(code),
      reason: text,
    }),
  ),
  answer: string,
});

const challenge = object<ChallengeJson>({
  itemId: string,
  heading: text,
  task: text,
  pass: text,
  fail: text,
  tests: list(object<ChallengeTestJson>({ id: string, text })),
  decisions: list(
    object<DecisionJson>({
      id: string,
      text,
      options: list(
        object<ChallengeOptionJson>({
          id: string,
          text,
          code: nullable(code),
          reasons: byName(text),
        }),
      ),
    }),
  ),
  explanation: list(text),
});

const lesson = object<LessonJson>({
  slug: string,
  language: string,
  change: string,
  title: string,
  lecture: list(
    object<SlideJson>({
      id: string,
      heading: text,
      text,
      figure: byName(text),
      code: nullable(code),
    }),
  ),
  quiz: list(question),
  finish: variant<"kind", FinishJson>("kind", {
    challenge: object({ kind: () => "challenge" as const, challenge }),
    practice: object({ kind: () => "practice" as const, questions: list(question) }),
  }),
});

/** Check the JSON of one lesson. */
export function parseLesson(value: unknown): Parsed<LessonJson> {
  return parse(lesson, value);
}
