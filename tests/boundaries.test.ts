import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

// `eslint.config.mjs` states the zone edges as `no-restricted-imports`
// patterns; this file asserts the same edges from the module graph itself, so
// a rule deleted from that config still fails the suite. The two are checked
// independently on purpose — a boundary that only one layer holds is a
// boundary one edit removes.
//
// The scanner below is deliberately not a TypeScript parser, for the same
// reason `tests/workflows.test.ts` does not parse YAML: a parser would be a new
// dependency for a repository whose point is a small, reviewable dependency
// surface, and what is asserted here is the specifier *as written*, which is
// exactly what survives comment-stripping and nothing more.

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

/** The site's source, whose zones the tables below name. */
const WEB_SOURCE = "apps/web/src";

// --- scanning ----------------------------------------------------------------

/**
 * Remove every comment, so a path named in TSDoc prose is not read as an
 * import.
 *
 * @remarks
 * Block comments go first: a `//` inside one would otherwise be treated as the
 * start of a line comment and swallow the rest of that line only, leaving the
 * comment's closing delimiter behind. Nothing under `src/` contains a `//`
 * inside a string literal today, and {@link SCANNER_CONTROL} pins the scanner's
 * output against a hand-written expectation so a source that did would show up
 * as a failure here rather than as a boundary silently going unchecked.
 */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

/**
 * Every module specifier `source` imports, re-exports, or `import()`s.
 *
 * @remarks
 * The four spellings this repository can produce are covered in one pattern:
 * `from "x"` (a static import or a re-export), a side-effect `import "x"`, a
 * dynamic `import("x")`, and `require("x")`.
 */
function importSpecifiers(source: string): string[] {
  const pattern =
    /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"'\n]+)["']/g;
  return [...withoutComments(source).matchAll(pattern)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]],
  );
}

/** Every `.ts`/`.tsx` file under `directory`, as repo-relative POSIX paths. */
function modulesUnder(directory: string): string[] {
  const absolute = path.join(repoRoot, directory);
  return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const relative = `${directory}/${entry.name}`;
    if (entry.isDirectory()) {
      return modulesUnder(relative);
    }
    return /\.tsx?$/.test(entry.name) ? [relative] : [];
  });
}

/**
 * The repo-relative module a specifier names, or `undefined` for a package.
 *
 * @remarks
 * Two spellings reach a module of this repository's own. A relative one is
 * resolved against the importer's directory. An `@/…` one goes through the
 * alias `apps/web/tsconfig.json` maps to `./src/*`, so it is resolved against `src/`
 * whatever the importer's depth — without this branch every zone assertion
 * below would silently stop seeing an aliased import, which is the shape
 * shadcn/ui writes and the reason the alias exists at all.
 */
function resolveWithin(module: string, specifier: string): string | undefined {
  if (specifier.startsWith("@/")) {
    return path.posix.normalize(
      path.posix.join(WEB_SOURCE, specifier.slice("@/".length)),
    );
  }
  if (!specifier.startsWith(".")) {
    return undefined;
  }
  return path.posix.normalize(path.posix.join(path.posix.dirname(module), specifier));
}

/** Whether `specifier` reaches `pkg` — the package itself or any subpath. */
function importsPackage(specifier: string, pkg: string): boolean {
  return specifier === pkg || specifier.startsWith(`${pkg}/`);
}

interface Module {
  /** Repo-relative POSIX path, e.g. `src/i18n/locales.ts`. */
  readonly file: string;
  readonly specifiers: readonly string[];
}

const sourceModules: readonly Module[] = modulesUnder(WEB_SOURCE)
  .sort()
  .map((file) => ({
    file,
    specifiers: importSpecifiers(readFileSync(path.join(repoRoot, file), "utf8")),
  }));

function modulesIn(...zones: readonly string[]): Module[] {
  return sourceModules.filter((module) =>
    zones.some((zone) => module.file.startsWith(`${zone}/`)),
  );
}

// --- the scanner itself ------------------------------------------------------

