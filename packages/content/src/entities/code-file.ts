import { type Branded, type Checked, checked, type Violation } from "./checked.ts";

/** A file under the lesson's `code/`, as read. */
export interface CodeFileDraft {
  /** Such as `user-created.sql`. */
  readonly name: string;
  readonly source: string;
}

export type CodeLanguage = "sql" | "typescript";

/** Code that fits the screen and explains nothing: explanation is text. */
export type CodeFile = Branded<
  CodeFileDraft & { readonly language: CodeLanguage },
  "CodeFile"
>;

const MAX_LINES = 12;
const MAX_WIDTH = 40;

const LANGUAGES = [
  { extension: ".sql", language: "sql", comment: /--|\/\*/ },
  { extension: ".ts", language: "typescript", comment: /\/\/|\/\*/ },
] as const;

/** String literals, which may hold what looks like the start of a comment. */
const LITERAL = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;

/** Check one file of code. */
export function createCodeFile(draft: CodeFileDraft): Checked<CodeFile> {
  const at = `code/${draft.name}`;
  const known = LANGUAGES.find(({ extension }) => draft.name.endsWith(extension));
  if (known === undefined) {
    return checked(draft as CodeFile, [
      { rule: "code-language", at, found: "neither .sql nor .ts" },
    ]);
  }

  const source = draft.source.trimEnd();
  const lines = source.split("\n");
  const violations: Violation[] = [];
  if (source === "") {
    violations.push({ rule: "code-empty", at, found: "no code" });
  }
  if (lines.length > MAX_LINES) {
    violations.push({
      rule: "code-too-many-lines",
      at,
      found: `${String(lines.length)} lines, more than ${String(MAX_LINES)}`,
    });
  }
  for (const [index, line] of lines.entries()) {
    const where = `${at}:${String(index + 1)}`;
    if (line.length > MAX_WIDTH) {
      violations.push({
        rule: "code-too-wide",
        at: where,
        found: `${String(line.length)} characters, more than ${String(MAX_WIDTH)}`,
      });
    }
    if (/[^\x20-\x7e]/.test(line)) {
      violations.push({ rule: "code-not-ascii", at: where, found: line });
    }
  }
  const comment = known.comment.exec(source.replace(LITERAL, "''"));
  if (comment !== null) {
    violations.push({ rule: "code-comment", at, found: comment[0] });
  }
  return checked(
    { name: draft.name, source, language: known.language } as CodeFile,
    violations,
  );
}

/** Check the file a slide or an option names, when it names one. */
export function createOptionalCode(
  draft: CodeFileDraft | null,
): Checked<CodeFile | null> {
  return draft === null ? checked(null, []) : createCodeFile(draft);
}
