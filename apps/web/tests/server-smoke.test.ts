import { once } from "node:events";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  contentPaths,
  type LessonJson,
  parseLesson,
  parseRecording,
  parseThemeList,
  type TextJson,
} from "@gripstack/contract";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createExportServer } from "../../../scripts/serve-export.mjs";
import { isChange } from "../src/core/changes";
import { LOCALES, type Locale } from "../src/i18n/locales";
import { MESSAGES } from "../src/i18n/messages";

// The only suite that asks the exported site a question over HTTP. Every other
// test here drives one layer through its own surface, a page under jsdom above
// all, so nothing else notices when the seams between them come apart: a locale
// that reaches `<html lang>` and not the body, a layout that renders under jsdom
// and throws in a real render, a page the export never wrote. This serves the
// files `pnpm build` left in `out/`, the way a static host does, and asserts only
// what a client outside the process can see.
//
// No browser and no E2E harness, deliberately: a file server plus `fetch` needs
// neither.

/** The application's directory, whose `out/` is what gets served. */
const webRoot = fileURLToPath(new URL("..", import.meta.url));

/** The repository, which holds the lessons and the packages the site is built from. */
const repositoryRoot = path.join(webRoot, "../..");

/** The exported site. */
const exportDirectory = path.join(webRoot, "out");

/**
 * Everything `pnpm build` reads that changes what the exported site says.
 *
 * @remarks
 * Compared against the timestamp of `out/index.html`, which is why this list is
 * paths rather than a glob: it is walked, not matched. `pnpm build` writes
 * nothing under any of them, so a source newer than the export means the export
 * is not of that source.
 */
const BUILD_INPUTS = [
  "apps/web/src",
  "apps/web/messages",
  "apps/web/next.config.ts",
  "apps/web/postcss.config.mjs",
  "lessons",
  "packages/content/src",
  "packages/contract/src",
  "packages/player/src",
];

/** The most recent modification time anywhere under a path relative to the repository. */
function newestMtimeMs(target: string): number {
  const absolute = path.join(repositoryRoot, target);
  const root = statSync(absolute);
  if (!root.isDirectory()) {
    return root.mtimeMs;
  }
  // Directories count too: adding or removing a file changes only the
  // directory's own timestamp, and a build missing a whole new page is exactly
  // the staleness this guard is for.
  let newest = root.mtimeMs;
  for (const entry of readdirSync(absolute, {
    recursive: true,
    withFileTypes: true,
  })) {
    const { mtimeMs } = statSync(path.join(entry.parentPath, entry.name));
    if (mtimeMs > newest) {
      newest = mtimeMs;
    }
  }
  return newest;
}

/**
 * Fail unless `out/` holds an export of the source that is on disk right now.
 *
 * @remarks
 * The suite runs after `pnpm build`, never instead of it: `package.json`'s
 * `check:source` and ci.yml's `static` job each build exactly once and then call
 * `pnpm run test:smoke`. Both halves are checked because the missing export and
 * the stale one fail differently: an `out/` from an earlier commit answers every
 * assertion below happily, about code that is no longer here. The file compared
 * is the export's own rather than `.next/BUILD_ID`, which a build that fails
 * while exporting has already written.
 */
function assertFreshExport(): void {
  const entry = path.join(exportDirectory, "index.html");
  if (!existsSync(entry)) {
    throw new Error(
      "This suite serves the output of `pnpm build`, and `apps/web/out/index.html` is missing. Run `pnpm build` first.",
    );
  }

  const exportedAtMs = statSync(entry).mtimeMs;
  const changed = BUILD_INPUTS.filter((input) => newestMtimeMs(input) > exportedAtMs);
  if (changed.length > 0) {
    throw new Error(
      `This suite serves the output of \`pnpm build\`, and ${changed.join(", ")} changed after that export was written. Run \`pnpm build\` again: an export of code that is no longer here would pass these assertions without asserting anything about the change.`,
    );
  }
}

