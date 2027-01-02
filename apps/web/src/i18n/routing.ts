import { defineRouting } from "next-intl/routing";

import { DEFAULT_LOCALE, LOCALES } from "./locales";

/**
 * How a locale appears in a URL.
 *
 * @remarks
 * The default `localePrefix`, `"always"`, makes `/ja/` and `/en/` the only shapes a
 * page is served under. `/` is the language choice, a page of its own.
 *
 * `localeCookie` is off because display settings are not stored on the device, and
 * the URL already says the language. Left on, `Link` writes a cookie when a reader
 * switches languages.
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localeCookie: false,
});
