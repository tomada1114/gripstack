import { type Branded, type Checked, checked, type Violation } from "./checked.ts";

/** The folder name of a lesson and its place in the URL. */
export type ThemeSlug = Branded<string, "ThemeSlug">;
/** What progress is stored against: a question or a challenge, for ever. */
export type ItemId = Branded<string, "ItemId">;
export type SlideId = Branded<string, "SlideId">;
export type TestId = Branded<string, "TestId">;
export type DecisionId = Branded<string, "DecisionId">;
export type OptionId = Branded<string, "OptionId">;

/** Lower-case words joined by hyphens. Not a number alone: names, never positions. */
const NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** Check an ID of any kind. */
export function createId<Id extends Branded<string, string>>(
  value: string,
  at: string,
): Checked<Id> {
  return checked(
    value as Id,
    NAME.test(value) ? [] : [{ rule: "id-format", at, found: value }],
  );
}

/** Every ID that appears a second time. */
export function duplicateIds(
  ids: readonly string[],
  at: string,
  rule: "id-duplicate" | "item-id-reused" = "id-duplicate",
): readonly Violation[] {
  const repeated = ids.filter((id, index) => ids.indexOf(id) !== index);
  return [...new Set(repeated)].map((found) => ({ rule, at, found }));
}
