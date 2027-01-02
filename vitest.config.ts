import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Without this, a fixture suite written to fail is collected as one of this
// repository's own tests.
const fixtures = "tests/fixtures/**";

// Tests that import repository automation, touch the filesystem, spawn a
// subprocess, or use git. They are listed explicitly so a new test defaults to
// the short-timeout unit project until its I/O needs are deliberately reviewed.
// The files not listed here are pure unit tests; guard-rules.test.ts is the
// intentional exception to the usual `src/**` rule, because it drives a
// pure-function module under scripts/lib/ directly and touches nothing else.
//
// The two boundary suites — boundaries, placeholders — are listed for the same
// reason workflows.test.ts is: they assert against files on disk rather than
// against imported code, walking whole trees to do it. They are fast today, but
// their cost scales with the repository rather than with what they import, which
// is exactly the case the short unit budget is not meant to cover.
const automationTests = [
  "apps/recorder/tests/lesson-recordings.test.ts",
  "apps/recorder/tests/run-command.test.ts",
  "packages/content/tests/content-build.test.ts",
  "packages/content/tests/lesson-files.test.ts",
  "packages/content/tests/play-through.test.ts",
  "tests/apply-ruleset.test.ts",
  "tests/boundaries.test.ts",
  "tests/check-agents.test.ts",
  "tests/check-staged.test.ts",
  "tests/ci-sync.test.ts",
  "tests/clean.test.ts",
  "tests/git-env.test.ts",
  "tests/labels.test.ts",
  "tests/lefthook-merge-guard.test.ts",
  "tests/lefthook-partial-stage.test.ts",
  "apps/web/tests/content.test.ts",
  "apps/web/tests/messages.test.ts",
  "apps/web/tests/verdict-words.test.ts",
  "tests/node-tools.test.ts",
  "tests/placeholders.test.ts",
  "tests/repo-tree.test.ts",
  "tests/ruleset-contexts.test.ts",
  "tests/serve-export.test.ts",
  "tests/skills-frontmatter.test.ts",
  "tests/sync-labels.test.ts",
  "tests/tooling-ignores.test.ts",
  "tests/verify-hooks.test.ts",
  "tests/workflows.test.ts",
];

// The one suite that needs `pnpm build`'s output on disk before it can run at
// all: it serves the exported site in `apps/web/out/` and asserts over HTTP.
// That is why it is its own project rather than another entry in
// `automationTests` — the default run (`pnpm test`, `pnpm test:coverage`, and
// ci.yml's `test` job) has no build to serve, and a suite that quietly built
// one for itself would pay for a second build in every workflow. It refuses to
// run against a missing or stale build instead, so the build stays the
// caller's to do exactly once. `pnpm run test:smoke` is what runs it, from
// `check:source` and from ci.yml's `static` job immediately after `Build`; the
// default scripts name only unit, component and automation. Naming the file
// here is still what keeps it out of `unit` below, whose glob would otherwise
// collect it on a 5-second budget.
const smokeTests = ["apps/web/tests/server-smoke.test.ts"];

// The suites that need a PostgreSQL server of the pinned version, which most checkouts
// do not have. `pnpm run test:database` runs them, in a CI job of its own, and no
// script a contributor owes does.
const databaseTests = [
  "apps/recorder/tests/postgres-system.test.ts",
  "apps/recorder/tests/slow-database-recording.test.ts",
];

// `apps/web/tsconfig.json` declares `paths: { "@/*": ["./src/*"] }`, and Vite reads
// none of it — `paths` is a type-checker instruction, not a resolver one. A
// test importing `@/components/ui/button` would fail to resolve without this,
// so the mapping is restated here against this file's own directory rather
// than against the process cwd, which `pnpm exec vitest` does not guarantee.
// `extends: true` on every project below is what carries it into all four.
const webSource = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "apps/web/src",
);

