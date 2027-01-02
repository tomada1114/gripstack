import {
  alsoCheck,
  checked,
  type Checked,
  checkedList,
  checkedObject,
  countViolations,
} from "./checked.ts";
import { type CodeFile, type CodeFileDraft, createOptionalCode } from "./code-file.ts";
import { createId, duplicateIds, type ItemId, type OptionId } from "./ids.ts";
import { createWording, type Wording, type WordingDraft } from "./wording.ts";

export interface QuestionOptionDraft {
  readonly id: string;
  readonly text: WordingDraft;
  readonly reason: WordingDraft;
  readonly code: CodeFileDraft | null;
}

export interface QuestionDraft {
  readonly id: string;
  readonly situation: WordingDraft;
  readonly question: WordingDraft;
  readonly options: readonly QuestionOptionDraft[];
  readonly answer: string;
}

export interface QuestionOption {
  readonly id: OptionId;
  readonly text: Wording;
  readonly reason: Wording;
  readonly code: CodeFile | null;
}

/** One situation, and options of which exactly one is the answer. */
export interface Question {
  readonly id: ItemId;
  readonly situation: Wording;
  readonly question: Wording;
  readonly options: readonly QuestionOption[];
  readonly answer: OptionId;
}

/** Where a question stands. A practice question has room for a longer situation. */
export type QuestionPlace = "quiz" | "practice";

const OPTIONS = [3, 4] as const;

function createOption(
  draft: QuestionOptionDraft,
  question: string,
): Checked<QuestionOption> {
  const at = `${question}/option/${draft.id}`;
  return checkedObject<QuestionOption>({
    id: createId(draft.id, at),
    text: createWording(draft.text, "label", at),
    reason: createWording(draft.reason, "reason", `${at}/reason`),
    code: createOptionalCode(draft.code),
  });
}

export function createQuestion(
  draft: QuestionDraft,
  place: QuestionPlace,
): Checked<Question> {
  const at = `${place}/${draft.id}`;
  const optionIds = draft.options.map(({ id }) => id);
  const question = checkedObject<Question>({
    id: createId(draft.id, at),
    situation: createWording(
      draft.situation,
      place === "practice" ? "practice-situation" : "situation",
      `${at}/situation`,
    ),
    question: createWording(draft.question, "question", `${at}/question`),
    options: checkedList(draft.options.map((option) => createOption(option, at))),
    answer: checked(
      draft.answer as OptionId,
      optionIds.includes(draft.answer)
        ? []
        : [{ rule: "answer-unknown", at, found: draft.answer }],
    ),
  });
  return alsoCheck(question, [
    ...countViolations("option-count", at, optionIds.length, OPTIONS),
    ...duplicateIds(optionIds, at),
  ]);
}
