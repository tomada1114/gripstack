import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { LOCALES } from "../src/i18n/locales";

import { LESSONS } from "./lesson-texts";

// FB-1: a pick is answered with its reason and never with a verdict. The screen has no
// text of its own, so these files hold every word that could be one. "Something went
// wrong" is about the site and answers no pick.
const VERDICTS =
  /不正解|正解|間違い|まちがい|\b(?:(?<!went )wrong|incorrect|correct)\b/i;

const files = [
  ...LOCALES.map((locale) =>
    path.join(import.meta.dirname, "../messages", `${locale}.json`),
  ),
  ...readdirSync(LESSONS, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".md"))
    .map((file) => path.join(LESSONS, file)),
];

describe("the texts a reader sees", () => {
  it("include the catalogs and the lessons", () => {
    expect(files.length).toBeGreaterThanOrEqual(2 * LOCALES.length);
  });

  it.each(files)("hold no bare verdict: %s", (file) => {
    expect(readFileSync(file, "utf8")).not.toMatch(VERDICTS);
  });
});
