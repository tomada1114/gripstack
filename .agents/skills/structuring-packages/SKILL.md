---
name: structuring-packages
description: >
  Covers which workspace package, domain and layer code belongs to: the monorepo of
  apps/web, apps/api, apps/recorder and packages/content, learning, identity, player and
  contract; the four Clean Architecture layers and the direction of imports; where DDD
  aggregates and value objects are used; commands and queries as use cases; and what has
  to stay free of the web so that a mobile app can share it. Use when adding a package,
  a use case, a gateway or a domain rule, when an import crosses a package or a layer,
  or when the workspace/boundaries lint rule refuses one.
---

# Structuring Packages

**Owns:** the packages of the monorepo, the layers inside them, the direction of
imports, and what must not know the web. **Does not own:** what a lesson contains
(`authoring-lessons`); how it is recorded (`recording-runs`); tables
(`storing-progress`); the HTTP contract (`designing-the-api`); login
(`authenticating-users`); TypeScript idiom (`writing-typescript`).

The rule above every other: **a mobile app must stay possible.** A choice that works
only on the web is wrong even when nobody is building the app yet.

## The packages

```text
apps/
  web/        Next.js, exported as static files
  api/        the Worker: serves those files and the API
  recorder/   runs real systems and writes recordings; on a developer's machine or in CI only
  mobile/     later
packages/
  content/    the rules of a lesson, and building lessons into JSON
  learning/   the rules of progress and review, and their use cases
  identity/   wraps the authentication library
  player/     how a lesson advances: one state machine
  contract/   the shapes of the API and of the content JSON
lessons/      the teaching material itself: data, not code of the site
```

- `player`, `learning`, `content` and `contract` know no screen, no HTTP server, no
  database and no Cloudflare API. `apps/mobile` will import them as they are.
- `player` imports `contract` and nothing else, no library either. Enforced by: `ONLY`
  in `scripts/lib/workspace-boundaries.mjs`.
- A package is reached through its published entry only: `@gripstack/<package>`, which
  its `package.json` maps to `src/index.ts`. Nothing imports an application.
- The package names and borders are a proposal that the first six themes test. Moving a
  border is fine; blurring one is not.

**Why a monorepo:** there are four programs already, and a package border is what stops
a screen's component from being imported into code a mobile app shares. Folders in one
app would not stop it; several repositories would split one change over many.

## Adding a package

Add one with the code that fills it, never as an empty folder.

1. `packages/<name>/package.json`: `"name": "@gripstack/<name>"`, `"private": true`,
   `"type": "module"`, and `"exports": "./src/index.ts"`. There is no build step: what
   imports it compiles the TypeScript.
2. `src/index.ts`, naming every symbol it publishes, and the tests in
   `packages/<name>/tests/`.
3. `pnpm --filter <importer> add @gripstack/<name> --workspace` for each project that
   uses it.

Lint, the type check, the tests and the coverage floor find it by its path, so no config
changes.

**Node runs a package's TypeScript as it is** when a command such as the content build
or the recorder starts: it takes the types away and does nothing else. So a relative
import in `packages/` carries its extension (`./lesson.ts`), and no syntax that needs
compiling is used, such as a parameter property or a namespace. Enforced by:
`packages/relative-imports-carry-their-extension` in `eslint.config.mjs`, and
`erasableSyntaxOnly`. An application that Node starts needs its `src/` in that lint
block too, as `apps/recorder` has: the type check, the tests and a bundler pass without
the extension, and only the command fails, with `ERR_MODULE_NOT_FOUND`.

## Three domains, treated differently

| Domain              | What it is                    | How it is modelled                                                                                                                                          |
| ------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content `content`   | The core: most rules are here | Full DDD. The aggregate is the lesson; IDs, picks and test results are value objects. A broken rule stops the build                                         |
| Learning `learning` | Supporting                    | Light DDD. "A question whose first pick missed enters review", "getting there without help takes it out". It knows the content only by item ID              |
| Account `identity`  | The same in every service     | Not modelled: a proven library does it, wrapped so that nothing else imports the library. Writing one's own authentication puts readers at risk for no gain |

**How a rule is modelled in `content`.** What a file says is a draft, a plain type such
as `LessonDraft`. One function per concept (`createLesson`, `createId`,
`createRecording`) checks a draft and returns the value or every rule it broke, as
`Checked<T>`. The value's type is branded, so a draft is not assignable to it: code that
receives a `Lesson` never checks it again. The parts of a lesson are reached through the
lesson, and a rule that needs several lessons stands beside the curriculum. A broken
rule is a returned value and not an exception, because a writer wants all of them in one
run.

Use the same words everywhere: change, theme, lesson, slide, question, challenge, item,
decision, option, test, reason, recording, run, review item.

## Four layers, imports point inwards

| Layer (inner to outer) | Folder in `src/`                           | Holds                                                                                           |
| ---------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Entities               | `entities/`                                | The rules of a domain. No HTTP, no database, no UI                                              |
| Use Cases              | `use-cases/`                               | One per operation. Defines its input and output boundary and the gateway interfaces it needs    |
| Interface Adapters     | `controllers/`, `presenters/`, `gateways/` | Controllers (HTTP to input), presenters (output to response), gateway implementations (Drizzle) |
| Frameworks and Drivers | The rest of `src/`, the entry included     | The Worker, D1, the authentication library, Next.js                                             |

- The folder name is what makes a file part of a layer, in a package and in `apps/api`
  alike. A file in a layer may not import the rest of `src/`, because the entry and a
  `helpers/` folder can both lead back outwards. Code with no layers, such as `player`,
  stays directly in `src/`. The site has zones of its own instead, in AGENTS.md.
- The accepted cost is more files per operation. What it buys is a second way in (the
  app) and a second way out (another database) without touching the rules.
- An import that points outwards, into another package's private module, or from a
  package to a screen, a web framework or a host fails lint. Enforced by:
  `scripts/lib/workspace-boundaries.mjs`, which `tests/boundaries.test.ts` drives
  through `eslint.config.mjs`.
- No state that the next request relies on is kept in the Worker's memory. Login and
  progress are in the database. **BACKGROUND:** `deploying-the-site`.

## Commands and queries

- **A write is one command, one use case**, and goes through the entities: `solve-item`,
  `add-review-item`, `remove-review-item`, `delete-account`.
- **A read is a query**, such as `get-progress`. It is also a use case behind a gateway
  interface, and skips only the building of entities: SQL returns the shape the caller
  needs.
- One database serves both. Event sourcing is out: only the present state is stored.

**Split the databases** only when reads, by volume or shape, no longer fit in the one
that takes the writes.

## The mobile split

- The app is assumed to be React Native with Expo. It shares the content JSON, the API,
  the rules of learning, the state machine and the types. It builds its own figures,
  controls and look.
- JSON and REST are the border, so Swift or Kotlin stay possible.
- Wrapping the site in an app is not an option: Apple rejects an app that is a
  repackaged website (<https://developer.apple.com/app-store/review/guidelines/> 4.2,
  checked 2026-12-31).

## How each kind of code is tested

| Subject                | How                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| Entities               | Unit tests. No database, no screen                                                                             |
| Use cases and gateways | Against a local D1, including: the same operation sent twice ends the same, and no user reaches another's rows |
| API                    | Does each answer have the agreed shape? Once an app is out, calls in the old version's shape stay in the suite |
| Lesson player          | Unit tests of the state machine, and a sweep that takes every lesson to its last step                          |
| Screens                | Only the main paths end to end: finish a lesson; log in and see it recorded; delete the account                |

**REQUIRED:** `writing-tests` for the test itself, `developing-test-first` for the
order.
