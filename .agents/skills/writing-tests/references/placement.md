# Where a test goes

Read before adding a test file, and when a coverage run drops below a floor: where the
file lives, which vitest project it joins, and which floor governs what it covers.

## Location: `tests/`, never beside the source

A test of an application or a package lives in its own `tests/`, such as
`apps/web/tests/<subject>.test.ts` or `.test.tsx`, and a test of the repository itself
(a script, a gate, a boundary) at `tests/<subject>.test.ts`. Each is named after the
seam it covers rather than after a file path — `apps/web/tests/home-page.test.tsx` for
the page component, `apps/web/tests/app-routes.test.ts` for the page tree,
`apps/web/tests/result.test.ts` for the `Result` vocabulary. Never co-locate a test next
to the module it covers.

This is settled, and it is deliberately against the App Router convention of keeping a
test beside its component. Four mechanical reasons, each of which would have to be
undone to move a test into `apps/web/src/`:

- `coverage.include` in `vitest.config.ts` is the `src/` of every application and
  package, and `scripts/**/*.mjs`. A test file under `apps/web/src/` would count itself
  as covered source and quietly lift every floor it sits under — the one direction a
  coverage number must never move by accident.
- The `unit` and `component` projects select on the `tests/` of the root and of each
  project plus the file extension, and the automation project is an explicit list of
  paths. A co-located test joins no project until every one of those globs is widened.
- `eslint.config.mjs` scopes rules by tree: the `tests/vitest-rules` and
  `tests/relaxations` blocks match the same trees, while `source/size-budget`'s 200-line
  cap matches every `src/` and the Next.js rule set `apps/web/src/**`. A test under
  `apps/web/src/` would get the source rules and none of the test ones.
- `next build` compiles the `apps/web/src/` tree. A test file there is build input.

`tests/fixtures/` is reserved for data under test, not test modules. Nothing under it is
linted, formatted, type-checked, spell-checked, or collected as a test —
`eslint.config.mjs`, `.prettierignore`, `tsconfig.json`, `typos.toml` and
`vitest.config.ts` all skip it, and `tests/tooling-ignores.test.ts` holds the five
together. That is what makes the tree usable for a fixture that is _meant_ to be
malformed or to fail, or for a whole project belonging to another toolchain, driven from
an `automation` test as a child process.

## Choosing a project

`vitest.config.ts` splits `test.projects` five ways. Placement follows from what the
file actually touches and which environment it needs — never from its name or its
subject:

- **`unit`** — a `.test.ts` file under any of those `tests/`, the default. The test
  imports only the `src/` of its own project (plus, as a deliberate exception, the
  pure-function modules under `scripts/lib/`) and touches no filesystem, subprocess, or
  git. Node environment, 5-second budget.
- **`component`** — a `.test.tsx` file under the same trees, selected by the extension
  alone. This is the only project running under jsdom, and the only one loading
  `apps/web/tests/dom-setup.ts`, which registers the DOM matchers and Testing Library's
  `cleanup`. A test that renders a component under jsdom goes here by being written as
  `.tsx`; there is no list to join. `apps/web/tests/home-page.test.tsx` renders a
  synchronous Server Component and `apps/web/tests/locale-error.test.tsx` the Client
  Component `apps/web/src/app/[locale]/error.tsx`; under jsdom both render the same way.
  Neither has I/O, so the project keeps the same short budget as `unit`.
- **`automation`** — the explicit `automationTests` list at the top of
  `vitest.config.ts`, with a 120-second budget. Everything that shells out, reads or
  writes a temp directory, spawns `git`/`node`, or walks whole trees on disk asserting
  against files rather than against imported code.
