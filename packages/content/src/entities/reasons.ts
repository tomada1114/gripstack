import {
  answerOf,
  type ChallengeDefinition,
  namePicks,
} from "./challenge-definition.ts";
import { type Violation } from "./checked.ts";
import { failedTests, type Recording } from "./recording.ts";

/** The part of a decision that says why its options fail. */
interface Explained {
  readonly id: string;
  readonly options: readonly {
    readonly id: string;
    readonly reasons: Readonly<Record<string, unknown>>;
  }[];
}

interface Failure {
  readonly run: string;
  readonly test: string;
  /** The picks that are not the answer, as `decision/option/option`. */
  readonly changed: readonly string[];
}

/** Every reason for a test that the challenge does not have. */
export function unknownReasons(challenge: {
  readonly id: string;
  readonly tests: readonly { readonly id: string }[];
  readonly decisions: readonly Explained[];
}): readonly Violation[] {
  const tests = challenge.tests.map(({ id }) => id);
  return challenge.decisions.flatMap((decision) =>
    decision.options.flatMap((option) =>
      Object.keys(option.reasons)
        .filter((test) => !tests.includes(test))
        .map((found) => ({
          rule: "reason-unknown" as const,
          at: `challenge/${challenge.id}/decision/${decision.id}/option/${option.id}`,
          found,
        })),
    ),
  );
}

/**
 * Every failed test that the screen could not explain.
 *
 * @remarks
 * From the second failed run on, a failed test shows its reason, and the reason belongs
 * to an option that is not the answer. With one change from the answer that is the
 * changed option. With several, any of them will do, and nothing more is said about one
 * that the first case already names.
 */
export function missingReasons(
  definition: ChallengeDefinition,
  decisions: readonly Explained[],
  recording: Recording,
): readonly Violation[] {
  const at = `challenge/${definition.id}`;
  const answer = answerOf(definition);
  const explained = new Set(
    decisions.flatMap((decision) =>
      decision.options.flatMap((option) =>
        Object.keys(option.reasons).map(
          (test) => `${decision.id}/option/${option.id} ${test}`,
        ),
      ),
    ),
  );
  const unexplained = recording.runs
    .flatMap(({ picks, tests }): readonly Failure[] => {
      const changed = Object.entries(picks)
        .filter(([decision, option]) => answer[decision] !== option)
        .map(([decision, option]) => `${decision}/option/${option}`);
      const run = namePicks(definition, picks);
      return failedTests(tests).map((test) => ({ run, test, changed }));
    })
    .filter(({ test, changed }) =>
      changed.every((option) => !explained.has(`${option} ${test}`)),
    );

  const alone = unexplained.filter(({ changed }) => changed.length === 1);
  const named = new Set(alone.map(({ changed, test }) => `${changed.join()} ${test}`));
  const together = unexplained.filter(
    ({ changed, test }) =>
      changed.length > 1 && !changed.some((option) => named.has(`${option} ${test}`)),
  );
  return [
    ...alone.map(({ changed, test }) => ({
      rule: "reason-missing" as const,
      at: `${at}/decision/${changed.join()}`,
      found: `it fails ${test} without a reason`,
    })),
    ...together.map(({ run, test }) => ({
      rule: "reason-missing" as const,
      at,
      found: `${run} fails ${test}, and none of these options has a reason for it`,
    })),
  ];
}
