import { type Decoder, list, object, oneOf, string } from "./decode.ts";

/** A run of text in one voice: prose, or code such as `(user_id)` inside a sentence. */
export interface SpanJson {
  readonly kind: "text" | "code";
  readonly value: string;
}

/**
 * One text of a lesson in one display language.
 *
 * @remarks
 * Spans rather than a string with marks in it, so that no client needs a parser and no
 * markup of one platform reaches another.
 */
export type TextJson = readonly SpanJson[];

/** A file of code shown as it is. */
export interface CodeJson {
  /** What to read it out or highlight it as, such as `sql` or `typescript`. */
  readonly language: string;
  readonly source: string;
}

export const text: Decoder<TextJson> = list(
  object<SpanJson>({ kind: oneOf("text", "code"), value: string }),
);

export const code = object<CodeJson>({
  language: string,
  source: string,
});
