/** Everything published in this version is under here, whoever serves it. */
const ROOT = "/content/v1";

/** The address of every published JSON file, from the root of the site. */
export const contentPaths = {
  /** The folder that holds all of them. */
  root: ROOT,
  themeList: (language: string): string => `${ROOT}/${language}/themes.json`,
  lesson: (language: string, slug: string): string =>
    `${ROOT}/${language}/lessons/${slug}.json`,
  /** Outside the languages: a result is the same in all of them. */
  recording: (itemId: string): string => `${ROOT}/recordings/${itemId}.json`,
} as const;
