# Patterns this template does not adopt

Each row is a pattern an implementer tends to reach for out of habit, and the reason
this template does without it. Adopting one is a change of stance: propose it in a pull
request the owner signs off, rather than introducing it inside an unrelated change.

| Pattern                           | Why not                                                                                                                    | Instead                                                                            |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| A dependency-injection container  | Plain code that builds each dependency once is something a reader can follow.                                              | Hand a dependency to the function or component that needs it, as an argument.      |
| A client state-management library | Server Components render at build time and props carry it down; a store adds a client bundle and a second source of truth. | Server Components and props first; `useState` in the smallest `"use client"` file. |
| An in-process event bus           | Who calls whom stops being visible in the import graph that `eslint.config.mjs` and `tests/boundaries.test.ts` check.      | A direct function call, sequenced by the caller.                                   |
| A repository per entity           | An interface per table is speculative; a seam is earned by a real external system.                                         | One port interface shaped by what core needs, once that system exists.             |
| Use-case or interactor classes    | A class with one `execute` method is a function with ceremony.                                                             | A plain exported function in `apps/web/src/core/`, called from where it is needed. |
| A global mutable singleton        | Module state is shared by every concurrent request in a server process and leaks between tests.                            | Immutable module constants; per-request state passed as arguments.                 |

**BACKGROUND:** `building-app-routes`, for where a Server Component ends and a
`"use client"` file begins.