// A boundary test whose scanner quietly finds nothing passes forever while
// enforcing nothing, so the scanner is pinned before the zones are asserted
// with it. Every case that could silence it is here: a specifier inside a
// block comment, one inside a line comment, and one inside an ordinary string.
const SCANNER_CONTROL = `
import defaultExport from "next";
import { named } from "../core/result";
import "./globals.css";
import type { OnlyAType } from "@radix-ui/react-slot";
import { aliased } from "@/core/result";
export { re } from "./errors";
const lazy = await import("../i18n/locales");
const legacy = require("node:fs");
const message = "imported from ../i18n/routing by hand";
// import { commented } from "./line-comment-only";
/* import { blocked } from "./block-comment-only"; */
`;

/**
 * Modules the walk has to come back with, chosen for the shapes they cover.
 *
 * @remarks
 * A named subset rather than the whole tree: enumerating every module made the
 * suite fail on each legal new file, which teaches its reader to edit the
 * expectation. Each entry earns its place — a `.tsx` inside a bracketed segment
 * (the extension filter and the directory name), a zone holding nested
 * directories (the recursion), a zone holding exactly one module, and a
 * `.ts` module directly under its zone. What the exhaustive list was really standing in for — a scan that quietly found
 * nothing — is asserted directly by this and by the zone-coverage case below.
 */
const SCAN_ANCHORS = [
  "apps/web/src/app/[locale]/page.tsx",
  "apps/web/src/components/ui/button.tsx",
  "apps/web/src/core/result.ts",
  "apps/web/src/i18n/locales.ts",
];

describe("the import scanner the zone assertions run on", () => {
  it("finds every spelling of an import and nothing that only looks like one", () => {
    expect(importSpecifiers(SCANNER_CONTROL)).toStrictEqual([
      "next",
      "../core/result",
      "./globals.css",
      "@radix-ui/react-slot",
      "@/core/result",
      "./errors",
      "../i18n/locales",
      "node:fs",
    ]);
  });

  it.each([
    ["apps/web/src/i18n/routing.ts", ["next-intl/routing", "./locales"]],
    [
      "apps/web/src/components/ui/button.tsx",
      [
        "@radix-ui/react-slot",
        "class-variance-authority",
        "react",
        "@/components/lib/utils",
      ],
    ],
  ])("reads %s as %p", (file, expected) => {
    const module = sourceModules.find((candidate) => candidate.file === file);
    expect(module?.specifiers).toStrictEqual(expected);
  });

  it("reaches every anchor, so the walk is not stuck in a subdirectory of src/", () => {
    expect(sourceModules.map((module) => module.file)).toEqual(
      expect.arrayContaining(SCAN_ANCHORS),
    );
  });

  // `arrayContaining` above only proves presence: it would still pass if
  // `modulesUnder`'s `/\.tsx?$/` filter were dropped and every `.css` or
  // binary file under `src/` joined `sourceModules` too. This is the
  // assertion the old exhaustive `toStrictEqual` list stood in for — that the
  // filter actually excludes something — asserted directly instead of by
  // enumerating every file the walk must return.
  it("returns nothing but .ts and .tsx files", () => {
    expect(sourceModules.every((module) => /\.tsx?$/.test(module.file))).toBe(true);
  });

  it("resolves a relative specifier to the module it names", () => {
    expect(
      resolveWithin("apps/web/src/app/[locale]/page.tsx", "../../i18n/locales"),
    ).toBe("apps/web/src/i18n/locales");
    expect(resolveWithin("apps/web/src/i18n/routing.ts", "./locales")).toBe(
      "apps/web/src/i18n/locales",
    );
    expect(resolveWithin("apps/web/src/core/result.ts", "next")).toBeUndefined();
  });

  it("resolves an @/ specifier against src/, from any depth, and no package name", () => {
    expect(
      resolveWithin("apps/web/src/components/ui/button.tsx", "@/components/lib/utils"),
    ).toBe("apps/web/src/components/lib/utils");
    expect(resolveWithin("apps/web/src/app/[locale]/page.tsx", "@/i18n/locales")).toBe(
      "apps/web/src/i18n/locales",
    );
    // The whole point of the `@/` branch: the same specifier resolves to the
    // same module whatever file names it, which a `../` one cannot do.
    expect(resolveWithin("apps/web/src/core/result.ts", "@/i18n/locales")).toBe(
      "apps/web/src/i18n/locales",
    );
    // A scoped package is `@scope/name` and an empty scope is not legal, so
    // nothing a registry publishes can be mistaken for an aliased path.
    expect(
      resolveWithin("apps/web/src/core/result.ts", "@radix-ui/react-slot"),
    ).toBeUndefined();
  });
});

