import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { violationsOf } from "../src/entities/checked.ts";
import { openLesson, readChallenge } from "../src/gateways/lesson-folder.ts";
import { createLessonFolders } from "../src/gateways/lesson-folders.ts";
import { edit, SAMPLE, sampleCopy, temporaryFolder } from "./sample-folder.ts";
import { lessonDraft, ordersSlow } from "./slow-database.ts";

const SLUG = "slow-database";

/** What is reported about the sample after one of its files was changed. */
function afterEdit(file: string, before: string, after: string) {
  const folder = path.join(sampleCopy(), SLUG);
  edit(path.join(folder, file), before, after);
  return violationsOf(openLesson(folder).read());
}

describe("reading the folder of a lesson", () => {
  it("brings the definition, the texts, the code and the recording together", () => {
    const entry = openLesson(path.join(SAMPLE, SLUG));

    expect(entry).toMatchObject({ slug: SLUG, unfinished: false });
    expect(entry.read()).toStrictEqual({ ok: true, value: lessonDraft() });
  });

  it("reads the same lesson from files with Windows line endings", () => {
    const folder = path.join(sampleCopy(), SLUG);
    for (const file of [
      "lesson.yaml",
      "text/ja.md",
      "text/en.md",
      "code/created.sql",
    ]) {
      const source = readFileSync(path.join(folder, file), "utf8");
      writeFileSync(path.join(folder, file), source.replaceAll("\n", "\r\n"));
    }

    expect(openLesson(folder).read()).toStrictEqual({ ok: true, value: lessonDraft() });
  });

  it("reads code that is shown, practice questions, and retired IDs", () => {
    const folder = path.join(sampleCopy(), SLUG);
    edit(
      path.join(folder, "lesson.yaml"),
      "  - id: trigram\nquiz:",
      "  - id: trigram\n    code: user.sql\nretired:\n  - gone\nquiz:",
    );

    const result = openLesson(folder).read();

    expect(result).toMatchObject({
      ok: true,
      value: {
        retired: ["gone"],
        lecture: [
          { code: null },
          { code: null },
          { code: { name: "user.sql", source: "CREATE INDEX ON orders (user_id);\n" } },
        ],
      },
    });
  });

  it.each([
    ["lesson.yaml", "no such file"],
    ["text/ja.md", "no such file"],
    ["text/en.md", "no such file"],
    ["code/user.sql", "no such file"],
  ])("names %s when it is missing", (file, found) => {
    const folder = path.join(sampleCopy(), SLUG);
    rmSync(path.join(folder, file));

    expect(violationsOf(openLesson(folder).read())).toStrictEqual([
      { rule: "source-missing", at: file, found },
    ]);
  });

  it("leaves a challenge without a recording to the rules", () => {
    const folder = path.join(sampleCopy(), SLUG);
    rmSync(path.join(folder, "record.json"));

    expect(openLesson(folder).read()).toMatchObject({
      ok: true,
      value: { finish: { challenge: { recording: null } } },
    });
  });
});

describe("a source file that is not what it should be", () => {
  it.each([
    [
      "a field nobody knows",
      "retire: [a]\nlecture:",
      "lesson.yaml",
      "a field named retire",
    ],
    [
      "a list that is none",
      "retired: a\nlecture:",
      "lesson.yaml.retired",
      "not a list",
    ],
    [
      "a text that is none",
      "retired: [1]\nlecture:",
      "lesson.yaml.retired[0]",
      "not a text",
    ],
    [
      "a flag that is none",
      "unfinished: later\nlecture:",
      "lesson.yaml.unfinished",
      "neither true nor false",
    ],
    [
      "two finishes",
      "practice: []\nlecture:",
      "lesson.yaml",
      "two finishes: both challenge and practice",
    ],
    [
      "code outside its folder",
      "lecture:\n  - id: first\n    code: ../record.json",
      "lesson.yaml.lecture[0].code",
      "../record.json",
    ],
  ])("is refused for %s in lesson.yaml", (_, replacement, at, found) => {
    expect(afterEdit("lesson.yaml", "lecture:", replacement)).toStrictEqual([
      { rule: "source-malformed", at, found },
    ]);
  });

  it("is refused for a lesson without a finish", () => {
    const folder = path.join(sampleCopy(), SLUG);
    writeFileSync(path.join(folder, "lesson.yaml"), "lecture: []\nquiz: []\n");

    expect(violationsOf(openLesson(folder).read())).toStrictEqual([
      {
        rule: "source-malformed",
        at: "lesson.yaml",
        found: "no finish: neither challenge nor practice",
      },
    ]);
  });

  it("is refused for broken YAML, with the line", () => {
    expect(afterEdit("lesson.yaml", "lecture:", "lecture: [")).toStrictEqual([
      {
        rule: "source-malformed",
        at: "lesson.yaml",
        found: expect.stringContaining("at line") as string,
      },
    ]);
  });

  it.each([
    ["no JSON at all", "{", "", "record.json", "no JSON"],
    [
      "an unknown kind of evidence",
      '"recorded"',
      '"invented"',
      "record.json.source.kind",
      "neither recorded nor re-enacted",
    ],
    [
      "no product",
      '"PostgreSQL 16.16"',
      '" "',
      "record.json.source.product",
      "no product",
    ],
  ])("is refused for %s in record.json", (_, before, after, at, found) => {
    expect(afterEdit("record.json", before, after)).toStrictEqual([
      { rule: "source-malformed", at, found },
    ]);
  });

  it.each([
    ["a line that is no text", "- heading:", "heading:"],
    ["a heading of no part", "## slide: full-scan", "## Full scan"],
    ["a heading that skips a level", "## slide: full-scan", "### slide: full-scan"],
  ])("is refused for %s in a text file", (_, before, after) => {
    expect(afterEdit("text/ja.md", before, after)).toMatchObject([
      {
        rule: "source-malformed",
        at: expect.stringMatching(/^text\/ja\.md:\d+$/) as string,
      },
    ]);
  });

  it.each([
    ["part", "## slide: trigram", "## slide: full-scan", "a second slide: full-scan"],
    ["text", "- figure rows:", "- heading:", "a second heading"],
  ])("is refused for the same %s twice", (_, before, after, found) => {
    expect(afterEdit("text/en.md", before, after)).toMatchObject([
      { rule: "source-malformed", found },
    ]);
  });
});

