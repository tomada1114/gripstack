import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { TextJson } from "@gripstack/contract";

/** The folder of the lessons, which holds one folder per theme. */
export const LESSONS = join(import.meta.dirname, "../../../lessons");

/** A lesson's text as its file spells it, with code between backticks. */
export function words(source: string): TextJson {
  return source
    .split("`")
    .map(
      (value, index) => ({ kind: index % 2 === 0 ? "text" : "code", value }) as const,
    )
    .filter(({ value }) => value !== "");
}

/** The figure texts of every slide of a lesson, as its text file has them. */
export function figureTexts(
  theme: string,
  language: string,
): { slide: string; texts: Record<string, TextJson> }[] {
  const file = join(LESSONS, theme, "text", `${language}.md`);
  return readFileSync(file, "utf8")
    .split(/^## /m)
    .filter((section) => section.startsWith("slide: "))
    .map((section) => ({
      slide: /^slide: (\S+)/.exec(section)?.[1] ?? "",
      texts: Object.fromEntries(
        [...section.matchAll(/^- figure (\S+): (.+)$/gm)].map(([, name = "", text]) => [
          name,
          words(text ?? ""),
        ]),
      ),
    }));
}
