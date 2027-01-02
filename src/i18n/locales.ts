/**
 * Every UI language this application ships a message catalog for.
 *
 * @remarks
 * This is the whole of what the rest of the tree needs to know about locales:
 * a closed list and its default. It deliberately imports nothing, so a module
 * that only has to name a locale, such as a test, does not pull `next-intl` and
 * the routing configuration in behind it. `src/i18n/routing.ts` is what turns this
 * list into URL routing.
 *
 * `messages/<locale>.json` must exist for every entry;
 * `tests/messages.test.ts` is what checks that rather than trusting it.
 */
export const LOCALES = ["ja", "en"] as const;

/** One of {@link LOCALES}. */
export type Locale = (typeof LOCALES)[number];

/**
 * The language of a document whose URL names no locale: the language choice, the
 * 404 page, and an error page until the browser has read the URL.
 *
 * @remarks
 * It never decides which language a reader is sent to; the reader picks that at `/`.
 */
export const DEFAULT_LOCALE: Locale = "en";
