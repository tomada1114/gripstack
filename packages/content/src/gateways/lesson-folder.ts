import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  type ChallengeDefinition,
  createChallengeDefinition,
} from "../entities/challenge-definition.ts";
import type { Checked, Violation } from "../entities/checked.ts";
import type { CodeFileDraft } from "../entities/code-file.ts";
import type { LessonDraft } from "../entities/lesson.ts";
import type { LessonEntry, SourceViolation } from "../use-cases/build-content.ts";
import { assembleLesson } from "./assemble-lesson.ts";
import { readChallengeEntry, readDefinition } from "./definition-file.ts";
import { missing, reading } from "./fields.ts";
import { readRecord } from "./record-file.ts";
import { readTextFile } from "./text-file.ts";
import { createTexts } from "./texts.ts";

const DEFINITION = "lesson.yaml";
const RECORD = "record.json";

/**
 * Read a file of a lesson, which is named relative to the folder in every message. A
 * checkout on Windows may have given its lines another ending than the one in git.
 */
function readFile(folder: string, name: string): string {
  const file = path.join(folder, name);
  return existsSync(file)
    ? readFileSync(file, "utf8").replaceAll("\r\n", "\n")
    : missing(name);
}

/** Reads files of `code/`, and remembers which. */
function createCodeReader(folder: string) {
  const read = new Set<string>();
  return {
    read: (name: string | null): CodeFileDraft | null => {
      if (name === null) {
        return null;
      }
      read.add(name);
      return { name, source: readFile(folder, `code/${name}`) };
    },
    /** A file no part of the lesson names would escape every rule. */
    unused: (): readonly SourceViolation[] => {
      const code = path.join(folder, "code");
      return (existsSync(code) ? readdirSync(code).sort() : [])
        .filter((name) => !name.startsWith(".") && !read.has(name))
        .map((name) => ({
          rule: "source-unused",
          at: DEFINITION,
          found: `code/${name}`,
        }));
    },
  };
}

function readLesson(folder: string): Checked<LessonDraft, SourceViolation> {
  const result = reading(() => {
    const definition = readDefinition(readFile(folder, DEFINITION));
    const texts = createTexts({
      ja: readTextFile(readFile(folder, "text/ja.md"), "text/ja.md"),
      en: readTextFile(readFile(folder, "text/en.md"), "text/en.md"),
    });
    const code = createCodeReader(folder);
    const lesson = assembleLesson(path.basename(folder), definition, {
      texts,
      code: code.read,
      // A challenge that was never recorded is a broken rule, not a missing file.
      recording: existsSync(path.join(folder, RECORD))
        ? readRecord(readFile(folder, RECORD))
        : null,
    });
    return { lesson, unused: [...texts.unused(), ...code.unused()] };
  });
  if (!result.ok) {
    return result;
  }
  const { lesson, unused } = result.value;
  return unused.length === 0
    ? { ok: true, value: lesson }
    : { ok: false, violations: unused };
}

/** A lesson in its folder, whose name is the slug of the theme. */
export function openLesson(folder: string): LessonEntry {
  const definition = reading(() => readDefinition(readFile(folder, DEFINITION)));
  return {
    slug: path.basename(folder),
    unfinished: definition.ok && definition.value.unfinished,
    read: () => readLesson(folder),
  };
}

/**
 * Read what a challenge asks, and nothing else of its lesson.
 *
 * @remarks
 * For recording: the texts, the lecture, the quiz and the recording itself may not exist
 * yet.
 *
 * @param folder - The folder of the lesson, such as `lessons/slow-database`.
 */
export function readChallenge(
  folder: string,
): Checked<ChallengeDefinition, Violation | SourceViolation> {
  const draft = reading(() => {
    const entry = readChallengeEntry(readFile(folder, DEFINITION));
    const code = createCodeReader(folder);
    return {
      id: entry.id,
      tests: entry.tests.map((id) => ({ id })),
      decisions: entry.decisions.map((decision) => ({
        ...decision,
        options: decision.options.map(({ id, run }) => ({ id, run: code.read(run) })),
      })),
    };
  });
  return draft.ok ? createChallengeDefinition(draft.value) : draft;
}
