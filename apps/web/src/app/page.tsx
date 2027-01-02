import type { Metadata } from "next";
import type { ReactElement } from "react";

import { Button } from "@/components/ui/button";

import { DEFAULT_LOCALE, LOCALES } from "../i18n/locales";
import { MESSAGES } from "../i18n/messages";
import { FONT_VARIABLES } from "./fonts";

const SITE_NAME = MESSAGES[DEFAULT_LOCALE].HomePage.title;

export const metadata: Metadata = { title: SITE_NAME };

/**
 * The language choice at `/`, in every language at once.
 *
 * @remarks
 * Nothing guesses a language here: the reader picks one, and the pick is a plain
 * link that is stored nowhere. The page sits above the `[locale]` segment, so it
 * brings its own document and reads the catalogs directly. Calling `next-intl`
 * here would have no locale to read and would fail the export.
 */
export default function LanguageChoice(): ReactElement {
  return (
    <html lang={DEFAULT_LOCALE} className={FONT_VARIABLES}>
      <body>
        <main className="mx-auto flex max-w-2xl flex-col items-center gap-6 p-8 text-center">
          <h1>{SITE_NAME}</h1>
          <div className="flex flex-col gap-2">
            {LOCALES.map((locale) => (
              <p key={locale} lang={locale}>
                {MESSAGES[locale].LanguageChoice.headline}
              </p>
            ))}
          </div>
          <ul className="flex flex-wrap justify-center gap-4">
            {LOCALES.map((locale) => (
              <li key={locale}>
                <Button asChild variant="outline" size="lg" className="h-11">
                  <a href={`/${locale}/`} hrefLang={locale} lang={locale}>
                    {MESSAGES[locale].LocaleSwitcher[locale]}
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </main>
      </body>
    </html>
  );
}
