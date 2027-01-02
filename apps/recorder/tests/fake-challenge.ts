import { type ChallengeDefinition, type TestResult } from "@gripstack/content";

import { type SystemUnderTest } from "../src/use-cases/system-under-test.ts";

/** Two decisions of two options; `right` is the answer of both. */
export function challengeOf(
  codeOf = (option: string): string | null => option,
): ChallengeDefinition {
  const decision = (id: string): object => ({
    id,
    answer: "right",
    options: ["wrong", "right"].map((option) => {
      const source = codeOf(`${id} ${option}`);
      return { id: option, run: source === null ? null : { name: "run.sql", source } };
    }),
  });
  return {
    id: "orders-slow",
    tests: [{ id: "read" }, { id: "search" }, { id: "both" }],
    decisions: [decision("history"), decision("item-search")],
  } as unknown as ChallengeDefinition;
}

/** A system that passes a test when the code it needs was applied in the same run. */
export function fakeSystem(
  needs: Readonly<Record<string, readonly string[]>>,
): SystemUnderTest & {
  readonly applied: readonly string[][];
} {
  const applied: string[][] = [];
  return {
    applied,
    run(picks) {
      const codes = picks.map(({ code }) => code);
      applied.push(codes);
      const results = Object.entries(needs).map(
        ([test, needed]): [string, TestResult] => {
          const pass = needed.every((code) => codes.includes(code));
          return [test, { pass, measured: { rowsRead: pass ? 20 : 2_000_000 } }];
        },
      );
      return Promise.resolve(Object.fromEntries(results));
    },
  };
}

/** What makes the answer, and nothing else, pass every test. */
export const needs = {
  read: ["history right"],
  search: ["item-search right"],
  both: ["history right", "item-search right"],
};
