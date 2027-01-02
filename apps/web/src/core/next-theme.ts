import type { ThemeListJson } from "@gripstack/contract";

/** The slug of the next theme that has a lesson. `undefined` after the last one. */
export function nextTheme(
  { changes }: ThemeListJson,
  current: string,
): string | undefined {
  const ready = changes
    .flatMap(({ themes }) => themes)
    .flatMap((theme) => (theme.status === "ready" ? [theme.slug] : []));
  const index = ready.indexOf(current);
  return index === -1 ? undefined : ready[index + 1];
}