// --- the zone edges ----------------------------------------------------------

/**
 * Every zone under `src/`, and the zones a module in it may not import.
 *
 * @remarks
 * AGENTS.md's `app → components → core` written as a table, with `i18n` the leaf
 * the page tree and the components read. A zone added to `src/` has to be given a
 * row here before this suite passes, which is the review the table
 * exists to force. `eslint.config.mjs` states the same edges as
 * `no-restricted-imports` groups; the two layers are checked independently, so
 * a rule deleted there still fails here.
 *
 * `src/components` is named in the other rows as well as carrying its own: a
 * boundary only one side states is one a single edit removes, so the zones
 * below it name it and it names them.
 */
const FORBIDDEN_ZONE_IMPORTS: Readonly<Record<string, readonly string[]>> = {
  "apps/web/src/app": [],
  "apps/web/src/components": ["apps/web/src/app"],
  "apps/web/src/core": [
    "apps/web/src/app",
    "apps/web/src/components",
    "apps/web/src/i18n",
  ],
  "apps/web/src/i18n": ["apps/web/src/app", "apps/web/src/components"],
};

/** Whether `resolved` is `zone` itself or a module inside it. */
function inZone(resolved: string, zone: string): boolean {
  return resolved === zone || resolved.startsWith(`${zone}/`);
}

/**
 * `"<file>: <specifier>"` for every import crossing an edge the table forbids.
 *
 * @remarks
 * The module list is a parameter rather than {@link sourceModules} closed over,
 * so the checker can be driven with a synthetic module and proved to report as
 * well as to stay silent.
 */
function crossZoneOffenders(modules: readonly Module[]): string[] {
  return modules.flatMap((module) => {
    const zone = Object.keys(FORBIDDEN_ZONE_IMPORTS).find((candidate) =>
      inZone(module.file, candidate),
    );
    const forbidden = zone === undefined ? [] : (FORBIDDEN_ZONE_IMPORTS[zone] ?? []);
    return module.specifiers
      .filter((specifier) => {
        const resolved = resolveWithin(module.file, specifier);
        return (
          resolved !== undefined && forbidden.some((other) => inZone(resolved, other))
        );
      })
      .map((specifier) => `${module.file}: ${specifier}`);
  });
}

/** `"<file>: <specifier>"` for every import of `modules` reaching `pkg`. */
function packageOffenders(modules: readonly Module[], pkg: string): string[] {
  return modules.flatMap((module) =>
    module.specifiers
      .filter((specifier) => importsPackage(specifier, pkg))
      .map((specifier) => `${module.file}: ${specifier}`),
  );
}

