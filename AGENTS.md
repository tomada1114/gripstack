# Project Guide

Gripstack is a learning site for engineering fundamentals. What it does is in `docs/`;
start at [docs/README.md](docs/README.md). How it is built, and why, is in the skills.
This file is what every coding agent has to know before it knows its task: how to check
a change, how the source is laid out, and which rules hold in every task.

Codex reads this file and `.agents/skills/` directly. Claude Code reads the same text
through `CLAUDE.md`, which only imports this file, and through one symlink per skill
under `.claude/skills/`. Nothing here depends on a skill, a rule or a setting outside
the repository, so a fresh clone or a cloud environment works the same way.

## Where to write what

| What it is                                               | Where it goes                              |
| -------------------------------------------------------- | ------------------------------------------ |
| A value a tool can enforce                               | The tool's config; never repeated in prose |
| A rule every task needs, whatever it is                  | This file                                  |
| How one kind of change is made, and the design behind it | A skill under `.agents/skills/`            |
| What the site does: its features, its screens and copy   | `docs/product/`                            |
| The visual direction, and the UX rules                   | `docs/design.md`, `docs/design/`           |
| Set-up, and the first ten minutes with a checkout        | `README.md`                                |

- A skill never names a path under `docs/`; it says what kind of document it needs, and
  this table says where that is.
- Write a decision in the present tense, with its reason, in the document that owns the
  subject. There is no decision log and no change log; git and the pull request hold the
  history.
- Every relative link has to resolve; `pnpm agents:check` fails otherwise.

## Set-up and commands

`scripts/setup.sh` prepares a fresh clone or a cloud environment in one step. It is safe
to run again.

```sh
pnpm check:quick   # format check, lint, typecheck, tests: the everyday gate
pnpm check:source  # everything CI runs on the source: the above, the build, the smoke test, coverage
pnpm fix           # ESLint autofix, then Prettier
pnpm test          # tests only; one file: pnpm exec vitest run apps/web/tests/<name>.test.ts
pnpm test:coverage # tests with the coverage floors enforced
pnpm content:build # checks every lesson and writes its JSON to apps/web/public/; `pnpm build` and `pnpm dev` start with it
pnpm build         # exports the site to apps/web/out/; also type-checks the App Router entry points
pnpm test:smoke    # serves the last `pnpm build` and asserts over HTTP
pnpm test:browser  # drives the last build in a real browser: `running-the-app`
pnpm test:database # the recorder on a disposable PostgreSQL; CI runs it, no other script does
pnpm record        # runs a challenge on that PostgreSQL and writes its record.json: `recording-runs`
pnpm record:check  # records again and compares with what is committed; CI runs it too
pnpm agents:check  # skill links, skill contents, AGENTS.md size, document links, MCP pins
pnpm hooks:verify  # is the pre-commit hook really installed; `pnpm hooks:install` repairs it
pnpm clean         # remove build and tool caches; `pnpm clean:deep` also removes node_modules
```

These do not end, or write outside the checkout:

```sh
pnpm dev           # development server on http://localhost:3000; does not end
pnpm start         # serve apps/web/out/ from the last `pnpm build`; does not end
pnpm repo:labels   # writes to GitHub: create or update labels from .github/labels.yml
pnpm repo:ruleset  # writes to GitHub: apply .github/rulesets/; needs an admin's token
```

- Hooks and CI call these scripts and define no check of their own.
- Remove files with `pnpm clean`, not `rm -rf`: the script refuses a path that leaves
  the repository.
- Run every command from the root, whatever it checks. A tool all projects share is a
  dependency of the root; what one application needs is in its own `package.json`.
- The root `package.json` pins Node and pnpm, and `pnpm install` fetches both. Do not
  relax `devEngines`, and start a script through `pnpm run` or `pnpm exec`: plain `node`
  may be another version.

### Running a server without taking over the developer's

- Try `pnpm build && pnpm test:smoke` first: it starts its own server on a free port and
  stops it. Start one yourself only for what that cannot show.
- Use a free port (`pnpm dev --port <free>`), and stop that server before your turn
  ends.
- Never stop, restart or bind the developer's server on :3000.
- Open no browser window and take no focus (`open`, `gh … --web`); give the URL instead.

## Validating a change

Run the narrowest check that can fail while you work, then `pnpm check:quick`, and
`pnpm check:source` before a pull request.

