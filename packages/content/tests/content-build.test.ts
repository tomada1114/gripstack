import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  contentPaths,
  type Parsed,
  parseLesson,
  parseRecording,
  parseThemeList,
} from "@gripstack/contract";
import { describe, expect, it } from "vitest";

import { main } from "../src/cli.ts";
import { edit, SAMPLE, sampleCopy, temporaryFolder } from "./sample-folder.ts";

const SLUG = "slow-database";

function build(lessons: string, ...flags: readonly string[]) {
  const out = temporaryFolder();
  const { code, message } = main(["--lessons", lessons, "--out", out, ...flags]);
  return {
    out,
    code,
    message,
    read: (address: string): unknown =>
      JSON.parse(readFileSync(path.join(out, address), "utf8")),
  };
}

function filesIn(folder: string): readonly string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(
      (entry) => `/${path.relative(folder, path.join(entry.parentPath, entry.name))}`,
    )
    .sort();
}

/** Turn the finish of the sample into practice questions, which need no recording. */
function practiceCopy(): string {
  const lessons = sampleCopy();
  const folder = path.join(lessons, SLUG);
  for (const file of ["text/ja.md", "text/en.md"]) {
    const text = readFileSync(path.join(folder, file), "utf8");
    const question = text.slice(
      text.indexOf("## question: third"),
      text.indexOf("## challenge:"),
    );
    writeFileSync(
      path.join(folder, file),
      text.slice(0, text.indexOf("## challenge:")) +
        question.replace("third", "fourth") +
        question.replace("third", "fifth"),
    );
  }
  const definition = readFileSync(path.join(folder, "lesson.yaml"), "utf8");
  const question = definition.slice(
    definition.indexOf("  - id: third"),
    definition.indexOf("challenge:"),
  );
  writeFileSync(
    path.join(folder, "lesson.yaml"),
    `${definition.slice(0, definition.indexOf("challenge:"))}practice:\n` +
      question.replace("third", "fourth") +
      question.replace("third", "fifth"),
  );
  rmSync(path.join(folder, "code"), { recursive: true });
  rmSync(path.join(folder, "record.json"));
  return lessons;
}

