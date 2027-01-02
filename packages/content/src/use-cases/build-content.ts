import { type Checked, type Violation, violationsOf } from "../entities/checked.ts";
import {
  checkLessons,
  createCurriculum,
  type Curriculum,
  type CurriculumDraft,
} from "../entities/curriculum.ts";
import { createLesson, type Lesson, type LessonDraft } from "../entities/lesson.ts";

/** What can keep a lesson from being read at all, before any rule is looked at. */
export interface SourceViolation extends Omit<Violation, "rule"> {
  readonly rule: "source-malformed" | "source-missing" | "source-unused";
}

/** A lesson that exists, whether or not it can be read. */
export interface LessonEntry {
  readonly slug: string;
  /** Its writer has marked it as not ready to be published. */
  readonly unfinished: boolean;
  readonly read: () => Checked<LessonDraft, SourceViolation>;
}

/** Where the lessons are kept. */
export interface LessonSource {
  readonly curriculum: () => Checked<CurriculumDraft, SourceViolation>;
  readonly lessons: () => readonly LessonEntry[];
}

/** Everything there is to publish, with every rule kept. */
export interface Content {
  readonly curriculum: Curriculum;
  readonly lessons: readonly Lesson[];
}

/** Where the content goes. */
export interface ContentSink {
  /** Replace what was published before. */
  readonly publish: (content: Content) => void;
}

/** A broken rule and the lesson it was broken in, or `themes` for the curriculum. */
export interface BrokenRule extends Omit<Violation, "rule"> {
  readonly lesson: string;
  readonly rule: (Violation | SourceViolation)["rule"];
}

export type BuildResult =
  | { readonly ok: true; readonly content: Content }
  | { readonly ok: false; readonly broken: readonly BrokenRule[] };

function brokenIn(
  lesson: string,
  result: Checked<unknown, Violation | SourceViolation>,
): readonly BrokenRule[] {
  return violationsOf(result).map((violation) => ({ lesson, ...violation }));
}

/** Read one thing and check it, with whichever of the two fails first. */
function readAndCheck<Draft, T>(
  draft: Checked<Draft, SourceViolation>,
  check: (draft: Draft) => Checked<T>,
): Checked<T, Violation | SourceViolation> {
  return draft.ok ? check(draft.value) : draft;
}

/**
 * Publish every finished lesson, or nothing and say why.
 *
 * @remarks
 * All lessons are checked before the first is published, so a broken one never leaves
 * half of the content behind.
 */
export function buildContent(
  source: LessonSource,
  sink: ContentSink,
  options: { readonly includeUnfinished: boolean },
): BuildResult {
  const curriculum = readAndCheck(source.curriculum(), createCurriculum);
  const lessons = source
    .lessons()
    .filter(({ unfinished }) => options.includeUnfinished || !unfinished)
    .map(({ slug, read }) => ({ slug, lesson: readAndCheck(read(), createLesson) }));

  const valid = lessons.flatMap(({ lesson }) => (lesson.ok ? [lesson.value] : []));
  const broken = [
    ...brokenIn("themes", curriculum),
    ...lessons.flatMap(({ slug, lesson }) => brokenIn(slug, lesson)),
    ...(curriculum.ok
      ? violationsOf(checkLessons(curriculum.value, valid)).map((violation) => ({
          lesson: violation.at,
          ...violation,
        }))
      : []),
  ];
  if (!curriculum.ok || broken.length > 0) {
    return { ok: false, broken };
  }

  const content = { curriculum: curriculum.value, lessons: valid };
  sink.publish(content);
  return { ok: true, content };
}