describe("src/ imports run one way, app → components → core", () => {
  it("reaches every zone the table names", () => {
    const unscanned = Object.keys(FORBIDDEN_ZONE_IMPORTS).filter(
      (zone) => !sourceModules.some((module) => inZone(module.file, zone)),
    );
    expect(unscanned).toStrictEqual([]);
  });

  it("gives every zone under src/ a row, so a new one needs a decision", () => {
    const zones = readdirSync(path.join(repoRoot, WEB_SOURCE), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `${WEB_SOURCE}/${entry.name}`)
      .sort();
    expect(zones).toStrictEqual(Object.keys(FORBIDDEN_ZONE_IMPORTS).sort());
  });

  it("keeps every module inside a zone, none at the root of src/", () => {
    const atRoot = sourceModules
      .map((module) => module.file)
      .filter((file) => path.posix.dirname(file) === WEB_SOURCE);
    expect(atRoot).toStrictEqual([]);
  });

  it.each(Object.entries(FORBIDDEN_ZONE_IMPORTS))(
    "leaves %s importing none of %p",
    (zone) => {
      expect(crossZoneOffenders(modulesIn(zone))).toStrictEqual([]);
    },
  );

  it("reports a crossing when there is one, so the rows above are not vacuous", () => {
    const offenders = crossZoneOffenders([
      {
        file: "apps/web/src/core/probe.ts",
        specifiers: ["../i18n/locales", "./result", "next"],
      },
    ]);
    expect(offenders).toStrictEqual(["apps/web/src/core/probe.ts: ../i18n/locales"]);
  });

  // The same control for the spelling the alias made possible. Without the
  // `@/` branch in `resolveWithin` this crossing resolves to nothing, and every
  // row above passes while enforcing nothing against an aliased import.
  it("reports an aliased crossing too, so the @/ spelling is not a way around the table", () => {
    const offenders = crossZoneOffenders([
      {
        file: "apps/web/src/components/probe.tsx",
        specifiers: [
          "@/app/layout",
          "@/core/result",
          "@/components/lib/utils",
          "react",
        ],
      },
    ]);
    expect(offenders).toStrictEqual([
      "apps/web/src/components/probe.tsx: @/app/layout",
    ]);
  });
});

describe("src/ is a site of static files", () => {
  // The export drops a proxy and a route handler with no more than a warning or
  // not at all, and an environment variable read while rendering is frozen into a
  // public file. Each is a mistake the build can pass with.
  it("holds no proxy, middleware, instrumentation or route handler", () => {
    const serverOnly =
      /^apps\/web\/src\/(?:proxy|middleware|instrumentation)\.ts$|\/route\.tsx?$/;

    expect(
      sourceModules
        .map((module) => module.file)
        .filter((file) => serverOnly.test(file)),
    ).toStrictEqual([]);
  });

  it("reads no environment variable", () => {
    const readers = sourceModules
      .map((module) => module.file)
      .filter((file) =>
        /\bprocess\.env\b/.test(
          withoutComments(readFileSync(path.join(repoRoot, file), "utf8")),
        ),
      );

    expect(readers).toStrictEqual([]);
  });
});

describe("apps/web/src/core/ is framework-free", () => {
  // The zone holds the vocabulary the other zones are written in. A framework
  // import here makes that vocabulary un-reusable and un-testable without the
  // thing it imported.
  const forbidden = ["next", "react", "react-dom"];

  it.each(forbidden)("imports no %s", (pkg) => {
    expect(packageOffenders(modulesIn("apps/web/src/core"), pkg)).toStrictEqual([]);
  });
});

describe("apps/web/src/components/ is UI: no server-only", () => {
  // `server-only` throws on import outside a React Server Components graph, so
  // a component carrying it can never be a Client Component — which is the one
  // thing this zone exists to be able to become.
  it.each(["server-only"])("imports no %s", (pkg) => {
    expect(packageOffenders(modulesIn("apps/web/src/components"), pkg)).toStrictEqual(
      [],
    );
  });
});

// --- the packages and their layers -------------------------------------------

// No package exists until the issue that fills it, so there is no graph to scan: the
// rule is driven through the repository's own ESLint configuration with files that are
// not on disk. Deleting the rule from `eslint.config.mjs`, or the file set it applies
// to, fails the refusals below.
const RULE = "workspace/boundaries";

const eslint = new ESLint({
  cwd: repoRoot,
  // A file that is not on disk belongs to no TypeScript project, and the rule needs no
  // type.
  overrideConfig: [tseslint.configs.disableTypeChecked],
});

/** What the boundary rule says about `code`, were it the content of `file`. */
async function boundaryMessages(file: string, code: string): Promise<string[]> {
  const results = await eslint.lintText(code, { filePath: path.join(repoRoot, file) });
  const messages = results.flatMap((result) => result.messages);
  // A parse error or an ignored file would otherwise read as "allowed".
  expect(messages.filter((message) => message.ruleId === null)).toStrictEqual([]);
  return messages
    .filter((message) => message.ruleId === RULE)
    .map((message) => message.messageId ?? "");
}