| What you changed                                                           | The narrowest check that can fail                              |
| -------------------------------------------------------------------------- | -------------------------------------------------------------- |
| A module under `apps/` or `packages/`, or a component with a rendered test | `pnpm exec vitest run <project>/tests/<name>.test.ts` (`.tsx`) |
| A catalog under `apps/web/messages/`                                       | `pnpm exec vitest run apps/web/tests/messages.test.ts`         |
| An import that crosses a zone of the site                                  | `pnpm exec vitest run tests/boundaries.test.ts`                |
| An import that crosses a layer or a package                                | `pnpm exec eslint <file>`                                      |
| A page, layout or route under `apps/web/src/app/`, or any style            | `pnpm build && pnpm test:smoke`                                |
| Layout, focus or history of a screen, or its contrast                      | `pnpm build && pnpm test:browser`                              |
| A gateway or a setup under `apps/recorder/src/`                            | `pnpm test:database`, with the server `recording-runs` names   |
| A lesson or the theme list under `lessons/`                                | `pnpm content:build`                                           |
| A script under `scripts/`                                                  | `pnpm exec vitest run tests/<script>.test.ts`                  |
| A workflow under `.github/workflows/`                                      | `pnpm exec vitest run tests/workflows.test.ts`                 |
| A skill, this file, `docs/`, or an MCP server entry                        | `pnpm agents:check && pnpm test`                               |
| A `package.json` or `pnpm-workspace.yaml`                                  | `pnpm install && pnpm check:source`                            |

A behavior change starts from a failing test: `developing-test-first`.

## Architecture

A pnpm workspace: programs under `apps/`, what they share under `packages/`.
`structuring-packages` names the ones still to come.

```text
apps/web/         # the site: Next.js, exported as static files
├── src/
│   ├── core/       # framework-free vocabulary and decisions: pure functions, a Result type
│   ├── i18n/       # the locale list, its routing, the typed message catalogs
│   ├── components/ # UI: shadcn/ui copies under ui/, this app's own beside them
│   └── app/        # the Next.js App Router tree
├── messages/       # one JSON catalog per locale, shaped by en.json
└── tests/          # the site's tests; none sits beside the source
apps/recorder/    # runs a challenge on the real product; never deployed
packages/         # what programs share; each publishes src/index.ts and has its tests/
├── content/        # the rules of a lesson, and the build that turns lessons into JSON
├── contract/       # the shapes of the published JSON, and the parser of each
└── player/         # how a lesson advances: one state machine, for every client
lessons/          # the material: themes.yaml, and a folder per lesson
scripts/          # repository automation in .mjs; runs on plain Node
tests/            # the tests of the repository itself: its scripts, gates and boundaries
```

The site is exported as static files: no proxy, no route handler, and nothing under
`apps/web/src/` reads `process.env`. `/` asks for the language, and every other page is
under `/ja/` or `/en/`.

**Between projects.** A package knows no screen, no web framework and no host, and
nothing imports an application. A package is imported by its name alone,
`@gripstack/<package>`.

**Inside a package or the API**, imports point inwards through four layers: entities
(`entities/`) ← use cases (`use-cases/`) ← interface adapters (`controllers/`,
`presenters/`, `gateways/`) ← frameworks and drivers (the rest of `src/`).

**Inside the site**, imports run one way: `app` → `components` → `core`. `i18n` is a
leaf that `app` and `components` read. `core` names no framework and no vendor. A zone
is reached through what it publishes, never through a private module behind it.

`eslint.config.mjs` holds all of these edges and the per-file size limit, and
`tests/boundaries.test.ts` fails when one of them stops being held.

### What is contract and what is private

Nothing here is published to a registry. The contract is what a caller outside the
process observes (the URLs of the site), what a zone's surface file exports, the locale
list, and the message keys. Everything else is private and free to change. A pull
request that changes a contract says so in one line a caller can act on.

## Skills

Before starting work of a kind below, read that skill's `SKILL.md`; the list an agent
shows at start-up may hold names only.

