import { JetBrains_Mono, Lexend, LINE_Seed_JP } from "next/font/google";

// `next build` downloads the files and the site serves them from its own origin. Only
// the Latin parts are preloaded: a Japanese weight is over a hundred files, and the
// browser fetches the ones whose characters the page shows. `swap` keeps the text
// readable in a system font until they arrive.

const latin = Lexend({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
  variable: "--font-latin",
});

const japanese = LINE_Seed_JP({
  subsets: ["latin"],
  // No 700: a browser draws it as 800, and each weight adds over a hundred files and a
  // third of the style sheet to every page.
  weight: ["400", "800"],
  display: "swap",
  preload: false,
  // Next.js has no metrics for this family to adjust a fallback by.
  adjustFontFallback: false,
  variable: "--font-japanese",
});

const code = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "800"],
  display: "swap",
  preload: false,
  variable: "--font-code",
});

/** The classes for `<html>` that define the font variables `globals.css` reads. */
export const FONT_VARIABLES = [latin, japanese, code]
  .map((font) => font.variable)
  .join(" ");
