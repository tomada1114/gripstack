import { list, object, parse, type Parsed, string, variant } from "./decode.ts";

/** A theme: one with a lesson to open, or a name for one that has none yet. */
export type ThemeJson =
  | { readonly status: "ready"; readonly slug: string; readonly title: string }
  | { readonly status: "preparing"; readonly title: string };

/** One of the changes a design has to withstand, and its themes in order. */
export interface ChangeJson {
  /** Such as `growth`. Its name on screen is a UI string of the client. */
  readonly slug: string;
  readonly themes: readonly ThemeJson[];
}

/** Every theme in one display language. */
export interface ThemeListJson {
  readonly language: string;
  readonly changes: readonly ChangeJson[];
}

const themeList = object<ThemeListJson>({
  language: string,
  changes: list(
    object<ChangeJson>({
      slug: string,
      themes: list(
        variant<"status", ThemeJson>("status", {
          ready: object({
            status: () => "ready" as const,
            slug: string,
            title: string,
          }),
          preparing: object({ status: () => "preparing" as const, title: string }),
        }),
      ),
    }),
  ),
});

/** Check the JSON of the theme list. */
export function parseThemeList(value: unknown): Parsed<ThemeListJson> {
  return parse(themeList, value);
}
