---
name: localizing-ui
description: >
  Covers the message catalogs under apps/web/messages/ and the locale plumbing in
  apps/web/src/i18n/: adding or renaming a UI string so the catalogs, MESSAGE_KEYS and
  the typed key union stay in step, ICU arguments and plural categories, and linking
  with Link from apps/web/src/i18n/navigation.ts rather than next/link. Use when adding
  a translated string, editing apps/web/messages/en.json or apps/web/messages/ja.json,
  touching apps/web/src/i18n/locales.ts, messages.ts, routing.ts, request.ts or
  navigation.ts, adding a locale, or when a message renders as its own key name.
---

# Localizing UI

**Owns:** what goes into a message catalog and how a locale reaches the code that
renders it — `apps/web/messages/*.json`, the typed key union in
`apps/web/src/i18n/messages.ts`, and the locale-aware modules under
`apps/web/src/i18n/`. **Does not own:** the shape of a page or layout, or the static
export (`building-app-routes`); how a rendered test is written and which vitest project
it joins (`writing-tests`); TypeScript idiom inside a module (`writing-typescript`); how
a Japanese string is worded (`writing-japanese-copy`).

## A tree full of Japanese is not a violation

AGENTS.md's Conventions makes `apps/web/messages/*.json` the one exception to the
English-only rule, and states the exception's own limit: it covers the catalogs' string
values and nothing else. Keys stay English, and so does every comment, test, and
document about them, bar the narrow case AGENTS.md spells out — a literal whose exact
bytes are what a check or a worked example exercises, which is why the `localeCount`
example below quotes `ja.json` rather than translating it. That rule lives in AGENTS.md;
this skill only points at it.

The place it is easiest to break is a skill's own frontmatter. Enforced by:
`tests/skills-frontmatter.test.ts`, which rejects CJK in a `description`. A Japanese
example belongs in a fenced block in a body, never in a trigger string.

`typos.toml` scans `apps/web/messages/` with no exclusion and needs none — Japanese text
does not look like a misspelled English word. If the spell-checker ever fires on a
catalog, fix the text; adding an exclusion is weakening a gate.

## Adding a string, end to end

Four edits, in this order. Doing three of them and running a check reports the half you
have not made yet, so make all four first.

1. `apps/web/messages/en.json` — add the key under a namespace. English is the source of
   truth for the catalog's _shape_: `Messages = typeof en`.
2. `apps/web/messages/ja.json` — add the same key. Omitting it is a type error rather
   than a blank string in production, because `MESSAGES` is annotated
   `Readonly<Record<Locale, Messages>>`.
3. `apps/web/tests/messages.test.ts` — add the dotted `Namespace.key` to `MESSAGE_KEYS`.
   It lives in the test, not in `apps/web/src/`, because nothing the application ships
   reads it: it exists only to be diffed against the catalog (see the three checks
   below).
4. Render it: `const t = useTranslations("Namespace")`, then `t("key")`.

Then `pnpm exec vitest run apps/web/tests/messages.test.ts && pnpm typecheck`.

Three checks hold the catalog, the hand-written list and the typed union together. The
last two overlap on purpose: both fail when `en.json` gains a key nobody listed, but
only the runtime case names it.

- `MESSAGE_KEYS` is `as const satisfies readonly MessageKey[]`, so an entry the catalog
  does not hold — a typo, a key renamed or deleted in `en.json` — fails
  `pnpm typecheck`.
- `expectTypeOf<(typeof MESSAGE_KEYS)[number]>().toEqualTypeOf<MessageKey>()` fails
  `pnpm typecheck` when `en.json` gained a key nobody listed, but the error names a type
  mismatch, not the key. `as const satisfies` rather than an annotation of
  `readonly MessageKey[]` is what makes this possible: the annotation would discard the
  literal tuple type and let a new key land silently.
- The runtime case fires on that same omission, comparing the list against the keys read
  from `apps/web/messages/en.json` on disk rather than from what the bundler resolved —
  keep it for that: it is the one check that names the offending key, and the only one
  that would notice `DottedKeys` and the test's own `dottedKeys` walk disagreeing, a
  divergence that would make both type checks agree wrongly.

`MESSAGE_KEYS` is the one thing here that is not derived from `en.json`, and that is
deliberate. `MessageKey` agrees with the catalog by construction, so it can never report
a key that was never added; only a list a human maintains as step 3 above can. Deriving
it would collapse all three checks into `flatten(en) === flatten(en)`.

A namespace is a first-level object in the catalog and the argument `useTranslations`
takes. Group by the component that reads it — the template's `LocaleSwitcher` namespace
holds one entry per locale code, which is what lets `switcher(locale)` name a language
without a lookup table of its own.

## ICU arguments and plural categories

- An argument is `{name}`, and every locale's version of a key must ask for the same
  set. Enforced by: `apps/web/tests/messages.test.ts`, which compares argument names per
  key across catalogs — an argument the caller does not pass is a runtime formatting
  error in that one locale, on a page nobody opened in it.
- Plural **categories** deliberately differ between catalogs, and the test does not
  compare them. `HomePage.localeCount` carries `one` and `other` in `en.json` and only
  `other` in `ja.json`, because Japanese has no singular/plural distinction; an unused
  `one` branch there would be a translation of a grammar the language does not have.

  ```json
  "localeCount": "{count, plural, other {このテンプレートには # 言語が含まれています。}}"
  ```

