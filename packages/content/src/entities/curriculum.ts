import {
  alsoCheck,
  type Branded,
  checked,
  type Checked,
  checkedList,
  checkedObject,
  type Violation,
} from "./checked.ts";
import { createId, duplicateIds, type ThemeSlug } from "./ids.ts";
import { itemIdsOf, type Lesson } from "./lesson.ts";
import { createWording, type Wording, type WordingDraft } from "./wording.ts";

export interface CurriculumDraft {
  readonly changes: readonly {
    readonly slug: string;
    readonly themes: readonly { readonly slug: string; readonly title: WordingDraft }[];
  }[];
}

export type ChangeSlug = Branded<string, "ChangeSlug">;

/** Something an engineer has to decide at work. Its lesson may not exist yet. */
export interface Theme {
  readonly slug: ThemeSlug;
  readonly title: Wording;
}

/** One kind of change that a design has to withstand, and its themes in order. */
export interface Change {
  readonly slug: ChangeSlug;
  readonly themes: readonly Theme[];
}

/** Every theme under the change it prepares for. */
export interface Curriculum {
  readonly changes: readonly Change[];
}

export function createCurriculum(draft: CurriculumDraft): Checked<Curriculum> {
  const changes = checkedList(
    draft.changes.map((change) =>
      checkedObject<Change>({
        slug: createId(change.slug, `change/${change.slug}`),
        themes: checkedList(
          change.themes.map((theme) =>
            checkedObject<Theme>({
              slug: createId(theme.slug, `theme/${theme.slug}`),
              title: createWording(theme.title, "title", `theme/${theme.slug}/title`),
            }),
          ),
        ),
      }),
    ),
  );
  const themes = draft.changes.flatMap((change) => change.themes);
  return alsoCheck(checkedObject<Curriculum>({ changes }), [
    ...duplicateIds(
      draft.changes.map(({ slug }) => slug),
      "changes",
    ),
    ...duplicateIds(
      themes.map(({ slug }) => slug),
      "themes",
    ),
  ]);
}

/**
 * Check what no lesson can see on its own: each belongs to a theme of the curriculum,
 * and no two of them share an item ID, a retired one included.
 */
export function checkLessons(
  curriculum: Curriculum,
  lessons: readonly Lesson[],
): Checked<readonly Lesson[]> {
  const listed = curriculum.changes.flatMap(({ themes }) =>
    themes.map(({ slug }) => slug),
  );
  const owners = new Map<string, ThemeSlug>();
  const violations: Violation[] = [];
  for (const lesson of lessons) {
    if (!listed.includes(lesson.slug)) {
      violations.push({
        rule: "theme-unlisted",
        at: lesson.slug,
        found: "no theme of this name",
      });
    }
    for (const id of [...itemIdsOf(lesson), ...lesson.retired]) {
      const owner = owners.get(id);
      if (owner !== undefined) {
        violations.push({
          rule: "item-id-reused",
          at: lesson.slug,
          found: `${id}, which belongs to ${owner}`,
        });
      }
      owners.set(id, owner ?? lesson.slug);
    }
  }
  return checked(lessons, violations);
}
