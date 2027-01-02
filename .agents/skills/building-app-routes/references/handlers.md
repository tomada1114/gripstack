# Route handlers

## A Route Handler is one re-export line

Give every endpoint this shape rather than inventing another:

1. Write the logic in `src/server/handlers/<name>.ts` as a
   `create<Name>Handler(dependencies)` factory returning
   `(request: Request) => Promise<Response>`, importing nothing from `next`.
2. Wire it once in the composition root, one module under `src/server/` and the only one
   that chooses concrete dependencies, and export the built handler from there.
3. Re-export it from `src/app/api/<name>/route.ts` under the HTTP verb's name.

Two things make this worth the extra file. The handler is Web-standard, so a test drives
it with a plain `new Request(...)` and no framework. And `src/app/**` carries no
coverage floor at all — `vitest.config.ts` thresholds `src/{core,server}/**` and
deliberately leaves the App Router tree out — so logic parked in a route file is logic
no floor measures.

Keep the handler's signature `Request`-only. Next.js passes a dynamic segment's params
as a second argument to the route export, and taking it there is what turns the route
file back into code with untested branches; prefer the request body or the query string,
read from `new URL(request.url)`. If a segment param is genuinely the right shape, the
adaptation line in `route.ts` is the only logic that file may hold, and the parameter
still arrives at the handler as a plain argument.

The response contract is the status, the `error.code` vocabulary, and nothing from a
provider's own error text — a provider message can carry request content back to the
caller. Map codes to statuses through a `satisfies` table so an added code fails to
compile rather than falling through to a default. **BACKGROUND:** `designing-errors` for
the code vocabulary itself.

### Who may call it, and how often

An endpoint under `src/app/api/` has nothing in front of it. `src/proxy.ts`'s matcher
excludes `api` outright, so no middleware runs; whatever the handler does not check, is
not checked. Two consequences, and they are answered differently.

**Authentication is a startup rule, not a per-request decision, and what the composition
root wires is what triggers it.** When an endpoint bills a provider, the composition
root says so by passing `billsAProvider` to `readServerEnv`; `src/server/env.ts` then
refuses an environment with no `API_ACCESS_KEY`, so a deployment that pays for its
answers cannot serve the endpoint open. Next.js can retain its listener after
preparation failures, so throwing alone cannot enforce startup health: a startup hook
has to log the failure, naming the missing variables, and exit non-zero. `next build`
evaluates the composition root while collecting page data, so `readServerEnv` defers the
rule while `NEXT_PHASE` is the production-build phase — a build, and CI, need no
credential. Because a runtime image can inherit that variable too, the rule is not the
only guard: with a billed endpoint and no `API_ACCESS_KEY`, the composition root wires a
handler that answers every request with a 500 and never reaches the provider. A billed
endpoint is never served open, whatever the environment says.

The composition root passes the value down and the handler compares it, in constant time
and with the scheme matched case-insensitively (RFC 9110 §11.1), against the caller's
`Authorization: Bearer` credential **before** the body is read and before the provider
is reached; a mismatch is `401 ERR_UNAUTHORIZED` with a `WWW-Authenticate: Bearer`
challenge and a fixed sentence.

Key any gate of this kind off what the composition root wires, never off whether a
credential is present in `process.env`. The two are not the same question: a missing key
says nothing about what answers, and a gate that read it that way would turn a
deployment that lost its secret into one answering from somewhere else. For the same
reason a stand-in that needs no credential is asked for by an explicit setting, never
inferred from a missing key.

**This template ships no rate limit and no concurrency limit, and that is deliberate.**
A deployment with a billed endpoint must enforce its caller-throughput policy in an edge
or gateway layer before a request reaches the app. That enforcement point must be shared
across instances; its exact store, algorithm, caller key, quota, window, and concurrency
policy belong to the deployment rather than this template. `src/proxy.ts` is not the
limiter because its matcher excludes `api` paths, so it does not run there. A consuming
application may add a handler-local limiter for defense in depth, but that is not the
deployment-wide safeguard.

**What an endpoint does bound is the size of one request.** `src/server/http.ts` reads a
JSON body through a wrapper that abandons it once it crosses `MAX_REQUEST_BODY_BYTES`,
rather than trusting `Content-Length` — a header that is absent under chunked transfer
encoding and is otherwise whatever the client says it is, so only what is actually read
bounds anything. Read an endpoint's body through that helper instead of calling
`request.json()`, bound each field in the request schema as well, and keep both refusals
ahead of any billed call: a request rejected after the provider has answered has already
been paid for.
