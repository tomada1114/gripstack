import type { ChallengeDraft } from "../entities/challenge.ts";
import type { CodeFileDraft } from "../entities/code-file.ts";
import type { FinishDraft, LessonDraft } from "../entities/lesson.ts";
import type { QuestionDraft } from "../entities/question.ts";
import type { RecordingFile } from "../entities/recording.ts";
import type {
  ChallengeEntry,
  DefinitionFile,
  QuestionEntry,
} from "./definition-file.ts";
import { malformed } from "./fields.ts";
import type { Texts } from "./texts.ts";

/** The files beside `lesson.yaml`, which it refers to by name. */
export interface LessonParts {
  readonly texts: Texts;
  readonly code: (name: string | null) => CodeFileDraft | null;
  readonly recording: RecordingFile | null;
}

function assembleQuestion(
  entry: QuestionEntry,
  { texts, code }: LessonParts,
): QuestionDraft {
  const section = `question: ${entry.id}`;
  return {
    id: entry.id,
    situation: texts.one(section, "situation"),
    question: texts.one(section, "question"),
    options: entry.options.map((option) => {
      const place = `${section} / option: ${option.id}`;
      return {
        id: option.id,
        text: texts.one(place, "text"),
        reason: texts.one(place, "reason"),
        code: code(option.code),
      };
    }),
    answer: entry.answer,
  };
}

function assembleChallenge(
  entry: ChallengeEntry,
  { texts, code, recording }: LessonParts,
): ChallengeDraft {
  const section = `challenge: ${entry.id}`;
  return {
    id: entry.id,
    heading: texts.one(section, "heading"),
    task: texts.one(section, "task"),
    pass: texts.one(section, "pass"),
    fail: texts.one(section, "fail"),
    tests: entry.tests.map((id) => ({
      id,
      text: texts.one(`${section} / test: ${id}`, "text"),
    })),
    decisions: entry.decisions.map((decision) => {
      const place = `${section} / decision: ${decision.id}`;
      return {
        id: decision.id,
        text: texts.one(place, "text"),
        options: decision.options.map((option) => ({
          id: option.id,
          text: texts.one(`${place} / option: ${option.id}`, "text"),
          code: code(option.code),
          run: code(option.run),
          reasons: texts.named(`${place} / option: ${option.id}`, "reason"),
        })),
        answer: decision.answer,
      };
    }),
    explanation: texts.paragraphs(section, "explanation"),
    recording,
  };
}

function assembleFinish(definition: DefinitionFile, parts: LessonParts): FinishDraft {
  const { challenge, practice } = definition;
  if (challenge !== null && practice === null) {
    return { kind: "challenge", challenge: assembleChallenge(challenge, parts) };
  }
  if (practice !== null && challenge === null) {
    return {
      kind: "practice",
      questions: practice.map((entry) => assembleQuestion(entry, parts)),
    };
  }
  return malformed(
    "lesson.yaml",
    challenge === null
      ? "no finish: neither challenge nor practice"
      : "two finishes: both challenge and practice",
  );
}

/** Bring the definition, the texts, the code and the recording of a lesson together. */
export function assembleLesson(
  slug: string,
  definition: DefinitionFile,
  parts: LessonParts,
): LessonDraft {
  return {
    slug,
    lecture: definition.lecture.map(({ id, code }) => ({
      id,
      heading: parts.texts.one(`slide: ${id}`, "heading"),
      text: parts.texts.one(`slide: ${id}`, "text"),
      figure: parts.texts.named(`slide: ${id}`, "figure"),
      code: parts.code(code),
    })),
    quiz: definition.quiz.map((entry) => assembleQuestion(entry, parts)),
    finish: assembleFinish(definition, parts),
    retired: definition.retired,
  };
}
