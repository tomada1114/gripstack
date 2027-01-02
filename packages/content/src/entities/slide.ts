import { checked, type Checked, checkedObject, violationsOf } from "./checked.ts";
import { type CodeFile, type CodeFileDraft, createOptionalCode } from "./code-file.ts";
import { createId, type SlideId } from "./ids.ts";
import { createWording, type Wording, type WordingDraft } from "./wording.ts";

export interface SlideDraft {
  readonly id: string;
  readonly heading: WordingDraft;
  readonly text: WordingDraft;
  readonly figure: Readonly<Record<string, WordingDraft>>;
  readonly code: CodeFileDraft | null;
}

/** One thing said with one figure. */
export interface Slide {
  readonly id: SlideId;
  readonly heading: Wording;
  readonly text: Wording;
  /** The texts inside the figure, by the name the figure asks for. */
  readonly figure: Readonly<Record<string, Wording>>;
  readonly code: CodeFile | null;
}

function createFigure(
  draft: SlideDraft["figure"],
  at: string,
): Checked<Slide["figure"]> {
  const texts = Object.entries(draft).map(
    ([name, text]) =>
      [name, createWording(text, "figure", `${at}/figure/${name}`)] as const,
  );
  return checked(
    Object.fromEntries(
      texts.flatMap(([name, text]) => (text.ok ? [[name, text.value]] : [])),
    ),
    texts.flatMap(([, text]) => violationsOf(text)),
  );
}

export function createSlide(draft: SlideDraft): Checked<Slide> {
  const at = `lecture/${draft.id}`;
  return checkedObject<Slide>({
    id: createId(draft.id, at),
    heading: createWording(draft.heading, "heading", `${at}/heading`),
    text: createWording(draft.text, "slide", `${at}/text`),
    figure: createFigure(draft.figure, at),
    code: createOptionalCode(draft.code),
  });
}
