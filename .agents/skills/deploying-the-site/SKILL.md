---
name: deploying-the-site
description: >
  Covers running the site on Cloudflare: one Worker that serves the exported Next.js
  files and the API, wrangler configuration, D1 bindings per environment, a preview per
  pull request, merging as the release, applying migrations before the program, and
  secrets in a public repository. Use when touching a wrangler config, a deployment or
  preview workflow, an environment, a binding or a secret, or when preparing the first
  public release.
---

# Deploying the Site

**Owns:** where the site runs and how a change gets there. **Does not own:** what a
migration may do and how data is restored (`storing-progress`); what the API logs
(`designing-the-api`); the workflow files' own rules (`changing-gates`); login
(`authenticating-users`).

## One Worker

```text
browser ── one domain ── Worker
                          ├── /ja/*, /en/*, /content/v1/*   static files
                          └── /api/*                        API ── D1
```

- `apps/web` is exported (`output: "export"`), and the Worker in `apps/api` serves those
  files beside the API.
- One origin means simple cookies and no CORS. The site and the API are always the same
  version. When the API is down, every lesson can still be read.
- Requests for static files are free and unlimited; a page rendered per request would
  share the API's bill and its outages.
- Accepted: personal bits such as `3/6` arrive after the page, from the API.
- One version may hold 20,000 files of at most 25 MiB, and a request to the API may use
  10 ms of CPU time, both on the free plan
  (<https://developers.cloudflare.com/workers/platform/limits/>, checked 2026-12-31).
  Recordings, pages and JSON in two languages count towards the files; the build reports
  how many it made.
- Split it when separate teams own the halves, when the API has to be released at its
  own pace, or when heavy work drags the API down.

No load balancer: Workers do that job. No read replica: one database in Asia-Pacific, so
a read after a write is always current. Add a replica when readers far away are measured
to wait too long for their progress.

### The configuration that works

Observed with `wrangler dev` 4.177.0 and an export of Next.js 16.5.3 with next-intl
4.17.5, 2027-01-02. Nothing was deployed, so check the same requests on the first
preview.

```jsonc
"compatibility_date": "2026-12-31",
"assets": {
  "directory": "<the export's out/>",
  "html_handling": "auto-trailing-slash", // the default
  "not_found_handling": "404-page",
  "run_worker_first": ["/api/*"]
}
```

- **Set `trailingSlash: true` in `next.config.ts`.** The export is then `ja/index.html`,
  and `/ja/` answers 200, as the navigation rule for language URLs requires. With
  `false` it is `ja.html`, and `/ja/` answers 307 to `/ja`.
- **Keep `run_worker_first`.** Without it, a browser that navigates to `/api/…`
  (`Sec-Fetch-Mode: navigate`), as a login callback does, gets the HTML 404 page and the
  API never runs. With it, the API code runs for `/api/*` only: a page, a file and a
  missing path never reach it, and a missing path under `/api/` is the API's own
  JSON 404. `/api` itself does not match the pattern.
- A missing path answers the exported `404.html` with status 404, in every language.
  That page cannot read the locale: `getLocale()` in `src/app/not-found.tsx` calls
  `headers()` and fails the export.
- Next.js adds the slash to a `<Link>`, but not to a canonical or `hreflang` URL. Write
  those with it.
- Each page is four files (`index.html` and three `.txt` payloads) in the file count.

## Environments

| Environment | When it is made           | Database                                | Login                                              |
| ----------- | ------------------------- | --------------------------------------- | -------------------------------------------------- |
| Local       | Now                       | A local file, the same engine as D1     | The development login                              |
| Preview     | Before the public release | One preview database, made-up data only | The development login; one fixed URL for real ones |
| Production  | Before the public release | Its own                                 | GitHub and Google                                  |

- **Development needs no Cloudflare account.** Nothing in the everyday checks may ask
  for one.
- Databases and keys are separate per environment. Production data is never copied out.
- Creating an account, buying the domain and entering a key are the owner's steps.

## From a pull request to production

```text
pull request
  ├─ checks: types, import direction, lesson rules, tests, main paths
  └─ a preview URL, which the owner opens
merge
  └─ the checks again → migrations → the new program; if it goes wrong, the previous version
```

- **The merge is the release.** Nothing stands between it and production but the checks.
- The program is deployed only after the migrations succeeded. A failed migration is
  rolled back and nothing is deployed
  (<https://developers.cloudflare.com/workers/wrangler/commands/d1/>, checked
  2026-12-31).
- Previews and builds use Cloudflare's own Previews and Workers Builds
  (<https://developers.cloudflare.com/workers/previews/>,
  <https://developers.cloudflare.com/workers/ci-cd/builds/>, checked 2026-12-31).
- Preview URLs are public by default. Cloudflare Access closes them to everyone but the
  owner. All previews share one database, except a pull request that changes the schema.
- Before a deployment, a check confirms that the development login is not in the bundle.
- Add a stage after the merge when several pull requests at once start breaking only in
  combination.

## A public repository

- No key in code, in a workflow file, in a log or in a preview's output. Logs of a
  public repository are public.
- **A pull request from outside gets no preview and no secret.** No workflow runs its
  code with access to one.
- Secrets live in Cloudflare and in GitHub's encrypted secrets, entered by the owner.

## Before the first public release

- The first six themes are ready, and the restore was rehearsed (`storing-progress`).
- A real login was measured on a preview against the CPU time limit.
- The privacy page states what is stored and how long copies remain.
- The dependency cooldown is back on. **REQUIRED:** `managing-dependencies`.