export default defineConfig({
  resolve: { alias: { "@": webSource } },
  test: {
    environment: "node",
    server: {
      deps: {
        // `next` ships no `exports` map, so `next/navigation` — which
        // `next-intl/navigation` imports, and `src/i18n/navigation.ts`
        // therefore reaches — is only resolvable by a bundler's extension search, never by Node's
        // ESM resolver. Letting Vite transform `next-intl` rather than handing
        // it to Node is what makes that import resolve the way it does in a
        // real build. This changes who resolves the module, not what is
        // executed.
        inline: [/next-intl/],
      },
    },
    // Cleanup is the runner's job, not each test's. A spy, a stubbed env var or
    // a stubbed global that outlives the test that created it turns a later
    // failure into a mystery whose cause is in a different file, and makes the
    // "each test passes when run alone" rule in AGENTS.md unenforceable.
    restoreMocks: true,
    clearMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    // A focused test silently shrinks the suite to one case. Failing on it
    // everywhere — not only under CI, which is the default — means the author
    // finds it before the commit rather than the pipeline finding it after.
    allowOnly: false,
    // Five projects, split by what a test actually touches rather than by
    // where it lives: a new `.test.ts` file is unit by default, a `.test.tsx`
    // file needs a DOM and joins `component` instead, the explicit automation
    // list receives the long budget only after its I/O needs are known,
    // `smoke` is the one suite that cannot run without a build to serve, and
    // `database` the one that cannot run without a PostgreSQL server. A
    // hung unit or component test (no I/O, so it can only be looping or
    // awaiting forever) is a bug that should be visible in seconds.
    // `coverage` below is unaffected by this split — Vitest collects and
    // thresholds coverage once for the whole run, never per project.
    //
    // `extends: true` is what carries `allowOnly: false` and the
    // restore/clear/unstub settings above into every project below; a
    // hand-written project object without it would silently drop them.
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["tests/**/*.test.ts", "{apps,packages}/*/tests/**/*.test.ts"],
          exclude: [...automationTests, ...smokeTests, ...databaseTests, fixtures],
          testTimeout: 5_000,
          hookTimeout: 5_000,
        },
      },
      {
        extends: true,
        test: {
          name: "component",
          // A React Client Component needs `document`/`window` to render, so
          // this project alone runs under jsdom; a `.test.ts` file stays on
          // the faster `node` environment inherited from the top level. An
          // asynchronous Server Component is out of scope for both — see
          // `writing-tests`.
          environment: "jsdom",
          include: ["tests/**/*.test.tsx", "{apps,packages}/*/tests/**/*.test.tsx"],
          exclude: [fixtures],
          setupFiles: ["./apps/web/tests/dom-setup.ts"],
          // No I/O here either: rendering a component and querying the
          // result is the same budget as a unit test.
          testTimeout: 5_000,
          hookTimeout: 5_000,
        },
      },
      {
        extends: true,
        test: {
          name: "automation",
          include: automationTests,
          // Repository automation tests shell out to git/node in temp
          // directories, which is slower than a unit test but must not be
          // allowed to hang CI.
          testTimeout: 120_000,
          hookTimeout: 120_000,
        },
      },
      {
        extends: true,
        test: {
          name: "smoke",
          include: smokeTests,
          // File reads and loopback requests: I/O like the automation
          // project's, so it gets the same budget rather than one nobody
          // measured.
          testTimeout: 120_000,
          hookTimeout: 120_000,
        },
      },
      {
        extends: true,
        test: {
          name: "database",
          include: databaseTests,
          // Filling 2 million rows took 12 seconds and one run up to 10, measured on
          // 4 cores on 2027-01-02. A CI runner is slower, and still well inside this.
          testTimeout: 120_000,
          hookTimeout: 120_000,
          // They share one server, and each drops the database it finds there.
          fileParallelism: false,
        },
      },
    ],
    coverage: {
      provider: "v8",
      reportsDirectory: "coverage",
      reporter: ["text", "lcov"],
      // Report every source and automation file, so an untested module shows
      // up as 0% instead of vanishing from the denominator.
      include: ["{apps,packages}/*/src/**/*.{ts,tsx}", "scripts/**/*.mjs"],
      // No top-level lines/functions/statements/branches here: Vitest's v8
      // provider checks those against the coverage of *all* included files
      // combined (src and scripts together), which would let a well-tested
      // src/ subsidize an untested scripts/ file or vice versa. Each glob
      // below is its own independent threshold set instead, so the src/ zones,
      // scripts/**, and scripts/lib/guard/** are each judged only against
      // their own coverage.
      thresholds: {
        // The floor covers the zones whose code is this repository's own
        // logic. The site's `src/app/**` and the `.tsx` half of `src/components/**` are
        // deliberately absent: they are Next.js entry points and rendered
        // markup, and a floor they cannot meet would only teach the next
        // author to move the number. What exercises them instead is
        // `apps/web/tests/server-smoke.test.ts`, which serves the exported site and
        // asks it for a page over HTTP. Nothing of that shows up here: the
        // build rendered those pages in a process of its own, so the v8 provider reports
        // these files at whatever the in-process tests reach and no number
        // below moves when the smoke suite passes. They stay inside `include`
        // above, so they still report as a percentage — they simply have no
        // floor to trip. This is a narrower threshold glob, not a
        // `coverage.exclude` entry, which AGENTS.md forbids by name.
        "apps/web/src/core/**": {
          lines: 80,
          functions: 80,
          statements: 80,
          branches: 80,
        },
        // A package renders nothing, so all of it is held to the same floor.
        "packages/*/src/**": {
          lines: 80,
          functions: 80,
          statements: 80,
          branches: 80,
        },
        // The recorder's gateways run against a real PostgreSQL only, in the
        // `database` project, which no coverage run includes.
        "apps/recorder/src/{entities,use-cases,controllers,presenters}/**": {
          lines: 80,
          functions: 80,
          statements: 80,
          branches: 80,
        },
        // `src/components/**` mixes rendered markup with plain logic — a
        // hook, a formatter, a client for a JSON endpoint — and only the
        // `.tsx` files have a rendering step to excuse them. The `.ts` files
        // are held to the same floor as the zones above, so moving logic out
        // of `src/core/` into a component module is not a way out of one.
        "apps/web/src/components/**/*.ts": {
          lines: 80,
          functions: 80,
          statements: 80,
          branches: 80,
        },
        // scripts/lib/guard/** is the credential/path-detection rule engine —
        // the most security-critical code in the repository — so it carries a
        // higher floor than the rest of scripts/**. Measured baseline at the
        // time this floor was set: 90.9% statements, 82.35% branches, 100%
        // functions, 90% lines. Each value below is that measurement rounded
        // down to the nearest multiple of 5.
        "scripts/lib/guard/**": {
          lines: 90,
          functions: 100,
          statements: 90,
          branches: 80,
        },
        // Last raised by issue #98 against a measured baseline of 88.52%
        // statements, 80.05% branches, 93.79% functions and 88.48% lines,
        // each rounded down to the nearest multiple of 5 — the convention
        // every raise here has used (#44, #88, #98). Three of the scripts
        // that baseline was measured over have since left the tree with the
        // packaging gates (issue #4); the floor is deliberately left where it
        // was rather than re-fitted to whatever the smaller tree now scores.
        // It exists so a new automation script can't ship with zero tests and
        // nothing reporting the number moving; scripts/lib/guard/** also
        // counts toward this aggregate, on top of its own stricter floor
        // above.
        "scripts/**": {
          lines: 85,
          functions: 90,
          statements: 85,
          branches: 80,
        },
      },
    },
  },
});
