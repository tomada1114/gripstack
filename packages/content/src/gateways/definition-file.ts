import { parse } from "yaml";

import { boolean, fields, list, malformed, optional, string } from "./fields.ts";

/** A slide, by its ID and the file of code it shows. */
export interface SlideEntry {
  readonly id: string;
  readonly code: string | null;
}

export interface QuestionEntry {
  readonly id: string;
  readonly options: readonly { readonly id: string; readonly code: string | null }[];
  readonly answer: string;
}

export interface ChallengeEntry {
  readonly id: string;
  readonly tests: readonly string[];
  readonly decisions: readonly {
    readonly id: string;
    readonly options: readonly {
      readonly id: string;
      readonly code: string | null;
      readonly run: string | null;
    }[];
    readonly answer: string;
  }[];
}

/** The content of a `lesson.yaml`. */
export interface DefinitionFile {
  readonly unfinished: boolean;
  readonly lecture: readonly SlideEntry[];
  readonly quiz: readonly QuestionEntry[];
  readonly challenge: ChallengeEntry | null;
  readonly practice: readonly QuestionEntry[] | null;
  readonly retired: readonly string[];
}

/** A file in `code/`, by its name alone: nothing outside that folder is ever read. */
function codeName(value: unknown, at: string): string {
  const name = string(value, at);
  return /^[a-z0-9-]+\.[a-z]+$/.test(name) ? name : malformed(at, name);
}

const code = optional(codeName, null);

const questions = list(
  fields<QuestionEntry>({
    id: string,
    options: list(fields<QuestionEntry["options"][number]>({ id: string, code })),
    answer: string,
  }),
);

const challenge = fields<ChallengeEntry>({
  id: string,
  tests: list(string),
  decisions: list(
    fields<ChallengeEntry["decisions"][number]>({
      id: string,
      options: list(
        fields<ChallengeEntry["decisions"][number]["options"][number]>({
          id: string,
          code,
          run: code,
        }),
      ),
      answer: string,
    }),
  ),
});

const definition = fields<DefinitionFile>({
  unfinished: optional(boolean, false),
  lecture: list(fields<SlideEntry>({ id: string, code })),
  quiz: questions,
  challenge: optional(challenge, null),
  practice: optional(questions, null),
  retired: optional(list(string), []),
});

/** Parse YAML, with the place of a syntax error instead of its stack. */
export function parseYaml(source: string, file: string): unknown {
  try {
    return parse(source);
  } catch (error) {
    return malformed(
      file,
      error instanceof Error ? (error.message.split("\n", 1)[0] ?? "") : "no YAML",
    );
  }
}

export function readDefinition(source: string): DefinitionFile {
  return definition(parseYaml(source, "lesson.yaml"), "lesson.yaml");
}

/**
 * The challenge of a `lesson.yaml` alone, whatever the rest of the file says: a
 * challenge is recorded before the other parts of a lesson are written.
 */
export function readChallengeEntry(source: string): ChallengeEntry {
  const file = parseYaml(source, "lesson.yaml");
  const entry =
    typeof file === "object" && file !== null && "challenge" in file
      ? file.challenge
      : undefined;
  return challenge(entry, "lesson.yaml.challenge");
}
