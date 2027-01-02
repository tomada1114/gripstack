---
name: running-the-app
description: >
  Covers getting evidence from the running Next.js application when no test asserts the
  behavior: pnpm build then pnpm test:smoke first, then pnpm dev --port or pnpm start
  --port on a free port with curl, the next-devtools MCP server's nextjs_index and
  nextjs_call, a host browser tool, asking a human to look once, telling whether a
  server is serving the fresh build of this checkout, stopping it, and the evidence a
  pull request carries. Use when asked to run the app, check a page or a route in a live
  server, or show that a change works.
---

# Running the App

**Owns:** how an agent observes the running application — which kind of evidence, in
what order, from which server — and what that evidence looks like in a pull request.
**Does not own:** the rules for starting a server beside the developer's, which
AGENTS.md's "Running a server without taking over the developer's" states and this skill
follows; writing a page (`building-app-routes`); a smoke assertion's body and file
(`writing-tests`); the visual review of a screen (`designing-ui`).

Two suites look at the exported site for you: the smoke test over HTTP, and the browser
tests in a real Chromium. Observe by hand only what neither asserts.

## Evidence, cheapest first

Stop at the first tier that shows what the change does.

1. **`pnpm build && pnpm test:smoke`.** It serves the exported site in `apps/web/out/`
   on a port the OS picks, refuses a stale export, and stops the server itself. When it
   covers the behavior, it is the whole answer; when a lasting assertion would, add one
   there instead of observing by hand.
2. **`pnpm build && pnpm test:browser`.** Layout, focus, history, contrast: see "The
   browser tests" below. Here too, a lasting assertion is better than a look.
3. **A server of your own, then `curl`.** For what the suite does not ask: a page's
   HTML, a status code, a header. See "Starting and stopping your own server" below.
4. **The next-devtools MCP server.** This repository registers it in `.mcp.json` for
   Claude Code and in `.codex/config.toml` for Codex, which loads that file only for a
   project you trust. It answers only for a `next dev` server: errors with source-mapped
   stacks, the route list, compilation issues across every route, and the project path
   the server runs from.
5. **A browser tool the host provides**, for what only a client shows: behavior after
   hydration, a console error, a focus move. Use it only when it neither opens a window
   on the developer's screen nor takes focus; otherwise this tier is the human's.

## The browser tests

`apps/web/tests/browser/*.spec.ts`, run by Playwright and not by Vitest. Each worker
serves `apps/web/out/` on a free port and stops it, and a stale export is refused, so
`pnpm build` comes first. CI runs them in a job of their own; `check:source` does not,
because they need a browser.

- **On a developer's machine**, once per Playwright version:
  `pnpm --filter @gripstack/web exec playwright install --only-shell chromium`. It goes
  to a cache in the home directory. CI's `pnpm test:browser:setup` also installs system
  packages with `sudo`.
- **In a cloud session** the download may be blocked and a Chromium is usually there
  already, of another version than Playwright asks for. Name it:
  `BROWSER_TEST_EXECUTABLE=/opt/pw-browsers/chromium pnpm test:browser`. CI decides when
  the two differ.
- **One test**: `pnpm test:browser -g "fits 320px"`, and `--last-failed` after a red
  run. `--trace on` keeps a trace of each test in `apps/web/test-results/`, which Git
  ignores.
- It is headless and takes no focus. Do not pass `--headed` or `--ui` on a developer's
  screen.

## Starting and stopping your own server

- **A free port.** Ask the OS rather than guessing:
  `node -e "const s=require('node:net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})"`.
  Never :3000, and never a port another process holds — a sibling worktree's server may.
- **Which server.** `pnpm dev --port <port>` recompiles on every edit and is the only
  one the MCP server talks to. `pnpm start --port <port>` serves `apps/web/out/` from
  the last `pnpm build`, so it shows the files a reader gets and goes stale on the next
  edit. It stands in for a static host: the real host's headers and its `/api/*` are not
  there.
- **Loopback only.** `next dev` also listens on the machine's network address (observed
  with `pnpm dev --port <port>`, 2026-10-01); add `--hostname 127.0.0.1` to keep a check
  off the network. `pnpm start` listens on `127.0.0.1` only.
- **In the background.** Start it the way your host runs a command that does not end,
  with its output in a log file outside the checkout, and poll `curl` for a status code
  until it answers — the first request compiles the route.