- `#` inside a plural branch is the count. Pass it as an argument —
  `t("localeCount", { count: LOCALES.length })` — and never format a number into the
  string yourself, which would hard-code one locale's digit grouping into all of them.

## The modules, and which one to reach for

Each file under `apps/web/src/i18n/` carries its reasoning in its own TSDoc; read the
file rather than a paraphrase. What is worth knowing before you open one:

- `locales.ts` — `LOCALES`, `Locale`, `DEFAULT_LOCALE`. It imports nothing on purpose,
  so a module that only has to name a locale does not pull `next-intl` in behind it.
  Import the list from here, not from `routing.ts`.
- `messages.ts` — the catalogs, `MessageKey`, and the `declare module "next-intl"` block
  that teaches `AppConfig` this application's `Locale` and `Messages`. That block is why
  a key outside the catalog fails to compile instead of rendering as its own name. The
  hand-written `MESSAGE_KEYS` manifest that `MessageKey` is checked against lives in
  `apps/web/tests/messages.test.ts`.
- `routing.ts` — `defineRouting`. `localePrefix` defaults to `"always"`, which is why
  `/ja/` and `/en/` are the only shapes a page is served under. `localeCookie` is off:
  nothing about the display language is stored on the device.
- `request.ts` — the per-request config, loaded by exact path from `next.config.ts`, so
  it is a default export and `eslint.config.mjs` exempts it by name. It validates the
  requested locale rather than trusting it: the `[locale]` segment is catch-all, so
  under `next dev` `/favicon.ico` arrives here as the locale `favicon.ico`, and falling
  back to `DEFAULT_LOCALE` keeps that a rendered page the layout can 404 instead of a
  lookup into a catalog that does not exist. Its scoped
  `eslint-disable-next-line @typescript-eslint/no-deprecated` for `requestLocale`
  deletes itself: `reportUnusedDisableDirectives` fails the lint the moment the
  deprecation lifts. Do not widen it to the file.
- `navigation.ts` — `Link`, `getPathname`, `redirect`, `usePathname`, `useRouter`.

**A message that renders as its own key name** means the catalogs and `MESSAGE_KEYS` are
out of step, or the string was read under a namespace that does not hold it. Run
`apps/web/tests/messages.test.ts` first; it names the key.

## Never `next/link`

Take `Link`, `redirect`, `usePathname` and `useRouter` from
`apps/web/src/i18n/navigation.ts`, and give them a pathname with no locale in it — `/`,
not `/en/`. Reaching for `next/link` or `next/navigation` directly is the mistake that
module exists to prevent: it emits a URL with no locale, and the exported site answers
it with the 404 page.

The exceptions are the two pages above the `[locale]` segment,
`apps/web/src/app/page.tsx` and `apps/web/src/app/not-found.tsx`. They have no locale to
add, so they read `MESSAGES` directly and link to `/ja/` and `/en/` with a plain `<a>`.

## A page in the wrong language

`useTranslations` and `getTranslations({ namespace })` take the locale the layout set
with `setRequestLocale`. The configuration they resolve is cached for the whole render,
so a component that reads it before the layout has run fixes the default language for
the page below, with the right title and the right `<html lang>` above it. Next.js
renders `apps/web/src/app/not-found.tsx` along with every page, which is why that file
must not call `next-intl`.

Such a read asks for the request headers and fails `pnpm build`, unless a page exports
`dynamic = "force-static"`, which empties the headers and hides it. Do not add that
export. `apps/web/tests/server-smoke.test.ts` reads the visible text of both home pages.

Passing `locale` to `Link` explicitly is how a language switch targets the other
language, as `apps/web/src/app/[locale]/page.tsx` does; leaving it off keeps the active
one. A switcher across a tree of pages reads the current path from `usePathname()` in
the same module rather than hard-coding `/`.

## Adding a locale

The site ships `ja` and `en`. A third is one list read four times: `LOCALES` in
`apps/web/src/i18n/locales.ts`; a new `apps/web/messages/<locale>.json` translating
every key `en.json` holds; a static import and a `MESSAGES` entry in
`apps/web/src/i18n/messages.ts`; and a `LocaleSwitcher.<locale>` entry in **every**
catalog — that one is a new key, so `MESSAGE_KEYS` in `apps/web/tests/messages.test.ts`
gains a line too. Nothing under `apps/web/src/app/` changes; it names no locale. The
order of `LOCALES` is the order a reader sees.

There is no locale negotiation: no `Accept-Language`, no geolocation, no cookie. The
reader picks a language at `/`, and the URL carries it from there.

## What to run

```bash
pnpm exec vitest run apps/web/tests/messages.test.ts  # catalogs against each other and against MESSAGE_KEYS
pnpm typecheck                               # both type directions, and every t() call site
pnpm build && pnpm test:smoke                # only if routing, a page or a layout changed
```

Then open `/ja/` and `/en/` under `pnpm dev`. The smoke suite checks that both answer
200 with the matching `<html lang>`, title and home page text. Nothing checks that a
string reads correctly, and that is what opening the pages is for.
