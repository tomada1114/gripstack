import type { TextJson } from "@gripstack/contract";
import { Fragment, type ReactElement } from "react";

interface LessonTextProps {
  readonly text: TextJson;
}

/** One text of a lesson, with its code set as code. */
export function LessonText({ text }: LessonTextProps): ReactElement {
  return (
    <>
      {text.map(({ kind, value }, index) =>
        kind === "code" ? (
          <code key={index}>{value}</code>
        ) : (
          <Fragment key={index}>{value}</Fragment>
        ),
      )}
    </>
  );
}

/** The same text where no element can go, such as an accessible name. */
export function plainTextOf(text: TextJson): string {
  return text.map(({ value }) => value).join("");
}

/**
 * The name of a design: the code it opens with, and after it what kind of thing that
 * is, such as `(item)` and "B-tree". The two are siblings, for the parent to lay out.
 */
export function DesignName({ text }: LessonTextProps): ReactElement {
  const [design, ...kind] = text;
  return design?.kind === "code" ? (
    <>
      <code className="text-snippet font-semibold">{design.value}</code>
      <span className="text-note font-semibold text-muted-foreground">
        <LessonText text={kind} />
      </span>
    </>
  ) : (
    <span className="font-bold">
      <LessonText text={text} />
    </span>
  );
}
