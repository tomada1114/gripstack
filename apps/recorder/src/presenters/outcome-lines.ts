import { type RecordLessonOutput } from "../use-cases/record-lesson.ts";
import { resultLines } from "./recording-text.ts";

const VERDICTS: Readonly<Record<RecordLessonOutput["outcome"], string>> = {
  "challenge-broken": "the challenge breaks the rules of a lesson. Nothing was run.",
  "results-broken": "the results break the rules of a lesson. Nothing was written.",
  saved: "wrote record.json.",
  same: "record.json is what the server measures.",
  different:
    "record.json is not what the server measures. Record it again, or find what changed.",
};

/** What came of one theme, for the person who reads it in a terminal. */
export function outcomeLines(
  theme: string,
  output: RecordLessonOutput,
): readonly string[] {
  return [
    ...("measured" in output
      ? [`${theme}:`, ...resultLines(output.measured).map((line) => `  ${line}`)]
      : []),
    `${theme}: ${VERDICTS[output.outcome]}`,
    ...("violations" in output
      ? output.violations.map(({ at, rule, found }) => `  ${at}: ${found} [${rule}]`)
      : []),
  ];
}
