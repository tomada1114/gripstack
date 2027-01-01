---
name: recording-runs
description: >
  Covers producing a scene's record.json by running the real thing: apps/recorder,
  enumerating every interleaving of two transactions or every stopping point of an
  operation on a real PostgreSQL, HTTP server or browser, detecting a lock wait with
  pg_blocking_pids, the shape of a recording, reproducibility, and labelling a
  simulation. Use when recording or re-recording a scene, when a recording differs from
  the committed one, when upgrading PostgreSQL or a browser used for recordings, or when
  designing evidence for a new theme.
---

# Recording Runs

**Owns:** how the evidence behind a scene is made, its format, and when it may be
trusted. **Does not own:** the rest of the scene (`authoring-scenes`); how the recording
looks on screen (`designing-ui`).

The promise to the reader is that nothing on screen was made up. Everything here serves
that promise.

## Principles

- **Run the real product**, never a model of it: PostgreSQL, an HTTP server, a browser.
- **Enumerate; do not sample.** Two buyers have a finite number of possible orders, so
  run all of them. "170 of 182" is a fact; "it often fails" is not.
- **Run the SQL that the scene shows.** The code on screen and the code recorded are the
  same steps.
- **The same input gives the same file.** Nothing random, no timestamp per run, a fixed
  order of cases. Running it twice and comparing is the test.
- **Never edit a recording by hand.** A wrong recording means the script or the scene is
  wrong.
- The recorder runs on a developer's machine or in CI. It is never deployed, and
  production has no PostgreSQL.

## Which evidence a theme needs

| Kind                         | Themes such as                   | What to enumerate                                                        | Trust                                            |
| ---------------------------- | -------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------ |
| Interleavings                | Locking, caching, idempotency    | Every order in which two actors can take their steps                     | Strong                                           |
| Stopping points              | Transactions, queues             | A crash after each step                                                  | Strong                                           |
| Person × operation           | Authorization                    | Every user against every operation, over real HTTP                       | Strong                                           |
| Requests and responses       | Status codes, sessions, webhooks | The exchange before and after each fix                                   | Strong                                           |
| A real browser               | CORS, XSS, CSRF                  | Each configuration in a real browser; record its version                 | Medium. Not tried yet                            |
| Counts                       | N+1, indexes                     | Statements issued, pages read. Not elapsed time                          | Medium. Not tried through an ORM                 |
| Simulation                   | Timeouts and retries             | A model with fixed conditions, because time and load differ on every run | Weak. The screen says it is a simulation         |
| Behaviour and places changed | Architecture                     | What breaks and how many places change for one request                   | Weakest. Never turn it into a judgement of taste |

## The format

```json
{
  "runtime": "14.24",
  "recordedAt": "2026-12-30",
  "fixes": {
    "for_update": {
      "steps": ["BEGIN", "SELECT …", "INSERT …", "UPDATE …", "COMMIT"],
      "orders": 36,
      "soldTwice": 0,
      "runs": [
        {
          "order": "AAAAABBBBB",
          "sold": 1,
          "owner": "A",
          "log": [{ "who": "B", "step": 1, "r": "A", "waited": true }]
        }
      ]
    }
  }
}
```

- One file per scene, holding every case. `before` is a key of `fixes` beside the fixes.
- `log` lists what really happened, step by step: who, which step, its result, `waited`
  when it was blocked, a second entry with `resumed` when the wait ended, `skip` when
  the code did not run the step, `ERROR <SQLSTATE>` when the database refused.
- `runtime` and `recordedAt` are shown to the reader. A new product version means
  recording again and changing both.
- `soldTwice` is this scene's word for "went wrong". Give the shared format one neutral
  name when the second theme is recorded, and change this example with it.
- The seat scene is about 3.3 KB gzipped. If a recording grows past tens of kilobytes,
  look for steps that add orders without adding meaning.

## Interleavings on PostgreSQL

**REQUIRED for the locking theme:**
[references/interleaving-scheduler.md](references/interleaving-scheduler.md), the
scheduler that produced the measured results, with the reasons for each part.

In short: one connection per actor and one to watch; start a step without awaiting it;
ask `pg_blocking_pids()` whether it is waiting; if so, let the other actor move; walk
the choices depth-first until none is left.

## Known results to check a new recorder against

PostgreSQL 14.24, 2026-12-30. A new implementation is right when it reproduces these.

| Scene                     | Fix                               | Orders | Go wrong |
| ------------------------- | --------------------------------- | ------ | -------- |
| One seat, two buyers      | before                            | 20     | 18       |
|                           | `transaction`                     | 182    | 170      |
|                           | `for_update`                      | 36     | 0        |
|                           | `conditional_update`              | 24     | 0        |
| One payment, two requests | `transaction`                     | 182    | 170      |
|                           | `REPEATABLE READ`, `SERIALIZABLE` | 182    | 0        |
|                           | `for_update`                      | 36     | 0        |
|                           | `conditional_update`              | 24     | 0        |
|                           | unique constraint                 | 92     | 0        |

The two isolation levels stay safe because one side is refused with SQLSTATE 40001, the
unique constraint because one side gets 23505. A scene that teaches them has to show
that refusal, not only the zero.

## Checks

- Re-recording in CI gives no difference from the committed file, on the pinned version.
- Totals in the file equal the counts of its own runs.
- The code of every programming language sends the recorded SQL in the recorded order.
  **BACKGROUND:** `authoring-scenes`.
- A recorder's database is disposable and local. It never receives a connection string
  from the environment of the site.
