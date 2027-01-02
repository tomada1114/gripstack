# The interleaving scheduler

The proof of concept that recorded "one seat, two buyers" on PostgreSQL 14.24 on
2026-12-30. It is the starting point for `apps/recorder`, to be rewritten in TypeScript
with tests; it is kept here because its logic is easy to get subtly wrong.

## Why it is built this way

- **A step is started, not awaited.** A `SELECT … FOR UPDATE` that has to wait never
  returns until the other side commits. Awaiting it would deadlock the recorder.
- **Waiting is observed, not guessed.** `pg_blocking_pids(pid)` says whether a backend
  is blocked. A timeout alone cannot tell "blocked" from "slow".
- **A choice is only a choice when both can move.** An actor that is waiting, finished
  or dead is not offered. That is why `for_update` has 36 orders and not 182.
- **Depth-first with a replayed prefix.** Each run starts from empty tables and replays
  the choices made so far, then takes the first actor. The next prefix flips the last
  place where A was picked and B was possible. Every order is visited exactly once, in a
  fixed sequence.
- **The branch of the program is part of the run.** After reading "sold", an actor skips
  its writes (`ifFree`), as the recorded code does.
- **An error ends that actor**, is logged with its SQLSTATE, and rolls back.

## The script

It needs a local PostgreSQL that accepts the user `lab`, and the `pg` package.

```js
const { Client } = require("pg");
const conn = () =>
  new Client({
    host: "127.0.0.1",
    port: Number(process.env.PGPORT || 54329),
    user: "lab",
    database: "postgres",
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let mon; // the connection that watches

const READ = "SELECT owner FROM seats WHERE id = 12";
const BOOK = "INSERT INTO bookings VALUES (12, '$1')";
const WRITE = "UPDATE seats SET owner = '$1' WHERE id = 12";
const FIXES = {
  before: [
    [READ, "read"],
    [BOOK, "ifFree"],
    [WRITE, "ifFree"],
  ],
  transaction: [
    ["BEGIN"],
    [READ, "read"],
    [BOOK, "ifFree"],
    [WRITE, "ifFree"],
    ["COMMIT"],
  ],
  for_update: [
    ["BEGIN"],
    [READ + " FOR UPDATE", "read"],
    [BOOK, "ifFree"],
    [WRITE, "ifFree"],
    ["COMMIT"],
  ],
  conditional_update: [
    ["BEGIN"],
    [WRITE + " AND owner IS NULL", "claim"],
    [BOOK, "ifFree"],
    ["COMMIT"],
  ],
};

async function runSchedule(steps, choices) {
  await mon.query("TRUNCATE bookings, seats");
  await mon.query("INSERT INTO seats VALUES (12, NULL)");
  const S = {};
  for (const n of ["A", "B"]) {
    const c = conn();
    await c.connect();
    c.on("error", () => {});
    const pid = (await c.query("SELECT pg_backend_pid() p")).rows[0].p;
    S[n] = { c, pid, i: 0, free: false, pending: null, dead: false };
  }
  const log = [];
  const branch = [];

  // Resolves when the actor's step is done, or when the database says it is blocked.
  const settle = async (n) => {
    const s = S[n];
    for (;;) {
      const done = await Promise.race([
        s.pending.then(() => true),
        sleep(2).then(() => false),
      ]);
      if (done) {
        s.pending = null;
        return "done";
      }
      const blockers = await mon.query("SELECT cardinality(pg_blocking_pids($1)) n", [
        s.pid,
      ]);
      if (blockers.rows[0].n > 0) return "blocked";
    }
  };

  const start = (n) => {
    const s = S[n];
    const step = s.i++;
    const [sql, kind] = steps[step];
    const entry = { who: n, step };
    log.push(entry);
    if (kind === "ifFree" && !s.free) {
      entry.r = "skip";
      s.pending = Promise.resolve();
      return;
    }
    s.pending = s.c.query(sql.replace("$1", n)).then(
      (r) => {
        if (kind === "read") {
          s.free = r.rows[0].owner === null;
          entry.r = r.rows[0].owner ?? "null";
        } else if (kind === "claim") {
          s.free = r.rowCount === 1;
          entry.r = String(r.rowCount);
        } else entry.r = "ok";
        if (entry.waited) log.push({ who: n, step, r: entry.r, resumed: true });
      },
      async (e) => {
        entry.r = `ERROR ${e.code}`;
        s.dead = true;
        await s.c.query("ROLLBACK");
      },
    );
  };

  let depth = 0;
  for (;;) {
    for (const n of ["A", "B"]) if (S[n].pending) await settle(n);
    const ok = ["A", "B"].filter(
      (n) => !S[n].pending && !S[n].dead && S[n].i < steps.length,
    );
    if (!ok.length) {
      if (S.A.pending || S.B.pending) {
        await sleep(2);
        continue;
      }
      break;
    }
    const pick = depth < choices.length ? choices[depth] : ok[0];
    branch.push({ pick, ok });
    depth++;
    start(pick);
    const mine = log[log.length - 1];
    if ((await settle(pick)) === "blocked") mine.waited = true;
  }

  const sold = (await mon.query("SELECT count(*)::int n FROM bookings")).rows[0].n;
  const owner = (await mon.query("SELECT owner FROM seats")).rows[0].owner;
  await S.A.c.end();
  await S.B.c.end();
  return { log, branch, sold, owner };
}

async function recordAll(steps) {
  let choices = [];
  const runs = [];
  for (;;) {
    const r = await runSchedule(steps, choices);
    const order = r.branch.map((b) => b.pick).join("");
    runs.push({ order, sold: r.sold, owner: r.owner, log: r.log });
    let i = r.branch.length - 1;
    while (i >= 0 && !(r.branch[i].pick === "A" && r.branch[i].ok.includes("B"))) i--;
    if (i < 0) return runs;
    choices = [...r.branch.slice(0, i).map((b) => b.pick), "B"];
  }
}

async function main() {
  mon = conn();
  await mon.connect();
  await mon.query("DROP TABLE IF EXISTS bookings, seats");
  await mon.query("CREATE TABLE seats(id int primary key, owner text)");
  await mon.query("CREATE TABLE bookings(seat_id int, who text)");
  for (const [name, steps] of Object.entries(FIXES)) {
    const runs = await recordAll(steps);
    console.log(name, runs.length, runs.filter((r) => r.sold > 1).length);
  }
  await mon.end();
}

main();
```

Expected output: `before 20 18`, `transaction 182 170`, `for_update 36 0`,
`conditional_update 24 0`.

## When rewriting it

- Substituting `$1` into the SQL text is acceptable only because the values are the
  fixed names `A` and `B`. The code shown to a reader uses bound parameters.
- Put a limit on the number of orders. Three actors or one more step each multiplies
  them quickly.
- The poll every 2 ms is what makes the run slow, not the database. Run the fixes in
  parallel on separate databases before tuning it.
- `REPEATABLE READ` and `SERIALIZABLE` need the error branch: one side is refused with
  40001 and must be logged, not retried.
