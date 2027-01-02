import type { Metadata } from "next";
import type { ReactElement } from "react";

import { DEFAULT_LOCALE, LOCALES } from "../i18n/locales";
import { MESSAGES } from "../i18n/messages";
import { FONT_VARIABLES } from "./fonts";

export const metadata: Metadata = {
  title: LOCALES.map((locale) => MESSAGES[locale].NotFound.title).join(" / "),
};

/**
 * The one 404 page, in every language at once.
 *
 * @remarks
 * The export writes it to a single `404.html` that answers any missing path, so it
 * cannot know the reader's language. It must not ask for one either: Next.js
 * renders this boundary along with every page, and a `next-intl` call here runs
 * before the locale layout has set the locale. The configuration resolved for it is
 * cached for the whole render, and the page would then come out in the default
 * language.
 */
export default function RootNotFound(): ReactElement {
  return (
    <html lang={DEFAULT_LOCALE} className={FONT_VARIABLES}>
      <body>
        <main className="mx-auto flex max-w-2xl flex-col items-start gap-6 p-8">
          <h1>
            {LOCALES.map((locale) => (
              <span key={locale} lang={locale} className="block">
                {MESSAGES[locale].NotFound.title}
              </span>
            ))}
          </h1>
          {LOCALES.map((locale) => (
            <div key={locale} lang={locale} className="flex flex-col items-start gap-2">
              <p>{MESSAGES[locale].NotFound.description}</p>
              <a href={`/${locale}/`}>{MESSAGES[locale].NotFound.homeLink}</a>
            </div>
          ))}
        </main>
      </body>
    </html>
  );
}
