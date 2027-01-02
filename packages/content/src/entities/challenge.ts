import {
  alsoCheck,
  checked,
  type Checked,
  checkedList,
  checkedObject,
  violationsOf,
} from "./checked.ts";
import {
  type ChallengeDefinitionDraft,
  createChallengeDefinition,
  type DecisionDefinition,
  type OptionDefinition,
} from "./challenge-definition.ts";
import { type CodeFile, type CodeFileDraft, createOptionalCode } from "./code-file.ts";
import { type DecisionId, type ItemId, type OptionId, type TestId } from "./ids.ts";
import { missingReasons, unknownReasons } from "./reasons.ts";
import { createRecording, type Recording, type RecordingFile } from "./recording.ts";
import {
  createParagraphs,
  createWording,
  type Wording,
  type WordingDraft,
} from "./wording.ts";

export interface ChallengeOptionDraft {
  readonly id: string;
  readonly text: WordingDraft;
  /** What the screen shows of the option as code. */
  readonly code: CodeFileDraft | null;
  /** What the recorder runs. */
  readonly run: CodeFileDraft | null;
  /** Why the option fails a test, by the ID of the test. */
  readonly reasons: Readonly<Record<string, WordingDraft>>;
}

export interface DecisionDraft {
  readonly id: string;
  readonly text: WordingDraft;
  readonly options: readonly ChallengeOptionDraft[];
  readonly answer: string;
}

export interface ChallengeDraft extends ChallengeDefinitionDraft {
  readonly heading: WordingDraft;
  readonly task: WordingDraft;
  readonly pass: WordingDraft;
  readonly fail: WordingDraft;
  readonly tests: readonly { readonly id: string; readonly text: WordingDraft }[];
  readonly decisions: readonly DecisionDraft[];
  readonly explanation: readonly WordingDraft[];
  /** `null` until the challenge has been recorded. */
  readonly recording: RecordingFile | null;
}

export interface ChallengeOption extends OptionDefinition {
  readonly text: Wording;
  readonly code: CodeFile | null;
  readonly reasons: Readonly<Record<string, Wording>>;
}

export interface Decision extends DecisionDefinition {
  readonly text: Wording;
  readonly options: readonly ChallengeOption[];
}

export interface ChallengeTest {
  readonly id: TestId;
  readonly text: Wording;
}

/** A system that has met a change, with the evidence of what each design does to it. */
export interface Challenge {
  readonly id: ItemId;
  readonly heading: Wording;
  readonly task: Wording;
  readonly pass: Wording;
  readonly fail: Wording;
  readonly tests: readonly ChallengeTest[];
  readonly decisions: readonly Decision[];
  readonly explanation: readonly Wording[];
  readonly recording: Recording;
}

// IDs and answers are checked by the definition. Here they are taken as they are, so
// that one mistake is reported once.
function alreadyChecked<T>(value: unknown): Checked<T> {
  return checked(value as T, []);
}

function createOption(
  draft: ChallengeOptionDraft,
  decision: string,
): Checked<ChallengeOption> {
  const at = `${decision}/option/${draft.id}`;
  const reasons = Object.entries(draft.reasons).map(
    ([test, text]) =>
      [test, createWording(text, "reason", `${at}/reason ${test}`)] as const,
  );
  return checkedObject<ChallengeOption>({
    id: alreadyChecked<OptionId>(draft.id),
    run: createOptionalCode(draft.run),
    text: createWording(draft.text, "label", at),
    code: createOptionalCode(draft.code),
    reasons: checked(
      Object.fromEntries(
        reasons.flatMap(([test, text]) => (text.ok ? [[test, text.value]] : [])),
      ),
      reasons.flatMap(([, text]) => violationsOf(text)),
    ),
  });
}

function createDecision(draft: DecisionDraft, challenge: string): Checked<Decision> {
  const at = `${challenge}/decision/${draft.id}`;
  return checkedObject<Decision>({
    id: alreadyChecked<DecisionId>(draft.id),
    answer: alreadyChecked<OptionId>(draft.answer),
    text: createWording(draft.text, "label", at),
    options: checkedList(draft.options.map((option) => createOption(option, at))),
  });
}

/** Check a challenge: its definition, its texts, and its recording against both. */
export function createChallenge(draft: ChallengeDraft): Checked<Challenge> {
  const at = `challenge/${draft.id}`;
  const definition = createChallengeDefinition(draft);
  const recording: Checked<Recording> =
    draft.recording === null
      ? checked({} as Recording, [
          { rule: "recording-missing", at, found: "no record.json" },
        ])
      : definition.ok
        ? createRecording(definition.value, draft.recording)
        : alreadyChecked<Recording>(draft.recording);

  const challenge = checkedObject<Challenge>({
    id: alreadyChecked<ItemId>(draft.id),
    heading: createWording(draft.heading, "heading", `${at}/heading`),
    task: createWording(draft.task, "situation", `${at}/task`),
    pass: createWording(draft.pass, "label", `${at}/pass`),
    fail: createWording(draft.fail, "label", `${at}/fail`),
    tests: checkedList(
      draft.tests.map(({ id, text }) =>
        checkedObject<ChallengeTest>({
          id: alreadyChecked<TestId>(id),
          text: createWording(text, "label", `${at}/test/${id}`),
        }),
      ),
    ),
    decisions: checkedList(draft.decisions.map((item) => createDecision(item, at))),
    explanation: createParagraphs(
      draft.explanation,
      "explanation",
      `${at}/explanation`,
    ),
    recording,
  });
  return alsoCheck(challenge, [
    ...violationsOf(definition),
    ...unknownReasons(draft),
    ...(definition.ok && recording.ok
      ? missingReasons(definition.value, draft.decisions, recording.value)
      : []),
  ]);
}
