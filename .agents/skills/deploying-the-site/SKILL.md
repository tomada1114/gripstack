---
name: deploying-the-site
description: >
  Covers running the site on Cloudflare: one Worker that serves the exported Next.js
  files and the API, wrangler configuration, D1 bindings per environment, a preview per
  pull request, merging as the release, applying migrations before the program, secrets
  in a public repository, the free plan's limits and when to pay, logs, alerts and
  health checks. Use when touching a wrangler config, a deployment or preview workflow,
  an environment, a binding or a secret, when a limit or an outage is in question, or
  when preparing the first public release.
---

# Deploying the Site

**Owns:** where the site runs, how a change gets there, what it costs, and how trouble
is noticed. **Does not own:** what a migration may do and how data is restored
(`storing-progress`); the workflow files' own rules (`changing-gates`); login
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
- **Not proven yet:** an exported Next.js site and the API in one Worker, with the
  language prefixes, trailing slashes and the 404 page behaving. Try it before building
  on it, and record the result here.
- Split it when separate teams own the halves, when the API has to be released at its
  own pace, or when heavy work drags the API down.

No load balancer: Workers do that job. No read replica: one database in Asia-Pacific, so
a read after a write is always current. Add a replica when readers far away are measured
to wait too long for their progress.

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
  ├─ checks: types, import direction, scene rules, tests, main paths
  └─ a preview URL, which the owner opens
merge
  └─ the checks again → migrations → the new program; if it goes wrong, the previous version
```

- **The merge is the release.** There is no further approval. The agent that ships an
  issue merges it once the checks are green; what has to wait for the owner, such as a
  change that drops or rebuilds stored data, is in `shipping-issues`.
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

## Cost and limits

Start on the free plan. Move to the paid plan ($5 a month) when a day passes half of the
free limit for API requests or database writes, or when a login measured before the
release needs more than the 10 ms of CPU time per request
(<https://developers.cloudflare.com/workers/platform/limits/>, checked 2026-12-31).

- At a free limit, login and saving stop until 00:00 UTC. The lessons keep working.
- With 100,000 people, assuming one in ten comes daily, API requests (100,000 a day)
  reach the free limit first and database writes at about the same time. The paid plan
  covers both with no change to the code. After that, the first thing to do is to call
  `GET /api/v1/progress` less often.
- One version may hold 20,000 files of at most 25 MiB on the free plan (same page).
  Recordings, pages and JSON in two languages count towards it; the build reports how
  many files it made.

## Noticing trouble

- Workers Logs hold the operation, the result, the duration and a request ID. Never a
  user's ID, a cookie, or anything a provider sent.
- Cloudflare notifies about a new kind of error. From outside, one lesson page and
  `/api/v1/health` are checked regularly.
- Nobody is on call: when the API stops, the lessons remain. Add an error-tracking
  service only when faults in the browser can no longer be followed without one.

## Before the first public release

- All themes are ready, and the restore was rehearsed (`storing-progress`).
- A real login was measured for CPU time on a preview.
- The privacy page states what is stored and how long copies remain.
- The dependency cooldown is back on. **REQUIRED:** `starting-an-app`.
