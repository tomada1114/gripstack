import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { onTestFinished } from "vitest";

/** The first lesson as files, which read back as `lessonDraft()`. */
export const SAMPLE = fileURLToPath(new URL("lessons", import.meta.url));

/** An empty folder that is gone after the test. */
export function temporaryFolder(): string {
  const folder = mkdtempSync(path.join(tmpdir(), "gripstack-content-"));
  onTestFinished(() => {
    rmSync(folder, { recursive: true, force: true });
  });
  return folder;
}

/** A copy of the sample that the test may break. */
export function sampleCopy(): string {
  const folder = temporaryFolder();
  cpSync(SAMPLE, folder, { recursive: true });
  return folder;
}

/** Turn the finish of the sample into practice questions, which need no recording. */
export function practiceCopy(): string {
  const lessons = sampleCopy();
  const folder = path.join(lessons, "slow-database");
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

/** Replace the first `before` in a file, which has to be there. */
export function edit(file: string, before: string, after: string): void {
  const source = readFileSync(file, "utf8");
  if (!source.includes(before)) {
    throw new RangeError(`${file} does not contain ${before}`);
  }
  writeFileSync(
    file,
    source.replace(before, () => after),
  );
}
