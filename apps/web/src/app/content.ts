import { readFileSync } from "node:fs";
import path from "node:path";

import {
  contentPaths,
  type LessonJson,
  type Parsed,
  parseLesson,
  parseThemeList,
  type ThemeListJson,
} from "@gripstack/contract";

/** A published JSON file is missing, or is not in the shape this build reads. */
export class ContentError extends Error {
  /** Literal, not `string`: this is what a caller narrows on. */
  readonly code = "ERR_CONTENT_READ" as const;

  /** The address of the file, from the root of the site. */
  readonly path: string;

  constructor(path: string, options: ErrorOptions) {
    super(
      `${path} could not be read. \`pnpm content:build\` writes it from lessons/.`,
      options,
    );
    this.name = "ContentError";
    this.path = path;
  }
}

/** Next.js runs in `apps/web/`, whichever folder its command was given in. */
function read<T>(address: string, parse: (value: unknown) => Parsed<T>): T {
  let value: unknown;
  try {
    value = JSON.parse(
      readFileSync(path.join(process.cwd(), "public", address), "utf8"),
    );
  } catch (cause) {
    throw new ContentError(address, { cause });
  }
  const parsed = parse(value);
  if (!parsed.ok) {
    throw new ContentError(address, { cause: parsed.error });
  }
  return parsed.value;
}

/** Every theme, in one display language. */
export function readThemeList(language: string): ThemeListJson {
  return read(contentPaths.themeList(language), parseThemeList);
}

/** The lesson of one theme, in one display language. */
export function readLesson(language: string, slug: string): LessonJson {
  return read(contentPaths.lesson(language, slug), parseLesson);
}
