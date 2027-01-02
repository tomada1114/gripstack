// Node loads these tests, and asks for the type of a JSON file where the site's bundler
// does not. So `src/i18n/messages.ts` cannot be imported here.
import en from "../../messages/en.json" with { type: "json" };
import ja from "../../messages/ja.json" with { type: "json" };
import type { Locale } from "../../src/i18n/locales";

export const MESSAGES = { en, ja } satisfies Record<Locale, unknown>;