describe("packages/ knows no screen, no host and no application", () => {
  it.each([
    "next",
    "next/link",
    "next-intl",
    "react",
    "react/jsx-runtime",
    "react-dom/client",
    "react-native",
    "server-only",
    "cloudflare:workers",
    "@cloudflare/workers-types",
    "wrangler",
  ])("refuses %s", async (specifier) => {
    await expect(
      boundaryMessages("packages/player/src/x.ts", `import "${specifier}";`),
    ).resolves.toStrictEqual(["host"]);
  });

  it.each([
    ["by name", "packages/player/src/x.ts", "@gripstack/web"],
    ["by path", "packages/player/src/x.ts", "../../../apps/web/src/core/result"],
    ["from a test", "packages/player/tests/x.test.ts", "@gripstack/web"],
    ["from another application", "apps/api/src/x.ts", "@gripstack/web"],
  ])("refuses an application %s", async (_label, file, specifier) => {
    await expect(
      boundaryMessages(file, `import "${specifier}";`),
    ).resolves.toStrictEqual(["application"]);
  });

  it.each([
    ["a library", "packages/content/src/x.ts", "yaml"],
    [
      "a library whose name only starts like one",
      "packages/content/src/x.ts",
      "nextly",
    ],
    ["react in the site", "apps/web/src/components/x.tsx", "react"],
  ])("leaves %s alone", async (_label, file, specifier) => {
    await expect(
      boundaryMessages(file, `import "${specifier}";`),
    ).resolves.toStrictEqual([]);
  });
});

describe("the state machine of a lesson needs nothing but the published JSON", () => {
  it.each([
    ["another package", "@gripstack/content"],
    ["a library", "yaml"],
    ["a library under a scope", "@gripstack-tools/x"],
    ["a module of Node", "node:fs"],
  ])("refuses %s", async (_label, specifier) => {
    await expect(
      boundaryMessages("packages/player/src/x.ts", `import "${specifier}";`),
    ).resolves.toStrictEqual(["dependency"]);
  });

  it.each([
    ["the contract", "packages/player/src/x.ts", "@gripstack/contract"],
    ["a file of its own", "packages/player/src/x.ts", "./question.ts"],
    ["the test runner in a test", "packages/player/tests/x.test.ts", "vitest"],
  ])("allows %s", async (_label, file, specifier) => {
    await expect(
      boundaryMessages(file, `import "${specifier}";`),
    ).resolves.toStrictEqual([]);
  });
});

describe("a package is reached through its published entry", () => {
  it.each([
    ["an application", "apps/web/src/components/x.tsx"],
    ["another package", "packages/learning/src/x.ts"],
  ])("lets %s import it by name", async (_label, file) => {
    await expect(
      boundaryMessages(file, 'import { x } from "@gripstack/player"; x();'),
    ).resolves.toStrictEqual([]);
  });

  it.each([
    ["by name", "apps/web/src/components/x.tsx", "@gripstack/player/src/internal"],
    ["by path", "packages/learning/src/x.ts", "../../player/src/internal"],
    ["by path, entry included", "packages/learning/src/x.ts", "../../player"],
    ["from a test", "packages/learning/tests/x.test.ts", "../../player/src/internal"],
  ])(
    "refuses a private module of another package %s",
    async (_label, file, specifier) => {
      await expect(
        boundaryMessages(file, `import "${specifier}";`),
      ).resolves.toStrictEqual(["private"]);
    },
  );

  it("refuses source that reaches the repository's own scripts", async () => {
    await expect(
      boundaryMessages(
        "packages/player/src/x.ts",
        'import "../../../scripts/lib/json.mjs";',
      ),
    ).resolves.toStrictEqual(["private"]);
  });

  it.each([
    ["a package's test its own source", "packages/player/tests/x.test.ts", "../src/x"],
    [
      "the smoke test the server it runs",
      "apps/web/tests/x.test.ts",
      "../../../scripts/serve-export.mjs",
    ],
  ])("lets %s", async (_label, file, specifier) => {
    await expect(
      boundaryMessages(file, `import "${specifier}";`),
    ).resolves.toStrictEqual([]);
  });
});

