/** The changes a design has to withstand, by the slug each has in the theme list. */
export const CHANGES = [
  "growth",
  "requirements",
  "attacks",
  "leaks",
  "outside",
  "failures",
] as const;

/** One of {@link CHANGES}. */
export type Change = (typeof CHANGES)[number];

/** Whether the site has a name for the change. */
export function isChange(slug: string): slug is Change {
  return CHANGES.some((known) => known === slug);
}