describe("a source that no part of the lesson uses", () => {
  it("is reported for a text, and for a part, by the language it stands in", () => {
    const folder = path.join(sampleCopy(), SLUG);
    edit(path.join(folder, "text/en.md"), "- heading:", "- headline: x\n- heading:");
    edit(
      path.join(folder, "text/ja.md"),
      "## slide: full-scan",
      "## slide: gone\n\n## slide: full-scan",
    );

    expect(violationsOf(openLesson(folder).read())).toStrictEqual([
      { rule: "source-unused", at: "text/ja.md", found: "slide: gone" },
      {
        rule: "source-unused",
        at: "text/en.md",
        found: "slide: full-scan / headline",
      },
    ]);
  });

  it("is reported for a file of code", () => {
    const folder = path.join(sampleCopy(), SLUG);
    writeFileSync(path.join(folder, "code/left-over.sql"), "SELECT 1;\n");

    expect(violationsOf(openLesson(folder).read())).toStrictEqual([
      { rule: "source-unused", at: "lesson.yaml", found: "code/left-over.sql" },
    ]);
  });

  it("is not reported for a hidden file, which an operating system leaves behind", () => {
    const folder = path.join(sampleCopy(), SLUG);
    writeFileSync(path.join(folder, "code/.DS_Store"), "");

    expect(openLesson(folder).read()).toMatchObject({ ok: true });
  });
});

describe("readChallenge", () => {
  it("needs only the challenge of lesson.yaml and the code it runs", () => {
    const folder = path.join(sampleCopy(), SLUG);
    edit(path.join(folder, "lesson.yaml"), "lecture:", "not-written-yet:");
    rmSync(path.join(folder, "text"), { recursive: true });
    rmSync(path.join(folder, "record.json"));

    const result = readChallenge(folder);

    expect(result).toMatchObject({
      ok: true,
      value: {
        id: ordersSlow.id,
        decisions: [
          {
            id: "history",
            answer: "user-created",
            options: [
              { id: "user", run: { source: "CREATE INDEX ON orders (user_id);" } },
              { id: "created" },
              { id: "user-created" },
            ],
          },
          { id: "item-search", answer: "trigram" },
        ],
      },
    });
  });

  it("holds the challenge to its rules", () => {
    const folder = path.join(sampleCopy(), SLUG);
    edit(path.join(folder, "lesson.yaml"), "answer: trigram", "answer: hash");

    expect(violationsOf(readChallenge(folder))).toMatchObject([
      { rule: "answer-unknown" },
    ]);
  });

  it("says so when the lesson has no challenge", () => {
    const folder = temporaryFolder();
    writeFileSync(path.join(folder, "lesson.yaml"), "practice: []\n");

    expect(violationsOf(readChallenge(folder))).toMatchObject([
      { rule: "source-malformed", at: "lesson.yaml.challenge" },
    ]);
  });
});

describe("the folder of all lessons", () => {
  it("lists the themes in order and the lessons by name", () => {
    const source = createLessonFolders(SAMPLE);

    expect(source.curriculum()).toMatchObject({
      ok: true,
      value: {
        changes: [
          { slug: "growth", themes: [{ slug: SLUG }, { slug: "cost-control" }] },
        ],
      },
    });
    expect(source.lessons().map(({ slug }) => slug)).toStrictEqual([SLUG]);
  });

  it("needs its list of themes", () => {
    expect(
      violationsOf(createLessonFolders(temporaryFolder()).curriculum()),
    ).toStrictEqual([
      { rule: "source-missing", at: "themes.yaml", found: "no such file" },
    ]);
  });
});
