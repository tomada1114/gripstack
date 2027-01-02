import type {
  ChallengeJson,
  ChallengeOptionJson,
  RecordingJson,
  RunJson,
  TextJson,
} from "@gripstack/contract";

import { words } from "./lesson-texts";

function option(
  id: string,
  reasons: Readonly<Record<string, TextJson>> = {},
): ChallengeOptionJson {
  return { id, text: words(`\`${id}\` index`), code: null, reasons };
}

/** Three tests and two decisions. Only `both` with `pieces` passes them all. */
export const challenge: ChallengeJson = {
  itemId: "sample-slow",
  heading: words("Searches became slow"),
  task: words("Pick one index for each."),
  pass: words("Fast"),
  fail: words("Slow"),
  tests: [
    { id: "few", text: words("A member with few orders") },
    { id: "many", text: words("A member with many orders") },
    { id: "part", text: words("Part of an item code") },
  ],
  decisions: [
    {
      id: "history",
      text: words("Index for the history"),
      options: [
        option("member", { many: words("It sorts all of that member's orders.") }),
        option("date", { few: words("It walks everyone's orders.") }),
        option("both"),
      ],
    },
    {
      id: "search",
      text: words("Index for the search"),
      options: [
        option("sorted", { part: words("It sorts from the first character.") }),
        option("pieces"),
      ],
    },
  ],
  explanation: [words("Choose by the conditions."), words("Use `pieces` for a part.")],
};

function results(few: boolean, many: boolean, part: boolean): RunJson["tests"] {
  return { few: { pass: few }, many: { pass: many }, part: { pass: part } };
}

/** What running every combination of the sample came to. */
export const recording: RecordingJson = {
  itemId: "sample-slow",
  source: { kind: "recorded", product: "PostgreSQL 16.16" },
  recordedAt: "2027-01-02",
  before: results(false, false, false),
  runs: [
    ["member", "sorted", results(true, false, false)] as const,
    ["member", "pieces", results(true, false, true)] as const,
    ["date", "sorted", results(false, true, false)] as const,
    ["date", "pieces", results(false, true, true)] as const,
    ["both", "sorted", results(true, true, false)] as const,
    ["both", "pieces", results(true, true, true)] as const,
  ].map(([history, search, tests]) => ({ picks: { history, search }, tests })),
};
