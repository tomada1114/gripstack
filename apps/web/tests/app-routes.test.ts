import { describe, expect, it, vi } from "vitest";

import * as layout from "../src/app/[locale]/layout";
import * as home from "../src/app/[locale]/page";
import * as theme from "../src/app/[locale]/themes/[theme]/page";
import * as notFound from "../src/app/not-found";
import * as choice from "../src/app/page";
import en from "../messages/en.json";
import ja from "../messages/ja.json";

vi.mock("next-intl/server", () => ({
  setRequestLocale: () => undefined,
  getTranslations: ({ locale }: { locale: "en" | "ja" }) =>
    Promise.resolve(
      (key: "title" | "description") => (locale === "en" ? en : ja).Metadata[key],
    ),
}));

// `next/font/google` is a function only inside `next build`, which replaces the call.
// The smoke suite reads the fonts of the real export.
vi.mock("../src/app/fonts", () => ({ FONT_VARIABLES: "fonts" }));

describe("the locale page tree", () => {
  // `force-static` empties the request headers instead of failing, so a page that
  // needs the request, or a component that reads the locale too early, would be
  // exported with the wrong content and a green build.
  it.each([
    ["the locale layout", layout],
    ["the home page", home],
    ["the page of a theme", theme],
    ["the language choice", choice],
    ["the 404 page", notFound],
  ])("lets the export refuse %s when it needs a request", (_label, module) => {
    expect(module).not.toHaveProperty("dynamic");
  });

  it.each(["en", "ja"] as const)(
    "keeps shared %s metadata free of the home page's canonical URL",
    async (locale) => {
      const metadata = await layout.generateMetadata({
        params: Promise.resolve({ locale }),
      });
      expect(metadata.alternates).toBeUndefined();
      expect(metadata.title).toBe((locale === "en" ? en : ja).Metadata.title);
    },
  );

  it.each(["en", "ja"] as const)(
    "publishes canonical and language alternatives on the %s home page",
    async (locale) => {
      expect(home).toHaveProperty("generateMetadata");
      const metadata = await home.generateMetadata({
        params: Promise.resolve({ locale }),
      });
      expect(metadata.alternates).toEqual({
        canonical: `/${locale}/`,
        languages: { en: "/en/", ja: "/ja/" },
      });
    },
  );
});
