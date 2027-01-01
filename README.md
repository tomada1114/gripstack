# Gripstack

[![CI](https://github.com/tomada1114/gripstack/actions/workflows/ci.yml/badge.svg)](https://github.com/tomada1114/gripstack/actions/workflows/ci.yml)

Break it. Fix it. Get a grip. A learning site, in Japanese and English, for engineering
fundamentals: databases, security, APIs, system design and architecture.

## What this is

Every lesson is a small system with one symptom, such as one seat sold to two people.
The reader causes the symptom, finds the line that allows it, picks a fix, and then
learns its name. What the screen shows was recorded from real runs, on a real
PostgreSQL, HTTP server or browser.

The site is not public yet. What it has to do is in
[docs/product/requirements.md](docs/product/requirements.md), and the look in
[docs/design.md](docs/design.md), with a mock that opens in a browser:
[docs/design/mock/final.html](docs/design/mock/final.html).

It is developed with coding agents and by hand under the same rules: `AGENTS.md` holds
what every change is held to, `.agents/skills/` how each kind of change is made and the
design decisions behind it, and [`docs/`](docs/README.md) what the site does.

## State of the tree

The repository was cut from a Next.js template and still contains that template's
scaffold: one demo page, and one language-model endpoint, `POST /api/ask`. Neither is
part of Gripstack. The open issues remove them and rebuild the tree as a monorepo with a
static site, an API and a recorder.

## Quick start

You need pnpm or any recent Node.js; the set-up script gets the pinned versions of both.
No account, key or credential file is needed:

```sh
scripts/setup.sh
LLM_ADAPTER=fake pnpm dev
```

Then open <http://localhost:3000>. `LLM_ADAPTER=fake` makes the leftover endpoint answer
with a fixed sentence, where it would otherwise ask for `OPENROUTER_API_KEY`; the pages
render with or without it.

## Development

```sh
pnpm check:quick
```

`scripts/setup.sh` is also the set-up command for a cloud environment, and it needs no
secret. The install puts the Git hooks in place on its own, and fails if the pre-commit
hook did not land; `pnpm hooks:install` repairs that.

`pnpm run` and `pnpm exec` use the Node.js version `package.json` pins, whatever the
machine has; a script started with plain `node` does not. To move to another version,
change `devEngines.runtime` and `.node-version` together and run `pnpm install`.

See [AGENTS.md](AGENTS.md) for the architecture, the command index and the rules every
change is held to.

## Rights

This repository is public so that it can be read. It carries no licence: copying,
republishing or reusing the teaching material or the code is not permitted.

教材とコードの転載・再利用はできません。