| Skill                   | Load it when you are working on                                                        |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `structuring-packages`  | a package, a layer, a use case, an import between them                                 |
| `authoring-lessons`     | a lesson under `lessons/`: its slides, questions, challenge, text or figure            |
| `recording-runs`        | `record.json`, `apps/recorder`                                                         |
| `storing-progress`      | a table, a migration, a write to D1, a backup                                          |
| `designing-the-api`     | `/api/v1`, its client, the content JSON                                                |
| `authenticating-users`  | login, sessions, who may read what                                                     |
| `deploying-the-site`    | Cloudflare, environments, previews, secrets, releases                                  |
| `developing-test-first` | the order of work on a behavior change or a bug fix under `apps/web/src/`              |
| `writing-typescript`    | a `.ts` module or a `.tsx` component under `apps/web/src/`                             |
| `writing-tests`         | a test: its body, its file and project, a coverage floor, an `expectTypeOf`            |
| `building-app-routes`   | a page or a layout under `apps/web/src/app/`, the static export, `next.config.ts`      |
| `building-screens`      | the states a screen renders and its accessibility                                      |
| `designing-ui`          | the design system: a token, a component, a lecture figure, any styling                 |
| `localizing-ui`         | a UI string, a catalog under `apps/web/messages/`, a module under `apps/web/src/i18n/` |
| `writing-japanese-copy` | Japanese a reader sees, in a lesson or the UI                                          |
| `designing-errors`      | an error type or an `ERR_*` code                                                       |
| `running-the-app`       | evidence from a running server that no test asserts                                    |
| `writing-repo-scripts`  | a `.mjs` under `scripts/`                                                              |
| `changing-gates`        | a CI workflow, `lefthook.yml`, a ruleset, or a tool config                             |
| `managing-dependencies` | adding, bumping or removing a package, or an MCP server's pin                          |
| `authoring-skills`      | a skill under `.agents/skills/`                                                        |

## Security

- Never read or write `.env*` (the `.example`, `.sample` and `.template` variants are
  fine) or anything under `secrets/`: no `cat`, no `grep`, no copy.
- Never write a credential into a tracked file.
- Never pass `--no-verify`, never switch the hook off through the environment, never
  force-push.
- `pnpm-lock.yaml` is generated by `pnpm install`, never edited by hand.
- Read or change an agent's permission settings (`.claude/settings*.json`,
  `.codex/rules/`) only when the owner asks for it in that session.
- **Never weaken a gate to make a run pass**: no lowered coverage floor, no new
  `coverage.exclude` entry, no removed or relaxed lint rule, workflow or supply-chain
  setting, no dropped `--frozen-lockfile`, no `@ts-ignore`, no blanket `eslint-disable`,
  no skipped or deleted test. If a gate is wrong, say so and let a human decide.
- When a command is denied, by a setting, a hook or a person, do not look for another
  spelling of it. Fix what made it look necessary, or stop and ask.

## Enforcement layers

| Layer                 | Fires on       | Applies to             | Holds                                                               |
| --------------------- | -------------- | ---------------------- | ------------------------------------------------------------------- |
| `lefthook` pre-commit | `git commit`   | every author, any tool | format, lint, types, related tests, the agent check, staged secrets |
| CI and the ruleset    | a pull request | every author, any tool | the full source gate, security scans, the title, no direct push     |
| This file             | session start  | every agent            | what neither of the two above can judge                             |

A rule goes in the highest layer that can hold it. No rule lives in a mechanism only one
agent has, such as a Claude Code hook or a Codex rule file, because the other agent and
every human would then work without it.

Neither mechanical layer sees everything: a secret read by a shell command outside a
commit, a hook switched off through the environment, and a hand-edited lockfile pass
both. Those rules hold as instructions, here. `changing-gates` has the details.

## Conventions

- Committed code, comments, configuration, documents and skills are in English. The
  exceptions are the string values in `apps/web/messages/*.json`, the Japanese texts
  under `lessons/`, the templates named in the next rule, and a literal whose exact
  bytes are what a test or an example exercises; the prose around it stays English.
- Issues and pull requests are in Japanese, and so are their templates under `.github/`.
  A pull request title keeps its English Conventional Commit prefix, which CI checks:
  `fix: 席が2回売れる不具合を直す`.
- A comment carries only what the code cannot: a non-obvious reason, a trap for the next
  edit, an outside constraint. Default to none. TSDoc on a published symbol is a
  contract and stays.
- Do what was asked and nothing more. Prefer editing a file to adding one. Report an
  improvement you spot outside the task instead of making it.

## Code Review Rules

Report what a gate cannot see, most serious first:

- a behavior change with no test that fails without it;
- a weakened gate, a new dependency or a wider workflow permission the description does
  not explain;
- a secret, request content or a provider's error text that reaches a log, an error
  message or a response;
- a contract change the description does not name;
- a screen that renders only its happy path, or a string not taken from a catalog;
- a rule written in two places, or in a place only one agent reads.

Do not report formatting, lint or type errors; the gates do.
