/** The rules a lesson can break. Each has a test that breaks it. */
export type Rule =
  | "answer-unknown"
  | "code-comment"
  | "code-empty"
  | "code-language"
  | "code-not-ascii"
  | "code-too-many-lines"
  | "code-too-wide"
  | "decision-count"
  | "id-duplicate"
  | "id-format"
  | "item-id-reused"
  | "option-count"
  | "practice-count"
  | "question-count"
  | "reason-missing"
  | "reason-unknown"
  | "recording-answer"
  | "recording-combinations"
  | "recording-date"
  | "recording-missing"
  | "recording-tests"
  | "slide-count"
  | "test-count"
  | "test-never-fails"
  | "text-banned-word"
  | "text-markup"
  | "text-missing"
  | "text-too-long"
  | "theme-unlisted";

/** One broken rule, with what a writer needs to find and mend it. */
export interface Violation {
  readonly rule: Rule;
  /** Where in the lesson, such as `quiz/phone-book/option/surname/reason (en)`. */
  readonly at: string;
  /** What was found there. */
  readonly found: string;
}

/** A value that keeps every rule, or every rule that it breaks. */
export type Checked<T, Broken = Violation> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly violations: readonly Broken[] };

declare const brand: unique symbol;

/**
 * A value that only the function checking its rules hands out.
 *
 * @remarks
 * The mark exists for the compiler alone: an unchecked draft is not assignable to it, so
 * holding one is proof that its rules were checked.
 */
export type Branded<T, Name extends string> = T & { readonly [brand]: Name };

/** Hand out a value unless it broke a rule. */
export function checked<T>(value: T, violations: readonly Violation[]): Checked<T> {
  return violations.length === 0 ? { ok: true, value } : { ok: false, violations };
}

/** The violations of a check, none when it passed. */
export function violationsOf<Broken>(
  result: Checked<unknown, Broken>,
): readonly Broken[] {
  return result.ok ? [] : result.violations;
}

/** Ask more of a checked value, and report both when both are broken. */
export function alsoCheck<T>(
  result: Checked<T>,
  violations: readonly Violation[],
): Checked<T> {
  return result.ok
    ? checked(result.value, violations)
    : { ok: false, violations: [...result.violations, ...violations] };
}

/** Turn checked items into a checked list, keeping the violations of every item. */
export function checkedList<T>(items: readonly Checked<T>[]): Checked<readonly T[]> {
  return checked(
    items.flatMap((item) => (item.ok ? [item.value] : [])),
    items.flatMap(violationsOf),
  );
}

/** Turn checked fields into a checked object, keeping the violations of every field. */
export function checkedObject<T extends object>(fields: {
  readonly [Key in keyof T]: Checked<T[Key]>;
}): Checked<T> {
  const entries = Object.entries<Checked<unknown>>(fields);
  return checked(
    Object.fromEntries(
      entries.flatMap(([key, field]) => (field.ok ? [[key, field.value]] : [])),
    ) as T,
    entries.flatMap(([, field]) => violationsOf(field)),
  );
}

/** Check a number of things against the fewest and the most allowed. */
export function countViolations(
  rule: Rule,
  at: string,
  count: number,
  [min, max]: readonly [number, number],
): readonly Violation[] {
  return count >= min && count <= max
    ? []
    : [{ rule, at, found: `${String(count)}, not ${String(min)} to ${String(max)}` }];
}
