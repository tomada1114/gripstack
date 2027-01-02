---
name: building-app-routes
description: >
  Covers working inside the Next.js App Router tree of a site exported as static files:
  adding a page or a layout under apps/web/src/app/, what output "export" allows and
  what it drops without an error, trailing slashes, which file carries a "use client"
  directive, and the pages above the [locale] segment. Use when adding or changing a
  page or layout, editing next.config.ts, when pnpm build refuses a page because it used
  headers() or cookies(), when a proxy, a Route Handler or an environment variable is
  proposed for the site, or when a path 404s while every check stays green.
---

# Building App Routes

**Owns:** the pages and layouts under `apps/web/src/app/`, the Server/Client boundary
inside them, and the static export. **Does not own:** message catalogs and the locale
modules (`localizing-ui`); the states a screen renders (`building-screens`); the API,
which is a program of its own (`designing-the-api`); the host that serves the files
(`deploying-the-site`); how a test is written and which vitest project it joins
(`writing-tests`).

The zones, the direction imports run in, and what each zone publishes are AGENTS.md's
Architecture section; their literal patterns and budgets are `eslint.config.mjs`'s
`boundaries/*`, `public-api/explicit-surface` and `source/size-budget` blocks, asserted
again from the module graph by `tests/boundaries.test.ts`.

## The site is files

`next.config.ts` sets `output: "export"`, so `pnpm build` renders every page once and
writes it to `apps/web/out/`. No server code runs when a reader opens a page: a lesson
opens while the API is down, and no page is rendered per request.

- **A page cannot read the request.** `headers()`, `cookies()` and `searchParams` fail
  the build with the route's name. What depends on the reader is a Client Component that
  asks the API after the page is there.
- **Never export `dynamic = "force-static"`.** It turns that failure into an empty
  request and a green build with the wrong content in the file.
  `apps/web/tests/app-routes.test.ts` holds this for the pages it names.
- **Every dynamic segment lists its values** in `generateStaticParams`. A value that is
  not listed is a 404 on the exported site, whatever `next dev` answers.
- **No proxy and no Route Handler.** Next.js builds a tree with `apps/web/src/proxy.ts`
  in it and only warns, and it drops a `POST` handler without a word (observed with
  Next.js 16.5.3, 2027-01-02). `tests/boundaries.test.ts` refuses the files.
- **No environment variable.** A value read while rendering is frozen into a public
  file, and a `NEXT_PUBLIC_` name is inlined into the bundle: both are publication.
  Something public is a constant in the source, where a reviewer sees it. Secrets belong
  to the API.

## The Server / Client boundary

Every file under `apps/web/src/app/` is a Server Component until one says
`"use client"`. The template's error boundaries are Client Components because recovery
needs an event handler. `apps/web/src/app/[locale]/page.tsx` calls `useLocale` and
`useTranslations` and still runs on the server, because `next-intl` publishes a
`react-server` export condition and those hooks resolve to a server implementation
there. A hook is therefore not evidence that a file is a Client Component — the
directive is, and nothing else is.

- Add `"use client"` to the smallest file that actually needs the client: the one owning
  state, an effect, a browser API, or a DOM event handler. Pass it data as props from
  the server file above it.
- Never put the directive on a layout to make a child work. It marks the whole subtree,
  moves it into the client bundle, and the next reader has no way to see which
  descendant needed it.
- UI a page renders goes under `apps/web/src/components/` rather than beside the page —
  the shadcn/ui copies in `ui/`, the app's own components next to them — and a component
  that needs the client carries the directive in its own file, so the page above it
  stays a Server Component. A component with no state, effect or handler needs no
  directive even when it came from the registry: `apps/web/src/app/[locale]/page.tsx`
  renders `Button` with none anywhere on the path.

An **asynchronous** Server Component is not unit-tested here. `LocaleLayout` in
`apps/web/src/app/[locale]/layout.tsx` awaits its `params`; Testing Library renders on
the client renderer, which has nothing to resolve that promise with, so a test of it
would assert against a render production never performs. `vitest.config.ts`'s
`component` project covers the synchronous case instead —
`apps/web/tests/home-page.test.tsx` renders `HomePage` under jsdom and supplies the
`NextIntlClientProvider` context a real Server Component tree would have provided.
Everything asynchronous is checked by `pnpm build` and by opening the page.

## Adding a page

The segment goes under `apps/web/src/app/[locale]/`, because every page but two has a
language in its URL. Link to it with `Link` from `apps/web/src/i18n/navigation.ts` and
an unprefixed pathname: `next/link` produces a URL with no locale, which is a 404.
**BACKGROUND:** `localizing-ui` for the catalog the page reads its strings from.

- `trailingSlash: true` makes the address `/ja/<page>/` and the file
  `ja/<page>/index.html`. Next.js adds the slash to a link, and not to a canonical or
  `hreflang` URL: write those with it.
- The layout supplies title and description defaults. Canonical and language alternates
  belong with the page they identify, so a child never inherits the home's URL.
- A page that shows a lesson or the themes reads the published JSON at build time
  through `apps/web/src/app/content.ts`, which checks its shape, and hands a component
  the result. A component never reads a file.
- The page calls `setRequestLocale(locale)` before it reads a message, as
  `apps/web/src/app/[locale]/page.tsx` does.

**The two pages above `[locale]`** are `apps/web/src/app/page.tsx`, the language choice
at `/`, and `apps/web/src/app/not-found.tsx`, the one `404.html` for every missing path.
Each brings its own `<html>`, says everything in every language, marks each part with
`lang`, and links with a plain `<a>`. Neither may call `next-intl`. **REQUIRED:**
`localizing-ui` › A page in the wrong language.

## What each check actually covers

AGENTS.md's "Validating a change" table names the narrowest check per file; the part
worth knowing while working here is what those checks cannot see.

- `pnpm test` renders synchronous components under jsdom and never the App Router tree.
- `pnpm typecheck` does not resolve `"use client"` or the export shape a page file must
  have.
- `pnpm build` is the only check that renders the real tree, so run it after touching
  anything under `apps/web/src/app/`.
- `pnpm test:smoke` serves `apps/web/out/` and reads `/`, both home pages, the page of a
  theme and the 404 page. A new page is seen by none of its assertions until you add
  one, or open the page.
