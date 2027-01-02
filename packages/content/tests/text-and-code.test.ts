import { describe, expect, it } from "vitest";

import { violationsOf } from "../src/entities/checked.ts";
import { createCodeFile } from "../src/entities/code-file.ts";
import {
  createParagraphs,
  createWording,
  type TextKind,
  type WordingDraft,
} from "../src/entities/wording.ts";

function check(draft: WordingDraft, kind: TextKind = "slide") {
  return violationsOf(createWording(draft, kind, "here"));
}

function words(count: number): string {
  return Array.from({ length: count }, () => "word").join(" ");
}

describe("markup in a text", () => {
  it.each([
    ["a tag", "a <b>b</b>", "<b>"],
    ["bold", "a **b**", "**"],
    ["a link", "[a](https://example.com)", "]("],
    ["an open code span", "a `b", "a backtick without its partner"],
  ])("is refused for %s", (_, en, found) => {
    expect(check({ ja: "あ", en })).toStrictEqual([
      { rule: "text-markup", at: "here (en)", found },
    ]);
  });

  it("is allowed inside code, as is a comparison in prose", () => {
    expect(check({ ja: "`<b>` は 1 < 2", en: "`a **b**` is 1 < 2 > 0" })).toStrictEqual(
      [],
    );
  });
});

describe("the ceiling of a text", () => {
  it.each([
    ["slide", 80, 40],
    ["heading", 24, 12],
    ["situation", 80, 40],
    ["practice-situation", 160, 80],
    ["question", 20, 9],
    ["label", 30, 14],
    ["reason", 70, 35],
    ["explanation", 260, 110],
  ] as const)("is %i characters and %i words for a %s", (kind, ja, en) => {
    expect(check({ ja: "あ".repeat(ja), en: words(en) }, kind)).toStrictEqual([]);
    expect(check({ ja: "あ".repeat(ja + 1), en: words(en + 1) }, kind)).toStrictEqual([
      {
        rule: "text-too-long",
        at: "here (ja)",
        found: `${String(ja + 1)} characters, more than ${String(ja)}`,
      },
      {
        rule: "text-too-long",
        at: "here (en)",
        found: `${String(en + 1)} words, more than ${String(en)}`,
      },
    ]);
  });

  it("does not count the marks around code, and counts an emoji once", () => {
    const ja = `\`${"a".repeat(18)}\`👍🏽あ`;

    expect(check({ ja, en: "`a b` c" }, "question")).toStrictEqual([]);
  });

  it("is shared by the paragraphs of an explanation", () => {
    const half = { ja: "あ".repeat(130), en: words(55) };
    const over = { ja: "あ".repeat(131), en: words(55) };

    expect(
      violationsOf(createParagraphs([half, half], "explanation", "here")),
    ).toStrictEqual([]);
    expect(
      violationsOf(createParagraphs([half, over], "explanation", "here")),
    ).toStrictEqual([
      {
        rule: "text-too-long",
        at: "here (ja)",
        found: "261 characters, more than 260",
      },
    ]);
  });
});

describe("a text in every display language", () => {
  it.each([{ ja: "ある" }, { ja: "ある", en: "" }, { ja: "ある", en: "  " }])(
    "is refused as %j",
    (draft) => {
      expect(check(draft)).toStrictEqual([
        { rule: "text-missing", at: "here (en)", found: "no text" },
      ]);
    },
  );

  it("is owed by an explanation with no paragraph", () => {
    expect(violationsOf(createParagraphs([], "explanation", "here"))).toHaveLength(2);
  });
});

describe("the banned words", () => {
  it.each([
    ["不正解", "ja"],
    ["間違い", "ja"],
    ["革新的", "ja"],
    ["シームレス", "ja"],
    ["圧倒的", "ja"],
    ["次世代", "ja"],
    ["ストリーク", "ja"],
    ["ランキング", "ja"],
    ["wrong", "en"],
    ["incorrect", "en"],
    ["revolutionary", "en"],
    ["seamless", "en"],
    ["supercharge", "en"],
    ["streak", "en"],
    ["leaderboard", "en"],
    ["\u2014", "en"],
  ])("refuses %s", (word, language) => {
    const draft = { ja: "文です。", en: "A text.", [language]: `a ${word} b` };

    expect(check(draft)).toStrictEqual([
      { rule: "text-banned-word", at: `here (${language})`, found: word },
    ]);
  });

  it("finds them whatever their case", () => {
    expect(check({ ja: "文です。", en: "Wrong." })).toHaveLength(1);
  });
});

describe("a file of code", () => {
  function codeViolations(name: string, source: string) {
    return violationsOf(createCodeFile({ name, source }));
  }

  it("is accepted at 12 lines of 40 characters", () => {
    const source = `${Array.from({ length: 12 }, () => "x".repeat(40)).join("\n")}\n`;

    expect(createCodeFile({ name: "user.sql", source })).toStrictEqual({
      ok: true,
      value: { name: "user.sql", source: source.trimEnd(), language: "sql" },
    });
  });

  it("is refused with a 13th line, or a 41st character", () => {
    expect(codeViolations("a.ts", "x\n".repeat(13))).toStrictEqual([
      { rule: "code-too-many-lines", at: "code/a.ts", found: "13 lines, more than 12" },
    ]);
    expect(codeViolations("a.ts", `x\n${"x".repeat(41)}`)).toStrictEqual([
      {
        rule: "code-too-wide",
        at: "code/a.ts:2",
        found: "41 characters, more than 40",
      },
    ]);
  });

  it.each([
    ["a.sql", "SELECT 1; -- one", "--"],
    ["a.sql", "/* one */ SELECT 1;", "/*"],
    ["a.ts", "const a = 1; // one", "//"],
    ["a.ts", "/** one */", "/*"],
  ])("is refused with a comment: %s, %s", (name, source, found) => {
    expect(codeViolations(name, source)).toStrictEqual([
      { rule: "code-comment", at: `code/${name}`, found },
    ]);
  });

  it.each([
    ["a.sql", "SELECT 'a -- b', 3 - -1;"],
    ["a.ts", 'get("https://example.com");'],
    ["a.ts", "get(`//${host}`);"],
  ])("may hold the same signs inside a string: %s, %s", (name, source) => {
    expect(codeViolations(name, source)).toStrictEqual([]);
  });

  it.each(["", "\n", "  \n\n"])("is refused with nothing in it: %j", (source) => {
    expect(codeViolations("a.sql", source)).toStrictEqual([
      { rule: "code-empty", at: "code/a.sql", found: "no code" },
    ]);
  });

  it("is refused outside ASCII, and with a tab", () => {
    expect(codeViolations("a.sql", "SELECT '佐藤';")).toStrictEqual([
      { rule: "code-not-ascii", at: "code/a.sql:1", found: "SELECT '佐藤';" },
    ]);
    expect(codeViolations("a.sql", "\tSELECT 1;")).toHaveLength(1);
  });

  it("is refused in a language no lesson is written in", () => {
    expect(codeViolations("a.py", "x")).toStrictEqual([
      { rule: "code-language", at: "code/a.py", found: "neither .sql nor .ts" },
    ]);
  });
});
