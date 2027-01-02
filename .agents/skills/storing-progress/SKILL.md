---
name: storing-progress
description: >
  Covers what the site stores about a person and how: Cloudflare D1 with Drizzle ORM,
  the users, solved_items and review_items tables, idempotent writes with INSERT ... ON
  CONFLICT and batch(), immediate account deletion, migrations in the order add, move,
  drop, backups with Time Travel and a daily R2 export, and restoring without bringing
  deleted people back. Use when adding or changing a table, a column, an index, a
  migration or a gateway, when a write can arrive twice, when deciding whether to store
  something, or when planning a restore.
---

# Storing Progress

**Owns:** what is stored about a person, the tables, how writes stay correct, how the
schema changes, and how data is restored or destroyed. **Does not own:** the tables the
authentication library creates (`authenticating-users`); the HTTP side
(`designing-the-api`); the environments a migration runs in (`deploying-the-site`);
which layer a gateway is in (`structuring-packages`).

## What is stored, and where

| Data                                     | Home                    | Written when                      |
| ---------------------------------------- | ----------------------- | --------------------------------- |
| Lessons, code, texts, recordings         | Files in the repository | A developer merges                |
| Account, sessions                        | D1                      | Login and logout                  |
| Solved items with time , the review list | D1                      | A logged-in reader solves an item |

- **Only the present state.** At most one row per person and item, never a history of
  answers. Accepted cost: nobody can ask later which option people picked.
- **Nothing on the device.** No `localStorage`, no offline queue, no merging of two
  records. The shape of the data will change often, and a copy on a device would have to
  be migrated.
- **What was solved before logging in is not carried over.**
- **Nothing else about a person.** Not the email address, name, picture, IP address,
  device or provider token. What is not held cannot leak.
- Before adding a field, name the screen that shows it. No screen, no field.

Designed for 10,000 people: about 300,000 rows. For 100,000 only the first limits are
known; see `deploying-the-site`.

## Tables

```text
users ──┬── the library's account and session tables
        ├── solved_items   PRIMARY KEY (user_id, item_id), solved_at
        └── review_items    PRIMARY KEY (user_id, item_id), added_at
```

- **Two tables, not one with a flag.** An item can be in review before it is solved, and
  review may later need its own columns.
- `item_id` is the item's immutable ID, never its URL. There is no items table and no
  foreign key to one. The API refuses an ID that is not published; rows of a retired
  item stay and are not counted. **BACKGROUND:** `authoring-lessons`.
- Both reference `users` with `ON DELETE CASCADE`. D1 always enforces foreign keys
  (<https://developers.cloudflare.com/d1/sql-api/foreign-keys/>, checked 2026-12-31).

## Writes

- **The same request any number of times gives the same result.** Insert or update in
  one statement (`INSERT … ON CONFLICT`). A second arrival is a success, never an error:
  the first answer may have been lost on the way.
- `solved_at` keeps its first value. For review the last operation to arrive wins.
- Time is the server's, in UTC. The device's clock is never used.
- **Enter review** the moment the first pick of a question misses, or the reasons of a
  challenge are shown, not at the end of the lesson, so that someone who leaves half way
  still has it. **Leave** when a later attempt gets there without that.
- Changes that belong together (solved, and out of review) go in one
  [`batch()`](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch), which
  succeeds or fails as a whole (checked 2026-12-31).
- **D1 has no interactive transaction.** Reading, deciding in code and then writing is
  exactly the bug this site teaches. Put the condition in the SQL, or redesign.

## Deleting an account

Deleting the row in `users` removes everything through the foreign keys, at once. There
is no "deleted" flag and no delay.

Two copies outlive it, and the privacy page says so: D1's own restore history and the
daily export, each at most 7 days on the free plan.

**Turn deletion into an event** (an outbox table, a scheduled run, a queue) only when
another service has to hear of it, such as mail or payments.

## Changing the schema

- The schema is written once, in TypeScript, with Drizzle. Drizzle generates the SQL;
  read it before committing it. The same files run locally, then in preview, then in
  production.
- **Add, move, drop**, in separate releases. The program can be rolled back and the
  database cannot, so the previous version of the program has to work with the new
  schema. Drop only when no deployed version reads the column.
- **SQL that drops or rebuilds a table or a column never runs automatically.** A check
  stops the pull request until the owner marks it approved. Rebuilding `users` can
  delete everyone's progress through the cascade even with foreign keys deferred (same
  page as above). Export first, rehearse on a copy, compare row counts.
- Nobody touches the production database by hand.
- Until the site is public, tables may be rebuilt freely.

Drizzle's stable line was 0.45 with 1.0 in beta on 2026-12-31. Check which one is stable
before adding it. **REQUIRED:** `managing-dependencies`.

## Losing and restoring data

Losing up to one day of progress is acceptable.

| What happened                   | Restore from                                                                                                                            | Lost            |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| A wrong statement or migration  | [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), to the minute; 7 days on the free plan (checked 2026-12-31) | After that time |
| The database itself was deleted | The daily export in R2; 7 kept                                                                                                          | Up to one day   |

- **A restore brings back people who deleted their account since.** The IDs and times of
  deletions are kept outside the database, in R2, for 7 days. After any restore, delete
  those accounts again before serving traffic.
- Rehearse once before the public release: build another database from an export and run
  the site on it. A backup that was never restored does not count.

## Why D1, and when to leave

D1 runs where the site is served, needs no connection handling, and uses the same engine
locally. A document store would leave old shapes of JSON behind and move consistency
into code; PostgreSQL would add a second provider. That the site teaches PostgreSQL does
not matter: the recordings use a real one.

Leave when the database approaches 10 GB, when writes queue up, or when data arrives
that needs a transaction with a decision inside it, such as payments.