/** The text a reader sees: no script, no style, no markup. */
function visibleText(document: string): string {
  return document
    .replace(/<(script|style|title)\b[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;/g, "'");
}

/** The home page's sentence naming the display language, as `locale` says it. */
function homeIntro(locale: Locale): string {
  const { HomePage, LocaleSwitcher } = MESSAGES[locale];
  return HomePage.intro.replace("{language}", LocaleSwitcher[locale]);
}

/** A text of a lesson without the marks around its code. */
function plain(text: TextJson): string {
  return text.map(({ value }) => value).join("");
}

const server = createExportServer(exportDirectory);
let baseUrl = "";

function get(pathname: string, headers: HeadersInit = {}): Promise<Response> {
  return fetch(`${baseUrl}${pathname}`, { redirect: "manual", headers });
}

/** Every stylesheet a page links, with the address it was served from. */
async function stylesheetsOf(pathname: string): Promise<{ url: URL; text: string }[]> {
  const document = await (await get(pathname)).text();
  const urls = [
    ...document.matchAll(/<link(?=[^>]*rel="stylesheet")[^>]*href="([^"]+)"/g),
  ].map((match) => new URL(match[1] ?? "", baseUrl));
  return Promise.all(
    urls.map(async (url) => ({ url, text: await (await fetch(url)).text() })),
  );
}

beforeAll(async () => {
  assertFreshExport();

  // Port 0 has the operating system pick a free one, so two checkouts, or a
  // developer's own `pnpm dev`, can run at the same time.
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new TypeError("the export server reported no TCP address");
  }
  baseUrl = `http://127.0.0.1:${String(address.port)}`;
});

afterAll(async () => {
  if (server.listening) {
    server.closeAllConnections();
    server.close();
    await once(server, "close");
  }
});

