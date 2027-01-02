import {
  type ChallengeJson,
  type ChallengeTestJson,
  type RunJson,
  type TextJson,
} from "@gripstack/contract";

/** A test of the challenge with its last result. */
export interface TestOutcome extends ChallengeTestJson {
  /** `null` while the recording that says it is not there. */
  readonly pass: boolean | null;
  /** Why it failed. `null` when it passed, and when it is too early to say. */
  readonly reason: TextJson | null;
}

/** Each test with its result, or `undefined` when one of them has none. */
export function outcomesOf(
  { tests }: ChallengeJson,
  results: RunJson["tests"] | undefined,
): readonly TestOutcome[] | undefined {
  const outcomes = tests.flatMap((test) => {
    const pass = results?.[test.id]?.pass;
    return pass === undefined ? [] : [{ ...test, pass, reason: null }];
  });
  return outcomes.length === tests.length ? outcomes : undefined;
}

/** Why a test fails: what the first picked option that has a reason for it says. */
export function reasonFor(
  challenge: ChallengeJson,
  picks: Readonly<Record<string, string>>,
  test: string,
): TextJson | null {
  const reasons = challenge.decisions.flatMap(({ id, options }) =>
    options.filter((option) => option.id === picks[id]).map(({ reasons }) => reasons),
  );
  return reasons.find((byTest) => byTest[test] !== undefined)?.[test] ?? null;
}
