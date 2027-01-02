---
name: recording-runs
description: >
  Covers producing a challenge's record.json by running the real thing: apps/recorder,
  running every combination of a challenge's options against its tests on a real
  PostgreSQL, HTTP server or process, enumerating interleavings and stopping points
  inside a test, the shape of a recording, reproducibility, and labelling a
  re-enactment. Use when recording or re-recording a challenge, when a recording differs
  from the committed one, when upgrading PostgreSQL, or when designing the tests of a
  new theme.
---

# Recording Runs

**Owns:** how the evidence behind a challenge is made, its format, and when it may be
trusted. **Does not own:** the rest of the lesson (`authoring-lessons`); how the
recording looks on screen (`designing-ui`).

The promise to the reader is that nothing on screen was made up. Everything here serves
that promise.

## Principles

- **Run the real product**, never a model of it: PostgreSQL, an HTTP server, a process
  that is really killed.
- **The lesson says what to run.** `readChallenge(folder)` of `@gripstack/content` reads
  the tests, the decisions and the code each option runs (`run` in `lesson.yaml`). It
  needs nothing else of the lesson to exist, so a challenge is recorded before its texts
  are written. `createRecording` checks the result by the build's own rules.
- **Run every combination** of the options against every test, the absurd ones too. The
  answer in `lesson.yaml` is checked against the result, not the other way round.
- **Inside a test, enumerate; do not sample.** Two buyers have a finite number of
  possible orders, and a job a finite number of points to stop at. A test passes only
  when every one of them is safe.
- **Judge by what does not vary**: rows read, rows left, requests answered, files
  changed. Never by elapsed time, which differs on every run.
- **When the result disagrees with the draft, the draft is wrong.** Change the option or
  the test; never the recording.
- **The same input gives the same file.** Nothing random, no timestamp per run, a fixed
  order of cases. Running it twice and comparing is the test.
- **Never edit a recording by hand.** A wrong recording means the script or the lesson
  is wrong.
- The recorder runs on a developer's machine or in CI. It is never deployed, and
  production has no PostgreSQL.

## Which evidence a test needs

| Kind                     | Tests such as                                | How it is judged                                                                      |
| ------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------- |
| Work done                | "The history shows at once"                  | Rows read, from `EXPLAIN (ANALYZE, FORMAT JSON)`, against a limit far from both sides |
| What is left             | "The name cannot be found in the database"   | Query or read everything that remains after the operation                             |
| Stopping points          | "Every photo is gone in the end"             | Kill after each step, restart, look at the end state                                  |
| Interleavings            | "One seat is never sold twice"               | Every order in which two actors can take their steps                                  |
| Requests and responses   | "The reader of another company gets nothing" | Real HTTP, every user against every operation                                         |
| Behaviour after a change | "The screen and the invoice still agree"     | Apply the change to one place, run both callers, compare                              |
| Re-enactment             | "A region is gone", "a credential is stolen" | The same steps against local stand-ins. Marked as such, and the screen says it        |

Time-based designs, such as a limit per day, take the clock as an input.

## The format

```json
{
  "source": { "kind": "recorded", "product": "PostgreSQL 16.16" },
  "recordedAt": "2027-01-02",
  "before": { "few-orders": { "pass": false, "measured": { "rowsRead": 2000000 } } },
  "runs": [
    {
      "picks": { "history": "user", "item-search": "btree" },
      "tests": {
        "few-orders": { "pass": true, "measured": { "rowsRead": 52 } },
        "many-orders": { "pass": false, "measured": { "rowsRead": 100000 } },
        "partial-item": { "pass": false, "measured": { "rowsRead": 2000000 } }
      }
    }
  ]
}
```

- One file per challenge. `before` is the state the reader starts from; `runs` holds one
  entry per combination, in the order of `lesson.yaml`.
- `source.kind` is `recorded` or `re-enacted`. The screen shows `product` for the first
  and says so for the second. One re-enacted test makes the whole challenge re-enacted.
- `measured` is for whoever checks the recording. It never reaches the screen, and the
  published JSON leaves it out.
- Test data is generated from a fixed seed, and its size is written in the script.
- A new product version means recording again and changing `product` and `recordedAt`.

## The recorder on PostgreSQL

What a challenge starts from (tables, seeded data, the query and the limit of each test)
is one file under `apps/recorder/src/setups/`, named for its theme in `SETUPS` of
`run-command.ts`. The code of an option is not in it.

Every command needs a disposable server of the pinned version:

```sh
docker run -d --rm --name recorder-postgres -e POSTGRES_HOST_AUTH_METHOD=trust \
  -p 127.0.0.1:54316:5432 postgres:16.16
until docker exec recorder-postgres pg_isready -h 127.0.0.1; do sleep 1; done

server=postgres://postgres@127.0.0.1:54316/postgres
pnpm record --server "$server" slow-database   # writes lessons/slow-database/record.json
pnpm record:check --server "$server"           # records every lesson that has one again, and compares
RECORDER_TEST_SERVER="$server" pnpm test:database   # the recorder's own tests

docker stop recorder-postgres
```

- `pnpm record` writes nothing when the results break a rule of the content build, such
  as an `answer` that fails a test. It prints the results and the rule.
- `pnpm record:check` ignores `recordedAt` alone. It fails on any other difference, and
  CI runs it in the `database` job.
- The server is named on the command line and is read from nowhere else.
  `RECORDER_TEST_SERVER` is for the tests alone.

The same numbers on every machine rest on five things. Keep them when changing
`postgres-system.ts`:

- The recorder makes a database of its own, `gripstack_recorder`, in the `C` locale, and
  drops it afterwards.
- Parallel workers are off. With them, the rows read depend on how far each worker got.
- `ANALYZE` reads every row (`default_statistics_target = 10000`). By default it takes a
  random sample, and another sample can lead to another plan.
- Each combination runs in a transaction that is rolled back, so that no index is left
  for the next one. An option therefore cannot use `CREATE INDEX CONCURRENTLY`, and one
  that ends the transaction itself stops the recording.
- An option whose code fails stops the recording. It is never a failed test.

The pinned version is in three places that move together: `version` in the setup, the
image in the `database` job of `ci.yml`, and `product` in the recording.

## Interleavings on PostgreSQL

**REQUIRED when a test has two actors at once:**
[references/interleaving-scheduler.md](references/interleaving-scheduler.md), the
scheduler that produced the measured results, with the reasons for each part.

In short: one connection per actor and one to watch; start a step without awaiting it;
ask `pg_blocking_pids()` whether it is waiting; if so, let the other actor move; walk
the choices depth-first until none is left.

## Known results to check a new recorder against

`slow-database`, PostgreSQL 16.16: 6 combinations, and only `user-created` with
`trigram` passes all three tests. The rows read are in the requirements.

Interleavings, PostgreSQL 14.24, 2026-12-30. A new scheduler is right when it reproduces
these.

| Case                      | Fix                               | Orders | Go wrong |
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
unique constraint because one side gets 23505. A test about them has to check what the
refused side is told, not only the zero.

## Checks

- Re-recording in CI gives no difference from the committed file, on the pinned version.
- The combinations in the file are exactly those of `lesson.yaml`.
- Options that are code or SQL are executed from the lesson's own files, not copied into
  the script.
- A recorder's database is disposable and local. It never receives a connection string
  from the environment of the site.