describe("the exported site, served as static files", () => {
  it.each(["en-US", "ja", "fr", "*"])(
    "answers / with the language choice and no redirect for Accept-Language: %s",
    async (language) => {
      const response = await get("/", { "accept-language": language });

      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();

      const document = await response.text();
      expect(document.match(/<html\b/g)).toHaveLength(1);
      const text = visibleText(document);
      for (const locale of LOCALES) {
        expect(text).toContain(MESSAGES[locale].LanguageChoice.headline);
        expect(document).toMatch(
          new RegExp(
            `<a(?=[^>]*href="/${locale}/")[^>]*>${MESSAGES[locale].LocaleSwitcher[locale]}</a>`,
          ),
        );
      }
    },
  );

  it.each(LOCALES)(
    "serves /%s/ as a document with localized metadata and language alternates",
    async (locale) => {
      const response = await get(`/${locale}/`, { "accept-language": "en-US" });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("text/html");
      // `<html lang>` is rendered by `src/app/[locale]/layout.tsx`, an async
      // Server Component no other test in this repository renders.
      const document = await response.text();
      expect(document).toMatch(new RegExp(`<html[^>]*\\slang="${locale}"`));
      expect(document).toContain(`<title>${MESSAGES[locale].Metadata.title}</title>`);
      expect(document).toContain(
        `<meta name="description" content="${MESSAGES[locale].Metadata.description}"`,
      );
      expect(document).toMatch(
        new RegExp(
          `<link(?=[^>]*rel="canonical")(?=[^>]*href="[^"]*/${locale}/")[^>]*>`,
        ),
      );
      for (const alternateLocale of LOCALES) {
        expect(document).toMatch(
          new RegExp(
            `<link(?=[^>]*rel="alternate")(?=[^>]*hrefLang="${alternateLocale}")(?=[^>]*href="[^"]*/${alternateLocale}/")[^>]*>`,
          ),
        );
      }
    },
  );

  // Separate from the metadata above because the two are read through different
  // calls: metadata names its locale, and a page's `useTranslations` takes the
  // one the request was given. The second can be wrong with the first right.
  it.each(LOCALES)(
    "writes the visible text of /%s/ in that language",
    async (locale) => {
      const text = visibleText(await (await get(`/${locale}/`)).text());

      expect(text).toContain(homeIntro(locale));
      for (const other of LOCALES.filter((candidate) => candidate !== locale)) {
        expect(text).not.toContain(homeIntro(other));
      }
    },
  );

  it.each(LOCALES)("links /%s/ to every language with its slash", async (locale) => {
    const document = await (await get(`/${locale}/`)).text();

    for (const target of LOCALES) {
      expect(document).toMatch(new RegExp(`<a[^>]*href="/${target}/"`));
    }
  });

  // The only check that sees Tailwind at all. Nothing else in the repository
  // runs PostCSS: a component test renders `className="p-8"` into the DOM
  // whether or not a stylesheet was ever generated, so a missing
  // `postcss.config.mjs`, a dropped `@import "tailwindcss"` or a plugin that
  // failed silently would ship an unstyled application with every other gate
  // green.
  it("serves a stylesheet carrying the utility the home page uses", async () => {
    const document = await (await get("/en/")).text();
    const href = /<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/u.exec(document)?.[1];
    if (href === undefined) {
      throw new Error(`the home page linked no stylesheet:\n${document}`);
    }

    const stylesheet = await fetch(new URL(href, baseUrl));

    expect(stylesheet.status).toBe(200);
    expect(stylesheet.headers.get("content-type")).toContain("text/css");
    // The rule itself, not merely the selector: Tailwind emits nothing at all
    // for a utility it never scanned, and a `.p-8` with an empty body would
    // mean the theme behind the utility is gone.
    await expect(stylesheet.text()).resolves.toMatch(/\.p-8\s*\{[^}]*padding:/u);
  });

  it.each(LOCALES)("serves the theme list of %s as JSON", async (locale) => {
    const response = await get(contentPaths.themeList(locale));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(parseThemeList(await response.json())).toMatchObject({
      ok: true,
      value: { language: locale },
    });
  });

  it("serves the recording of a challenge as JSON, for the page to fetch", async () => {
    const response = await get(contentPaths.recording("orders-slow"));

    expect(response.headers.get("content-type")).toContain("application/json");
    expect(parseRecording(await response.json())).toMatchObject({
      ok: true,
      value: { itemId: "orders-slow" },
    });
  });

  // A page leaves the other themes out when their change has no name, without an error.
  it("lists only changes that the site has a name for", async () => {
    const list = parseThemeList(await (await get(contentPaths.themeList("en"))).json());
    const slugs = list.ok ? list.value.changes.map(({ slug }) => slug) : [];

    expect(slugs.length).toBeGreaterThan(0);
    expect(slugs.filter((slug) => !isChange(slug))).toStrictEqual([]);
  });

  describe.each(LOCALES)("the page of a theme in %s", (locale) => {
    const pathname = `/${locale}/themes/slow-database/`;
    let document = "";
    let lesson: LessonJson;

    beforeAll(async () => {
      document = await (await get(pathname)).text();
      const published = await get(contentPaths.lesson(locale, "slow-database"));
      const parsed = parseLesson(await published.json());
      if (!parsed.ok) {
        throw parsed.error;
      }
      lesson = parsed.value;
    });

    it("is titled after the theme and knows its own address in every language", () => {
      expect(document).toContain(`<title>${lesson.title} | Gripstack</title>`);
      expect(document).toMatch(
        new RegExp(
          `<link(?=[^>]*rel="canonical")(?=[^>]*href="[^"]*${pathname}")[^>]*>`,
        ),
      );
      for (const other of LOCALES) {
        expect(document).toMatch(
          new RegExp(
            `<link(?=[^>]*hrefLang="${other}")(?=[^>]*href="[^"]*/${other}/themes/slow-database/")[^>]*>`,
          ),
        );
      }
    });

    it("holds every slide, and below the lesson the lecture once more", () => {
      const text = visibleText(document);

      for (const slide of lesson.lecture) {
        // The first one is the slide, the second the text below the lesson.
        expect(text.split(plain(slide.heading))).toHaveLength(3);
        expect(text.split(plain(slide.text))).toHaveLength(3);
        for (const label of Object.values(slide.figure)) {
          // One that names a control stands in an attribute.
          expect(text + document).toContain(plain(label));
        }
      }
      expect(text).toContain(MESSAGES[locale].Lesson.lectureText);
    });

    it("holds every question with its options, and no reason yet", () => {
      const text = visibleText(document);

      for (const { situation, question, options } of lesson.quiz) {
        expect(text).toContain(plain(situation));
        expect(text).toContain(plain(question));
        for (const option of options) {
          expect(text).toContain(plain(option.text));
          expect(text).not.toContain(plain(option.reason));
        }
      }
    });

    it("holds the challenge with its tests and options, and gives nothing away", () => {
      if (lesson.finish.kind !== "challenge") {
        throw new TypeError("this lesson ends in a challenge");
      }
      const { heading, task, tests, decisions, explanation } = lesson.finish.challenge;
      const options = decisions.flatMap((decision) => decision.options);
      const text = visibleText(document);

      for (const shown of [
        heading,
        task,
        ...[...tests, ...decisions].map((one) => one.text),
      ]) {
        expect(text).toContain(plain(shown));
      }
      for (const option of options) {
        // The code and the kind of a design are two elements, with no space between.
        expect(text.replaceAll(" ", "")).toContain(
          plain(option.text).replaceAll(" ", ""),
        );
      }
      for (const kept of [
        ...explanation,
        ...options.flatMap(({ reasons }) => Object.values(reasons)),
      ]) {
        expect(text).not.toContain(plain(kept));
      }
    });

    it("names the other themes of the same change", async () => {
      const list = parseThemeList(
        await (await get(contentPaths.themeList(locale))).json(),
      );
      if (!list.ok) {
        throw list.error;
      }
      const change = list.value.changes.find(({ slug }) => slug === lesson.change);
      const others = (change?.themes ?? []).filter(
        ({ title }) => title !== lesson.title,
      );
      const text = visibleText(document);

      expect(others.length).toBeGreaterThan(0);
      for (const { title } of others) {
        expect(text).toContain(title);
      }
    });
  });

  it.each(["/", "/ja/", "/en/", "/ja/themes/slow-database/", "/nope/"])(
    "draws %s with fonts and styles of its own origin only",
    async (pathname) => {
      const document = await (await get(pathname)).text();
      const html = /<html\b[^>]*>/.exec(document)?.[0] ?? "";
      const hrefs = [
        ...document.matchAll(
          /<link(?=[^>]*(?:stylesheet|preload))[^>]*href="([^"]+)"/g,
        ),
      ].map((match) => match[1] ?? "");

      expect(html).toMatch(/class="[^"]*variable/);
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        expect(new URL(href, baseUrl).origin).toBe(baseUrl);
      }
    },
  );

  it("serves every font file its stylesheets name, from its own origin", async () => {
    const stylesheets = await stylesheetsOf("/ja/");
    const files = stylesheets.flatMap(({ url, text }) =>
      [...text.matchAll(/url\(["']?([^"')]+)["']?\)/g)]
        .map((match) => new URL(match[1] ?? "", url))
        .filter((file) => file.protocol !== "data:"),
    );

    expect(files.length).toBeGreaterThan(0);
    expect(new Set(files.map((file) => file.origin))).toEqual(new Set([baseUrl]));
    const answers = await Promise.all(
      [...new Set(files.map(String))].map(async (file) => {
        const answer = await fetch(file);
        await answer.arrayBuffer();
        return `${String(answer.status)} ${answer.headers.get("content-type") ?? ""}`;
      }),
    );
    expect(new Set(answers)).toEqual(new Set(["200 font/woff2"]));
  });

  it.each(["--strand:", "--glow-cleared:", "--radius-panel:", "--text-snippet:"])(
    "keeps %s, which no utility uses yet",
    async (token) => {
      const stylesheets = await stylesheetsOf("/en/");

      expect(stylesheets.map(({ text }) => text).join("\n")).toContain(token);
    },
  );

  it.each(["/nope", "/nope/", ...LOCALES.map((locale) => `/${locale}/nope/`)])(
    "answers %s with the 404 page in every language",
    async (pathname) => {
      const response = await get(pathname);

      expect(response.status).toBe(404);
      expect(response.headers.get("location")).toBeNull();
      expect(response.headers.get("content-type")).toContain("text/html");

      const document = await response.text();
      expect(document.match(/<html\b/g)).toHaveLength(1);
      expect(document.match(/<body\b/g)).toHaveLength(1);
      const text = visibleText(document);
      for (const locale of LOCALES) {
        const { title, description, homeLink } = MESSAGES[locale].NotFound;
        expect(text).toContain(title);
        expect(text).toContain(description);
        expect(document).toMatch(
          new RegExp(`<a(?=[^>]*href="/${locale}/")[^>]*>${homeLink}</a>`),
        );
      }
    },
  );
});
