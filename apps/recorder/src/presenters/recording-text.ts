import { type RecordingFile } from "@gripstack/content";

/** The text of a `record.json`, in the formatting the repository checks. */
export function recordingText(file: RecordingFile): string {
  return `${JSON.stringify(file, null, 2)}\n`;
}

function dayIn(text: string): string | undefined {
  return /^ {2}"recordedAt": "([^"]*)",$/m.exec(text)?.[1];
}

/** Whether a committed `record.json` is, but for its day, what was measured now. */
export function isSameRecording(committed: string, measured: RecordingFile): boolean {
  const recordedAt = dayIn(committed);
  return (
    recordedAt !== undefined && committed === recordingText({ ...measured, recordedAt })
  );
}

/** One line per run, for the person who reads the results in a terminal. */
export function resultLines({ before, runs }: RecordingFile): readonly string[] {
  return [
    { name: "before", tests: before },
    ...runs.map(({ picks, tests }) => ({
      name: Object.values(picks).join(", "),
      tests,
    })),
  ].map(({ name, tests }) => {
    const results = Object.entries(tests).map(
      ([test, { pass, measured }]) =>
        `${test} ${pass ? "pass" : "fail"} ${JSON.stringify(measured ?? {})}`,
    );
    return `${name}: ${results.join("; ")}`;
  });
}
