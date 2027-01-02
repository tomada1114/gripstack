import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { contentPaths } from "@gripstack/contract";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ContentError, readLesson, readThemeList } from "../src/app/content";

import { sampleLesson } from "./sample-lesson";

let folder = "";

/** Write a file where the content build would, in a folder of its own. */
function publish(address: string, text: string): void {
  const file = path.join(folder, "public", address);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
}

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "gripstack-content-"));
  vi.spyOn(process, "cwd").mockReturnValue(folder);
});

afterEach(() => {
  rmSync(folder, { recursive: true });
});

describe("the published content", () => {
  it("is read by language and by theme", () => {
    const lesson = sampleLesson();
    const themes = { language: "en", changes: [{ slug: "growth", themes: [] }] };
    publish(contentPaths.lesson("en", "slow-database"), JSON.stringify(lesson));
    publish(contentPaths.themeList("en"), JSON.stringify(themes));

    expect(readLesson("en", "slow-database")).toStrictEqual(lesson);
    expect(readThemeList("en")).toStrictEqual(themes);
  });

  it.each([
    ["is missing", undefined],
    ["is no JSON", "{"],
    ["has another shape", '{"language":1}'],
  ])("is refused by its address when it %s", (_label, text) => {
    const address = contentPaths.themeList("en");
    if (text !== undefined) {
      publish(address, text);
    }

    expect(() => readThemeList("en")).toThrow(ContentError);
    expect(() => readThemeList("en")).toThrow(
      expect.objectContaining({ code: "ERR_CONTENT_READ", path: address }),
    );
  });
});
