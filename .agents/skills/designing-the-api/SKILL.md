---
name: designing-the-api
description: >
  Covers the HTTP API under /api/v1 and the published content JSON under /content/v1:
  its routes, idempotent PUT and DELETE, shared request and response types, validation,
  status codes, the Origin check on writes, rate limits and 429, no caching of personal
  data, what the client retries, and versioning so that an old mobile app keeps working.
  Use when adding or changing an endpoint, a response field, a status or an error code
  of the API, the client that calls it, the shape of the content JSON, or when a change
  could break an older client.
---

# Designing the API

**Owns:** the contract between the server and any client, the content JSON included, and
how that contract may change. **Does not own:** tables and SQL (`storing-progress`); who
the user is (`authenticating-users`); the layers behind a route
(`structuring-packages`); the names of error codes (`designing-errors`); what a lesson
says (`authoring-lessons`).

## Routes

| Operation            | Route                                      |
| -------------------- | ------------------------------------------ |
| Read all my progress | `GET /api/v1/progress`                     |
| An item is solved    | `PUT /api/v1/solved-items/{itemId}`        |
| Put into review      | `PUT /api/v1/review-items/{itemId}`        |
| Take out of review   | `DELETE /api/v1/review-items/{itemId}`     |
| Delete my account    | `DELETE /api/v1/account`                   |
| Log in, log out      | `/api/auth/*`, owned by the library        |
| Is it alive          | `GET /api/v1/health`, reaches the database |

- **REST, and every write is idempotent**, so PUT and DELETE say what they mean. This
  API is also an example of what the site teaches; keep methods and statuses exemplary.
- One request reads all progress. Do not add a route per screen.
- GraphQL or a second read model becomes worth it when screens want very different
  fields and one screen has to call several times.

## Every route

- **No route accepts a user ID.** The user is the one in the session. "Change the URL
  and see someone else's data" cannot be written.
- **Shapes are defined once**, in `packages/contract`, and used by the server and every
  client. The server validates everything it receives against them.
- An unknown or unpublished `itemId` is refused.
- **A write checks `Origin`**: the site's own, or the app's own. The authentication
  library protects only its own routes.
- **Personal answers carry `Cache-Control: private, no-store`**, and no layer in front
  caches them. The gain would be small and the mistake would show one person another's
  record.
- **Limits per user and, for login, per IP address.** Over the limit is 429 with a time
  to wait. An IP address is used for counting and is not stored or logged.
- Log the operation, the result, the duration and a request ID. Never the user's ID, a
  cookie, or anything a provider sent.

## What the client does when a save fails

| Answer                   | Client                                                         |
| ------------------------ | -------------------------------------------------------------- |
| No answer, or 5xx        | Up to 3 retries, further apart each time                       |
| 429                      | Wait for the stated time, then retry                           |
| 401, and every other 4xx | No retry: sending it again changes nothing                     |
| Still failing            | One line under the item with a button. The next one stays open |

Nothing is kept on the device, so closing the page then loses that one result. That is
accepted.

## Versions

- `/api/v1` and `/content/v1/{lang}/…`. **Within a version, only add.** Removing,
  renaming or changing the meaning of a field goes into the next version, served beside
  the old one.
- **Until a mobile app is published, v1 may change freely**, because the site and the
  API are released together. Say it in the pull request all the same.
- An installed app cannot be forced to update at the moment the server changes, and app
  review takes an unknown time. That is why two versions run side by side during a move.
- **Ending a version:** once the new app has spread, raise the lowest supported version,
  let older apps show "please update", then remove the old version. The first app has to
  ship with that screen.
- After an app is out, calls in the old shape stay in the test suite until the version
  ends.

## The content JSON

Built from the lesson files into static files. `packages/contract` holds the types, a
parser for each file, and the addresses (`contentPaths`); use those, in the build and in
every client.

| File                                      | Holds                                                                                            |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `/content/v1/{lang}/themes.json`          | Every theme under its change, in order. One without a lesson is `preparing` and has only a title |
| `/content/v1/{lang}/lessons/{theme}.json` | One lesson in one display language, without the results of its challenge                         |
| `/content/v1/recordings/{itemId}.json`    | The results of one challenge. Outside the languages, because they are the same in all            |

- It says what a lesson is, not how it looks: no HTML fragment, no CSS class, no colour.
- **A text is a list of spans**, each prose or code, so that `(user_id)` inside a
  sentence can be set as code without any client parsing a markup.
- **The answer of a question is in the lesson; the answer of a challenge is not.** The
  recording says which combination passes, and a second copy could disagree with what
  was run.
- **A parser drops a field it does not know and does not fail**, or adding a field would
  break an installed app. For the same reason a value that is only a label, such as the
  slug of a change or the language of a code file, is any string, and only what a client
  has to branch on is a closed set.
- The web renders from the same shape, which keeps it honest while no app exists.

## If something should be cached later

| Where            | Fits                                            | Mind                                                         |
| ---------------- | ----------------------------------------------- | ------------------------------------------------------------ |
| Workers Cache    | An answer that is the same for everyone         | Never personal data                                          |
| Workers KV       | Settings read often and changed rarely          | A change can take 60 seconds or more to be seen elsewhere    |
| D1 read replicas | Reading one's own progress faster from far away | Replicas lag; every query has to go through the Sessions API |

(<https://developers.cloudflare.com/workers/cache/>,
<https://developers.cloudflare.com/kv/concepts/how-kv-works/>,
<https://developers.cloudflare.com/d1/best-practices/read-replication/>, checked
2026-12-31.) It goes in a gateway implementation or outside the controller. Use cases
and entities do not learn that a cache exists.
