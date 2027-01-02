import type {
  ChallengeJson,
  LessonJson,
  QuestionJson,
  RecordingJson,
  TestResultJson,
  TextJson,
  ThemeListJson,
} from "@gripstack/contract";

import type { Challenge } from "../entities/challenge.ts";
import type { Change, Curriculum, Theme } from "../entities/curriculum.ts";
import type { Lesson } from "../entities/lesson.ts";
import type { Question } from "../entities/question.ts";
import type { TestResults } from "../entities/recording.ts";
import { type DisplayLanguage, spansOf, type Wording } from "../entities/wording.ts";

// Every field is named here rather than spread from an entity, so that what a lesson
// keeps to itself, such as what a recording measured or what an option runs, is not
// published by accident.

type Say = (wording: Wording) => TextJson;

function sayByName(
  wordings: Readonly<Record<string, Wording>>,
  say: Say,
): Readonly<Record<string, TextJson>> {
  return Object.fromEntries(
    Object.entries(wordings).map(([name, wording]) => [name, say(wording)]),
  );
}

function presentCode(
  code: { readonly language: string; readonly source: string } | null,
): { readonly language: string; readonly source: string } | null {
  return code === null ? null : { language: code.language, source: code.source };
}

function presentQuestion(question: Question, say: Say): QuestionJson {
  return {
    itemId: question.id,
    situation: say(question.situation),
    question: say(question.question),
    options: question.options.map((option) => ({
      id: option.id,
      text: say(option.text),
      code: presentCode(option.code),
      reason: say(option.reason),
    })),
    answer: question.answer,
  };
}

function presentChallenge(challenge: Challenge, say: Say): ChallengeJson {
  return {
    itemId: challenge.id,
    heading: say(challenge.heading),
    task: say(challenge.task),
    pass: say(challenge.pass),
    fail: say(challenge.fail),
    tests: challenge.tests.map(({ id, text }) => ({ id, text: say(text) })),
    decisions: challenge.decisions.map((decision) => ({
      id: decision.id,
      text: say(decision.text),
      options: decision.options.map((option) => ({
        id: option.id,
        text: say(option.text),
        code: presentCode(option.code),
        reasons: sayByName(option.reasons, say),
      })),
    })),
    explanation: challenge.explanation.map(say),
  };
}

/** One lesson in one display language, under the name its theme has there. */
export function presentLesson(
  lesson: Lesson,
  { change, theme }: { readonly change: Change; readonly theme: Theme },
  language: DisplayLanguage,
): LessonJson {
  const say: Say = (wording) => spansOf(wording[language]);
  const { finish } = lesson;
  return {
    slug: lesson.slug,
    language,
    change: change.slug,
    title: theme.title[language],
    lecture: lesson.lecture.map((slide) => ({
      id: slide.id,
      heading: say(slide.heading),
      text: say(slide.text),
      figure: sayByName(slide.figure, say),
      code: presentCode(slide.code),
    })),
    quiz: lesson.quiz.map((question) => presentQuestion(question, say)),
    finish:
      finish.kind === "challenge"
        ? { kind: "challenge", challenge: presentChallenge(finish.challenge, say) }
        : {
            kind: "practice",
            questions: finish.questions.map((item) => presentQuestion(item, say)),
          },
  };
}

/** Every theme in one display language; one without a lesson is only a name. */
export function presentThemeList(
  curriculum: Curriculum,
  lessons: readonly Lesson[],
  language: DisplayLanguage,
): ThemeListJson {
  const ready = new Set(lessons.map(({ slug }) => slug));
  return {
    language,
    changes: curriculum.changes.map(({ slug, themes }) => ({
      slug,
      themes: themes.map((theme) => {
        const title = theme.title[language];
        return ready.has(theme.slug)
          ? { status: "ready", slug: theme.slug, title }
          : { status: "preparing", title };
      }),
    })),
  };
}

function presentResults(
  results: TestResults,
): Readonly<Record<string, TestResultJson>> {
  return Object.fromEntries(
    Object.entries(results).map(([test, { pass }]) => [test, { pass }]),
  );
}

/** The results of a challenge, without what was measured to reach them. */
export function presentRecording({ id, recording }: Challenge): RecordingJson {
  return {
    itemId: id,
    source: { kind: recording.source.kind, product: recording.source.product },
    recordedAt: recording.recordedAt,
    before: presentResults(recording.before),
    runs: recording.runs.map(({ picks, tests }) => ({
      picks,
      tests: presentResults(tests),
    })),
  };
}
