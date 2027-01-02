import { malformed } from "./fields.ts";

/**
 * The texts of one display language: by section, such as
 * `challenge: orders-slow / decision: history`, and then by name.
 */
export type TextFile = ReadonlyMap<string, ReadonlyMap<string, readonly string[]>>;

const HEADING = /^(#{2,4}) ([a-z]+: [a-z0-9-]+)$/;
const TEXT = /^- ([a-z]+(?: [a-z0-9-]+)?): (.+)$/;

/** The one text that has paragraphs, each on a line of its own. */
const PARAGRAPHS = "explanation";

/**
 * Read a text file: headings name the part of the lesson, and under them stands one text
 * per line, as `- name: text`.
 */
export function readTextFile(source: string, file: string): TextFile {
  const sections = new Map<string, Map<string, string[]>>();
  let path: readonly string[] = [];

  for (const [index, line] of source.split("\n").entries()) {
    const at = `${file}:${String(index + 1)}`;
    if (line.trim() === "") {
      continue;
    }

    const [, marks = "", heading = ""] = HEADING.exec(line) ?? [];
    if (heading !== "") {
      const depth = marks.length - 2;
      if (depth > path.length) {
        malformed(at, `${line}, which skips a level`);
      }
      path = [...path.slice(0, depth), heading];
      if (sections.has(path.join(" / "))) {
        malformed(at, `a second ${path.join(" / ")}`);
      }
      sections.set(path.join(" / "), new Map());
      continue;
    }

    const [, name = "", text = ""] = TEXT.exec(line) ?? [];
    const section = sections.get(path.join(" / "));
    if (name === "" || section === undefined) {
      malformed(at, line);
    }
    const before = section.get(name) ?? [];
    if (before.length > 0 && name !== PARAGRAPHS) {
      malformed(at, `a second ${name}`);
    }
    section.set(name, [...before, text.trim()]);
  }
  return sections;
}