describe("imports point inwards through the four layers", () => {
  it.each([
    ["entities", "../use-cases/solve-item"],
    ["entities", "../gateways/b"],
    ["entities", "../controllers/b"],
    ["entities", "../presenters/b"],
    ["entities", "./../gateways/b"],
    ["use-cases", "../gateways/b"],
    // The entry re-exports the outer layers, and a folder that is no layer could.
    ["entities", "../index"],
    ["entities", ".."],
    ["entities", "@gripstack/learning"],
    ["use-cases", "../helpers/b"],
    ["gateways", "../worker"],
  ])("refuses %s importing %s", async (layer, specifier) => {
    await expect(
      boundaryMessages(`packages/learning/src/${layer}/a.ts`, `import "${specifier}";`),
    ).resolves.toStrictEqual(["outwards"]);
  });

  it.each([
    ["entities/a.ts", "./b"],
    ["entities/deep/a.ts", "../index"],
    ["use-cases/a.ts", "../entities/b"],
    ["gateways/a.ts", "../use-cases/b"],
    ["controllers/a.ts", "../presenters/b"],
    ["index.ts", "./gateways/b"],
    ["use-cases/a.ts", "../entities"],
  ])("lets %s import %s", async (file, specifier) => {
    await expect(
      boundaryMessages(`packages/learning/src/${file}`, `import "${specifier}";`),
    ).resolves.toStrictEqual([]);
  });

  // An inner layer may import `../entities`, and that is this file when no folder has
  // the name. Were it outside the layers, it could hand the outer ones on.
  it("holds for a layer that is one file", async () => {
    await expect(
      boundaryMessages("packages/learning/src/entities.ts", 'import "./gateways/b";'),
    ).resolves.toStrictEqual(["outwards"]);
  });

  it("holds in an application too", async () => {
    await expect(
      boundaryMessages("apps/api/src/use-cases/a.ts", 'import "../gateways/b";'),
    ).resolves.toStrictEqual(["outwards"]);
  });
});

describe("every spelling of an import is seen", () => {
  it.each([
    'import { b } from "../gateways/b"; b();',
    'import { type B } from "../gateways/b"; export type A = B;',
    'export { b } from "../gateways/b";',
    'export * from "../gateways/b";',
    'export const b = import("../gateways/b");',
    "export const b = import(`../gateways/b`);",
    'export type B = import("../gateways/b").B;',
    'export const b = require("../gateways/b");',
  ])("refuses %s", async (code) => {
    await expect(
      boundaryMessages("packages/learning/src/entities/a.ts", code),
    ).resolves.toStrictEqual(["outwards"]);
  });
});

describe("Node can run the source of a package and of the recorder as it is", () => {
  async function extensionErrors(file: string, specifier: string): Promise<number> {
    const results = await eslint.lintText(`import "${specifier}";\n`, {
      filePath: path.join(repoRoot, file),
    });
    const messages = results.flatMap((result) => result.messages);
    expect(messages.filter((message) => message.ruleId === null)).toStrictEqual([]);
    return messages.filter((message) => message.ruleId === "no-restricted-imports")
      .length;
  }

  it.each(["./lesson", "../lesson", "./lesson.js", "..", "."])(
    "refuses %s, which only a bundler finds",
    async (specifier) => {
      await expect(
        extensionErrors("packages/content/src/entities/a.ts", specifier),
      ).resolves.toBe(1);
    },
  );

  it("refuses it in the recorder too, which Node starts", async () => {
    await expect(
      extensionErrors("apps/recorder/src/setups/a.ts", "../gateways/b"),
    ).resolves.toBe(1);
  });

  it.each([
    ["a relative import with its extension", "packages/content/src/a.ts", "./b.ts"],
    ["a package by name", "packages/content/src/a.ts", "@gripstack/contract"],
    ["a library", "packages/content/src/a.ts", "yaml"],
    ["the site, which a bundler builds", "apps/web/src/app/a.ts", "./b"],
  ])("lets %s", async (_label, file, specifier) => {
    await expect(extensionErrors(file, specifier)).resolves.toBe(0);
  });
});