describe("the content of a valid lesson", () => {
  it("is one tree per display language and one recording per challenge", () => {
    const { out, code, message } = build(SAMPLE);

    expect({ code, message }).toStrictEqual({
      code: 0,
      message: "Content built: 1 ready lesson(s).\n",
    });
    expect(filesIn(out)).toStrictEqual(
      [
        contentPaths.themeList("en"),
        contentPaths.themeList("ja"),
        contentPaths.lesson("en", SLUG),
        contentPaths.lesson("ja", SLUG),
        contentPaths.recording("orders-slow"),
      ].sort(),
    );
  });

  it.each<[string, string, (value: unknown) => Parsed<object>]>([
    ["theme list", contentPaths.themeList("ja"), parseThemeList],
    ["lesson", contentPaths.lesson("en", SLUG), parseLesson],
    ["recording", contentPaths.recording("orders-slow"), parseRecording],
  ])("is a %s that the contract reads back without loss", (_, address, parse) => {
    const json = build(SAMPLE).read(address);

    expect(parse(json)).toStrictEqual({ ok: true, value: json });
  });

  it("says each text in its language, with code apart from prose", () => {
    const { read } = build(SAMPLE);

    expect(read(contentPaths.lesson("ja", SLUG))).toMatchObject({
      change: "growth",
      title: "DB が重いとき、何から手を付けるか",
      finish: {
        kind: "challenge",
        challenge: {
          pass: [{ kind: "text", value: "速い" }],
          decisions: [
            {
              options: [
                {
                  text: [
                    { kind: "code", value: "(user_id)" },
                    { kind: "text", value: " B-tree" },
                  ],
                },
                {},
                {},
              ],
            },
            {},
          ],
        },
      },
    });
    expect(read(contentPaths.lesson("en", SLUG))).toMatchObject({
      title: "Where to start when the database is slow",
      lecture: [{ figure: { rows: [{ kind: "text", value: "Rows read" }] } }, {}, {}],
    });
  });

  it("holds no markup, no style, and nothing only the recorder needs", () => {
    const { out } = build(SAMPLE);

    for (const file of filesIn(out)) {
      const source = readFileSync(path.join(out, file), "utf8");
      expect(source).not.toMatch(/<[a-z/]|className|"class"|"style"|#[0-9a-f]{6}\b/i);
      expect(source).not.toMatch(/"measured"|rowsRead|"run"|CREATE INDEX/);
    }
  });

  it("ends in practice questions without a recording", () => {
    const { out, code, read } = build(practiceCopy());

    expect(code).toBe(0);
    expect(existsSync(path.join(out, "content/v1/recordings"))).toBe(false);
    const lesson = read(contentPaths.lesson("ja", SLUG));
    expect(lesson).toMatchObject({
      finish: {
        kind: "practice",
        questions: [{ itemId: "fourth" }, { itemId: "fifth" }],
      },
    });
    expect(parseLesson(lesson)).toStrictEqual({ ok: true, value: lesson });
  });

  it("replaces what was published before and leaves the rest of the site", () => {
    const out = temporaryFolder();
    const gone = path.join(out, contentPaths.lesson("ja", "gone"));
    mkdirSync(path.dirname(gone), { recursive: true });
    writeFileSync(gone, "{}");
    writeFileSync(path.join(out, "robots.txt"), "");

    expect(main(["--lessons", SAMPLE, "--out", out]).code).toBe(0);

    expect(existsSync(gone)).toBe(false);
    expect(existsSync(path.join(out, "robots.txt"))).toBe(true);
  });
});

describe("a theme without a finished lesson", () => {
  it("is only a name, beside one that is ready", () => {
    expect(build(SAMPLE).read(contentPaths.themeList("ja"))).toMatchObject({
      changes: [
        {
          slug: "growth",
          themes: [
            {
              status: "ready",
              slug: SLUG,
              title: "DB が重いとき、何から手を付けるか",
            },
            { status: "preparing", title: "費用をどこで抑えるか" },
          ],
        },
      ],
    });
  });

  it("counts an unfinished lesson only when asked to", () => {
    const lessons = sampleCopy();
    edit(
      path.join(lessons, SLUG, "lesson.yaml"),
      "lecture:",
      "unfinished: true\nlecture:",
    );

    const without = build(lessons);
    const included = build(lessons, "--include-unfinished");

    expect(filesIn(without.out)).toStrictEqual([
      contentPaths.themeList("en"),
      contentPaths.themeList("ja"),
    ]);
    expect(without.read(contentPaths.themeList("ja"))).toMatchObject({
      changes: [{ themes: [{ status: "preparing" }, { status: "preparing" }] }],
    });
    expect(included.read(contentPaths.themeList("ja"))).toMatchObject({
      changes: [{ themes: [{ status: "ready" }, { status: "preparing" }] }],
    });
  });

  it("does not have to keep the rules before it is finished", () => {
    const lessons = sampleCopy();
    writeFileSync(
      path.join(lessons, SLUG, "lesson.yaml"),
      "unfinished: true\nlecture: []\nquiz: []\n",
    );

    expect(build(lessons).code).toBe(0);
    expect(build(lessons, "--include-unfinished").code).toBe(1);
  });
});

describe("a broken rule", () => {
  it("stops the build, names lesson, place, value and rule, and publishes nothing", () => {
    const lessons = sampleCopy();
    const folder = path.join(lessons, SLUG);
    edit(path.join(folder, "text/en.md"), "- pass: Fast\n", "");
    edit(path.join(folder, "lesson.yaml"), "answer: trigram", "answer: btree");

    const { out, code, message } = build(lessons);

    expect(code).toBe(1);
    expect(message).toMatch(/^ERR_CONTENT_RULES: \d+ broken rule\(s\)/);
    expect(message).toMatch(/^slow-database: .*pass.*\[text-missing\]$/m);
    expect(message).toMatch(/^slow-database: .*\[recording-answer\]$/m);
    expect(filesIn(out)).toStrictEqual([]);
  });

  it("is found in the list of themes and between lessons", () => {
    const lessons = sampleCopy();
    edit(
      path.join(lessons, "themes.yaml"),
      "slug: slow-database",
      "slug: cost-control",
    );

    const { message } = build(lessons);

    expect(message).toMatch(/^themes: .*cost-control.*\[id-duplicate\]$/m);
  });

  it("names a lesson that no theme lists", () => {
    const lessons = sampleCopy();
    edit(path.join(lessons, "themes.yaml"), "slug: slow-database", "slug: other");

    expect(build(lessons).message).toMatch(/^slow-database: .*\[theme-unlisted\]$/m);
  });
});

describe("the command line", () => {
  it.each([
    ["a missing folder", ["--lessons", SAMPLE]],
    ["an unknown flag", ["--lessons", SAMPLE, "--out", "x", "--fast"]],
  ])("explains itself for %s", (_, args) => {
    const { code, message } = main(args);

    expect(code).toBe(1);
    expect(message).toMatch(/^ERR_CONTENT_USAGE: /);
    expect(message).toContain("pnpm content:build");
  });

  it("finds every lesson in the repository valid, the unfinished ones left out", () => {
    const lessons = fileURLToPath(new URL("../../../lessons", import.meta.url));

    expect(build(lessons)).toMatchObject({ code: 0 });
  });
});
