import {
  alsoCheck,
  type Branded,
  checked,
  type Checked,
  checkedList,
  checkedObject,
  countViolations,
} from "./checked.ts";
import { type CodeFile, type CodeFileDraft, createOptionalCode } from "./code-file.ts";
import {
  createId,
  type DecisionId,
  duplicateIds,
  type ItemId,
  type OptionId,
  type TestId,
} from "./ids.ts";

export interface ChallengeDefinitionDraft {
  readonly id: string;
  readonly tests: readonly { readonly id: string }[];
  readonly decisions: readonly {
    readonly id: string;
    readonly options: readonly {
      readonly id: string;
      readonly run: CodeFileDraft | null;
    }[];
    readonly answer: string;
  }[];
}

export interface OptionDefinition {
  readonly id: OptionId;
  /** What the recorder runs for this option. It reaches no screen. */
  readonly run: CodeFile | null;
}

export interface DecisionDefinition {
  readonly id: DecisionId;
  readonly options: readonly OptionDefinition[];
  readonly answer: OptionId;
}

/** What a challenge asks, before any of its texts or results exist. */
export interface ChallengeDefinition {
  readonly id: ItemId;
  readonly tests: readonly { readonly id: TestId }[];
  readonly decisions: readonly DecisionDefinition[];
}

/** One option for every decision, by the ID of the decision. */
export type Picks = Branded<Readonly<Record<string, string>>, "Picks">;

const DECISIONS = [2, 3] as const;
const OPTIONS = [2, 3] as const;
const TESTS = [3, 4] as const;

function createDecision(
  draft: ChallengeDefinitionDraft["decisions"][number],
  challenge: string,
): Checked<DecisionDefinition> {
  const at = `${challenge}/decision/${draft.id}`;
  const optionIds = draft.options.map(({ id }) => id);
  const decision = checkedObject<DecisionDefinition>({
    id: createId(draft.id, at),
    options: checkedList(
      draft.options.map(({ id, run }) =>
        checkedObject<OptionDefinition>({
          id: createId(id, `${at}/option/${id}`),
          run: createOptionalCode(run),
        }),
      ),
    ),
    answer: checked(
      draft.answer as OptionId,
      optionIds.includes(draft.answer)
        ? []
        : [{ rule: "answer-unknown", at, found: draft.answer }],
    ),
  });
  return alsoCheck(decision, [
    ...countViolations("option-count", at, optionIds.length, OPTIONS),
    ...duplicateIds(optionIds, at),
  ]);
}

export function createChallengeDefinition(
  draft: ChallengeDefinitionDraft,
): Checked<ChallengeDefinition> {
  const at = `challenge/${draft.id}`;
  const testIds = draft.tests.map(({ id }) => id);
  const decisionIds = draft.decisions.map(({ id }) => id);
  const definition = checkedObject<ChallengeDefinition>({
    id: createId(draft.id, at),
    tests: checkedList(
      testIds.map((id) =>
        checkedObject<{ readonly id: TestId }>({
          id: createId(id, `${at}/test/${id}`),
        }),
      ),
    ),
    decisions: checkedList(
      draft.decisions.map((decision) => createDecision(decision, at)),
    ),
  });
  return alsoCheck(definition, [
    ...countViolations("test-count", at, testIds.length, TESTS),
    ...countViolations("decision-count", at, decisionIds.length, DECISIONS),
    ...duplicateIds(testIds, at),
    ...duplicateIds(decisionIds, at),
  ]);
}

/**
 * Every combination of the options, in the order of the lesson: the last decision
 * changes fastest.
 */
export function combinationsOf(definition: ChallengeDefinition): readonly Picks[] {
  return definition.decisions
    .reduce<readonly Readonly<Record<string, string>>[]>(
      (combinations, { id, options }) =>
        combinations.flatMap((picks) =>
          options.map((option) => ({ ...picks, [id]: option.id })),
        ),
      [{}],
    )
    .map((picks) => picks as Picks);
}

/** The combination the lesson calls the answer. */
export function answerOf(definition: ChallengeDefinition): Picks {
  const picks: Readonly<Record<string, string>> = Object.fromEntries(
    definition.decisions.map(({ id, answer }) => [id, answer]),
  );
  return picks as Picks;
}

/** Name a combination, such as `history=user, item-search=trigram`. */
export function namePicks(
  definition: ChallengeDefinition,
  picks: Readonly<Record<string, string>>,
): string {
  return definition.decisions
    .map(({ id }) => `${id}=${picks[id] ?? "nothing"}`)
    .join(", ");
}