- **`smoke`** — the `smokeTests` list beside it, one file today. A test joins it only
  when it cannot run without `pnpm build`'s output on disk: it serves the exported site
  in `apps/web/out/` and asserts over `fetch`. That is what makes it a project of its
  own rather than another automation entry — the default run (`pnpm test`,
  `pnpm test:coverage`, and ci.yml's `test` job) names only `unit`, `component` and
  `automation`, because there is no build there to serve and a suite that built one for
  itself would pay for a second build in every workflow. `pnpm run test:smoke` is what
  runs it, from `check:source` and from ci.yml's `static` job, both times straight after
  `Build`. A test here checks the build it was handed rather than making one:
  `apps/web/tests/server-smoke.test.ts` fails with an instruction when
  `apps/web/out/index.html` is missing, and again when it is older than what the build
  reads (its `BUILD_INPUTS`: the site, `lessons/`, the packages), because a run against
  last commit's build passes every assertion while proving nothing about the change.
  Adding a file here is a claim that no in-process test could have asserted the same
  thing; prefer `automation` whenever one could.
- **`database`** — the `databaseTests` list, for a test of the recorder that needs a
  real PostgreSQL. `pnpm run test:database` and ci.yml's `database` job run it, and
  neither `pnpm test` nor `check:source` does. Coverage does not see it, so the floor of
  `apps/recorder` leaves out the gateways. Logic that can be tested without a server
  goes into a function of its own with a `unit` test.

A test that needs a real browser joins none of the five. It is a `.spec.ts` under
`apps/web/tests/browser/`, which Playwright runs: `pnpm build && pnpm test:browser`, and
ci.yml's `browser` job. It imports `it` from `site.ts`, which serves the export, and
takes the texts it expects from the published lesson and the catalogs. jsdom has no
layout, so a width, a coordinate, a contrast or the browser's own back button is tested
there, and everything else stays in `component`, which is faster and needs no build.

The two directions fail differently, which is why `automation` is a list rather than a
glob. Forgetting to register a test that does I/O leaves it in `unit`, where the short
budget makes it time out loudly rather than pass on a budget nobody chose. Listing a
pure test in `automationTests` is the quiet mistake: it still passes, just on a budget
far longer than it needs. So a new test starts in `unit` (or in `component`, by its
extension) and joins `automationTests` only when its I/O is deliberately reviewed.

**Why the timeouts differ:** a `unit` or `component` test has no I/O, so if it hangs the
only possible cause is an infinite loop or an unresolved promise, and a short timeout
surfaces that in seconds. An `automation` test legitimately needs the long budget for a
real subprocess or temp-directory operation — giving it the short one would make correct
tests flaky.

Coverage is collected once for the whole run, never per project, so the split above
changes nothing about which floor applies.

## Coverage floors

`coverage.include` lists source and automation files on purpose: a file with no test
still counts toward the denominator at 0% instead of vanishing from it. A new file is
covered from the moment it exists — write its test in the same PR, not as follow-up.

**There is no top-level floor, and that is a decision rather than an omission.** The v8
provider checks a top-level threshold against the coverage of _all_ included files
combined, so one number over `apps/web/src/` and `scripts/` together would let a
well-tested zone subsidize an untested file in the other. Independent per-glob threshold
sets are what stop that: each is judged only against its own coverage, and each answers
a different question.

- **The `apps/web/src/` zones** named in `coverage.thresholds` carry the baseline floor
  for this repository's own logic. That glob is deliberately narrower than
  `coverage.include`: `apps/web/src/app/**` and the `.tsx` files under
  `apps/web/src/components/**` carry **no floor at all**. They are framework entry
  points and rendered markup, exercised by a component render or a build rather than by
  a unit test, and a floor they cannot meet would only teach the next author to move the
  number. They stay inside `coverage.include`, so an untested file there still reports
  as a percentage — it simply has no floor to trip. That distinction is the whole point:
  a narrower _threshold_ glob keeps the number visible, while a `coverage.exclude` entry
  would hide it, which is what AGENTS.md's "never weaken a gate" forbids by name.
  Widening or narrowing the threshold glob is a decision to argue for in a PR.
- **`packages/*/src/**`** carries the same floor for all of a package, which renders
  nothing.
- **`apps/web/src/components/**/*.ts`** splits the zone by extension. Its `.ts` files
  are plain logic — a hook, a formatter, a client for a JSON endpoint, `cn` — with no
  rendering step to hide behind, so they carry the same baseline floor as the
  `apps/web/src/` zones above. A module earns the markup exemption only by being a
  `.tsx` component; moving logic out of `apps/web/src/core/` into a component module is
  not a way out of a floor.
- **`scripts/**`** was never measured before it was added to `coverage.include`, so its
  floor is the last measured coverage rounded down to a clean value, not a guessed
  target — it has been raised as coverage grew (see the dated comments in
  `vitest.config.ts`). Raise it again as real coverage grows; never invent a number
  ahead of the measurement.
- **`scripts/lib/guard/**`** — the credential and path detection rule engine, the most
  security-critical code in the repository — carries its own higher floor, so it cannot
  regress just because it is dragged along by whatever number the broader `scripts/**`
  tree happens to sit at. It counts toward that aggregate too, on top of its own floor.
  The two trees' branch floors are set independently and are raised as each tree's own
  measured branch coverage grows, so do not assume one bounds the other.

See `vitest.config.ts`'s `coverage.thresholds` for the current numbers; this skill
deliberately does not repeat them, since a copied number goes stale the moment the
config changes.

**Coverage stops at the process boundary.** The v8 provider instruments the Vitest
workers and nothing else, so an `apps/web/src/` module that only ever executes inside a
process the test spawns reports 0% however thoroughly the integration test exercises it
— and 0% against a floor fails the run. Design for it rather than discovering it: keep
the part that runs in the child thin and put the logic behind it in a module the test
can also call in-process.

- **Branch coverage is the one that matters.** Cover both sides of a conditional rather
  than adding a trivial test whose only effect is moving a line/statement percentage.
- **A floor is never lowered, and no file is added to `coverage.exclude` to move a
  number** — AGENTS.md's "Security" holds that prohibition for every agent, including
  one whose task is only "make CI green." What this skill owns is which floor applies
  and why.

## Commands

```bash
pnpm exec vitest run apps/web/tests/<name>.test.ts   # one file, fast iteration
pnpm test:coverage                                   # full suite with floors enforced
pnpm build && pnpm run test:smoke                    # the smoke project, which needs the build
```

If `pnpm test:coverage` fails on a floor, add real coverage for the uncovered branch —
do not adjust the threshold or the include list.
