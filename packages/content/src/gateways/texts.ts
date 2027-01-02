import { DISPLAY_LANGUAGES, type DisplayLanguage } from "../entities/wording.ts";
import type { WordingDraft } from "../entities/wording.ts";
import type { SourceViolation } from "../use-cases/build-content.ts";
import type { TextFile } from "./text-file.ts";

/** Looks texts up in every display language at once, and remembers which were asked for. */
export interface Texts {
  readonly one: (section: string, name: string) => WordingDraft;
  /** A text of several paragraphs. */
  readonly paragraphs: (section: string, name: string) => readonly WordingDraft[];
  /** Every text whose name is `kind` and a word, by that word. */
  readonly named: (
    section: string,
    kind: string,
  ) => Readonly<Record<string, WordingDraft>>;
  /** The texts that belong to no part of the lesson. */
  readonly unused: () => readonly SourceViolation[];
}

export function createTexts(files: Readonly<Record<DisplayLanguage, TextFile>>): Texts {
  const asked = new Set<string>();

  const paragraphs: Texts["paragraphs"] = (section, name) => {
    asked.add(section).add(`${section} / ${name}`);
    const found = DISPLAY_LANGUAGES.map(
      (language) => [language, files[language].get(section)?.get(name) ?? []] as const,
    );
    const count = Math.max(...found.map(([, lines]) => lines.length));
    return Array.from({ length: count }, (_, index) =>
      Object.fromEntries(
        found.flatMap(([language, lines]) => {
          const line = lines[index];
          return line === undefined ? [] : [[language, line]];
        }),
      ),
    );
  };
  const one: Texts["one"] = (section, name) => paragraphs(section, name)[0] ?? {};

  return {
    one,
    paragraphs,
    named: (section, kind) => {
      const names = DISPLAY_LANGUAGES.flatMap((language) => [
        ...(files[language].get(section)?.keys() ?? []),
      ]).filter((name) => name.startsWith(`${kind} `));
      return Object.fromEntries(
        names.map((name) => [name.slice(kind.length + 1), one(section, name)]),
      );
    },
    unused: () =>
      DISPLAY_LANGUAGES.flatMap((language) =>
        [...files[language]].flatMap(([section, texts]) =>
          [section, ...[...texts.keys()].map((name) => `${section} / ${name}`)]
            .filter((place) => !asked.has(place))
            .map((found) => ({
              rule: "source-unused" as const,
              at: `text/${language}.md`,
              found,
            })),
        ),
      ),
  };
}