- **Stop it.** `lsof -nP -tiTCP:<port> -sTCP:LISTEN` prints the listening pid; `kill`
  that pid, then run the same `lsof` until it prints nothing. Never stop by name
  (`pkill next`, `killall node`): that reaches the developer's server and every sibling
  worktree's.

## The next-devtools MCP server

- Always pass your port: `nextjs_index` with `port` set, then `nextjs_call` with that
  port and a tool name it listed. Without a port, `nextjs_index` discovers every running
  Next.js dev server on the machine, the developer's among them.
- Read-only tools only, and only against your own server: `get_errors`, `get_routes`,
  `get_compilation_issues`, `get_project_metadata`, `get_logs` (observed through
  `nextjs_index` against Next.js 16.3.4, 2026-10-01). The list varies by Next.js
  version, so read it from `nextjs_index` rather than from here.
- Its `browser_eval` tool drives no browser: it points at installing a separate browser
  CLI. That is a new dependency, not a step of a check — stop and ask.
- Its version pin in both files is `managing-dependencies`' subject.

## Is it the fresh build of this checkout?

A server that answers is not yet evidence: it has to be serving this checkout's code as
it is now.

- **`pnpm start`** serves `apps/web/out/`, which is stale the moment a build input
  changes after `apps/web/out/index.html` was written. The smoke suite's `BUILD_INPUTS`
  is the list; run in `apps/web/`,
  `find <each path in BUILD_INPUTS> -newer out/index.html` printing anything means
  rebuild before you look. Simplest is to run `pnpm build` after your last edit and
  before `pnpm start`.
- **`next dev`** recompiles on edit, so the question is only whose checkout it runs
  from. `lsof -a -p <pid> -d cwd` prints the server's working directory, and the MCP
  server's `get_project_metadata` returns its `projectPath`; either must be this
  checkout, not a sibling worktree or the main one.

## When only eyes can judge it: ask once

Layout, the focus ring, both color schemes, a mobile width — no command here sees them.
**REQUIRED:** `designing-ui` › Reviewing a screen for what a screen review covers.

Ask in one message, not a conversation:

- the command that starts the server (`pnpm dev --port <port>`) and the URL to open —
  asking ends your turn, and AGENTS.md has your own server stopped before it does;
- the exact steps: the locale, what to click or type, in what order;
- what to look at, item by item;
- what to send back: a yes or no per item, and a screenshot of anything that is wrong.

## The evidence a pull request carries

Under the template's 動作確認, for each thing observed rather than asserted:

- the exact command or request, as run (`curl -sS -i http://127.0.0.1:<port>/en/`);
- the tail of the output that shows the behavior — the status line, the header, the few
  lines of body or error that matter — not the whole log;
- which server and build it came from (`pnpm dev`, or `pnpm start` after a fresh build);
- what a human saw, item by item, and "not checked" for anything nobody looked at.

A change that shows on a screen also carries screenshots of that screen from the running
app, in both locales, with the state before the change beside it when that helps to
judge it. Take them with the host's own browser; nothing is added to `package.json` for
it. To show an image in the body without leaving it in `main`:

1. Commit the images under `.github/screenshots/` on the pull request's branch and push.
2. Paste each as
   `![/ja](https://raw.githubusercontent.com/<owner>/<repo>/<full SHA>/.github/screenshots/<file>.png)`,
   with the SHA of that commit. The URL keeps working after the branch is gone.
3. Remove the images in the next commit. The squash merge then adds none of them.

A change with nothing on a screen says so in one line there instead.

Redact before pasting: a home directory path becomes `~/…`, a worktree path the
repository-relative one, and no credential, cookie, or authorization header appears.

## Cleanup

- The `lsof` on every port you used prints nothing; no server of yours outlives the
  turn.
- `git status --porcelain` shows only the change. A build or a dev server writes under
  `apps/web/.next/` and `apps/web/out/`, which Git ignores; a log or a response body you
  saved belongs outside the checkout.

## Checklist

- [ ] The smoke suite ran first, and a server of your own ran only for what it cannot
      show.
- [ ] That server was on a free port, from this checkout, of the current code.
- [ ] Any MCP call named your port.
- [ ] A human was asked once, with a command, steps, items, and what to send back.
- [ ] The pull request carries the commands and output tails, redacted, and screenshots
      when a screen changed.
- [ ] No server of yours is listening, and `git status --porcelain` shows only the
      change.
