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
