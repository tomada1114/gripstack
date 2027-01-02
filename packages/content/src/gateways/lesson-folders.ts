import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import type { CurriculumDraft } from "../entities/curriculum.ts";
import type { LessonSource } from "../use-cases/build-content.ts";
import { parseYaml } from "./definition-file.ts";
import { fields, list, missing, reading, string } from "./fields.ts";
import { openLesson } from "./lesson-folder.ts";

const THEMES = "themes.yaml";

interface ThemeEntry {
  readonly slug: string;
  readonly ja: string;
  readonly en: string;
}

const curriculum = fields<CurriculumDraft>({
  changes: list(
    fields<CurriculumDraft["changes"][number]>({
      slug: string,
      themes: list((value, at) => {
        const { slug, ja, en } = fields<ThemeEntry>({
          slug: string,
          ja: string,
          en: string,
        })(value, at);
        return { slug, title: { ja, en } };
      }),
    }),
  ),
});

/** The lessons under one folder: `themes.yaml`, and a folder for each lesson. */
export function createLessonFolders(root: string): LessonSource {
  return {
    curriculum: () =>
      reading(() => {
        const file = path.join(root, THEMES);
        const source = existsSync(file) ? readFileSync(file, "utf8") : missing(THEMES);
        return curriculum(parseYaml(source, THEMES), THEMES);
      }),
    lessons: () =>
      (existsSync(root) ? readdirSync(root, { withFileTypes: true }) : [])
        .filter((entry) => entry.isDirectory())
        .map(({ name }) => name)
        .sort()
        .map((name) => openLesson(path.join(root, name))),
  };
}
