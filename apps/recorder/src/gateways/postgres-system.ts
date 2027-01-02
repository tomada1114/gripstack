import postgres, { type Sql } from "postgres";

import { type TestResult } from "@gripstack/content";

import { RecorderError } from "../use-cases/recorder-error.ts";
import { judgeRowsRead } from "../entities/rows-read-verdict.ts";
import {
  type PickedOption,
  type SystemUnderTest,
} from "../use-cases/system-under-test.ts";
import { rowsReadIn } from "./rows-read.ts";

/** A test that runs one query and passes when it reads few enough rows. */
export interface RowsReadTest {
  readonly query: string;
  readonly maxRowsRead: number;
}

/** What a challenge on PostgreSQL starts from, and how each of its tests is run. */
export interface PostgresSetup {
  /** The pinned server version, such as `16.16`. */
  readonly version: string;
  /** Creates the tables and fills them, the same on every run. */
  readonly schemaAndData: string;
  readonly tests: Readonly<Record<string, RowsReadTest>>;
}

export interface PostgresSystem extends SystemUnderTest {
  /** Drop the database this system made, and disconnect. */
  close(): Promise<void>;
}

/** Made and dropped here, so that nothing else on the server is ever touched. */
const DATABASE = "gripstack_recorder";

function connect(address: string, database?: string): Sql {
  return postgres(address, {
    // One connection, so that a transaction spans separate calls.
    max: 1,
    onnotice: false,
    ...(database === undefined ? {} : { database }),
    connection: {
      // With workers the rows read depend on how far each one got. Strings, because
      // the client leaves out a number 0 without an error.
      max_parallel_workers_per_gather: "0",
      max_parallel_maintenance_workers: "0",
    },
  });
}

/** @param reported - `server_version`, which a distribution may add its own name to. */
export function requireVersion(reported: string, pinned: string): void {
  if (reported.split(" ", 1)[0] !== pinned) {
    throw new RecorderError(
      "ERR_RECORDER_VERSION",
      `The recording is pinned to PostgreSQL ${pinned}, and the server is ${reported}.`,
    );
  }
}

async function load(sql: Sql, setup: PostgresSetup): Promise<void> {
  await sql.unsafe(setup.schemaAndData);
  // ANALYZE samples at random, and another sample can lead to another plan. At the
  // highest target the sample is every row of a table of up to 3 million.
  await sql.unsafe("SET default_statistics_target = 10000");
  await sql.unsafe("VACUUM ANALYZE");
  await sql.unsafe("RESET default_statistics_target");
}

async function apply(sql: Sql, pick: PickedOption): Promise<void> {
  try {
    await sql.unsafe(pick.code);
    // Fails outside a transaction. An option that ended it would stay for every later
    // run, and their results would be wrong without an error.
    await sql.unsafe("SAVEPOINT applied");
  } catch (error) {
    throw new RecorderError(
      "ERR_RECORDER_OPTION",
      `The code of ${pick.decision}/${pick.option} failed to run.`,
      { cause: error },
    );
  }
}

async function measure(sql: Sql, test: RowsReadTest): Promise<TestResult> {
  const [row] = await sql.unsafe(`EXPLAIN (ANALYZE, FORMAT JSON) ${test.query}`);
  return judgeRowsRead(rowsReadIn(row?.["QUERY PLAN"]), test.maxRowsRead);
}

/**
 * Fill a new database on a disposable server, ready to run the tests of a challenge.
 *
 * @param address - A `postgres://` URL of a role that may create a database.
 */
export async function openPostgresSystem(
  address: string,
  setup: PostgresSetup,
): Promise<PostgresSystem> {
  const server = connect(address);
  const dropDatabase = (): Promise<unknown> =>
    server.unsafe(`DROP DATABASE IF EXISTS ${DATABASE} WITH (FORCE)`);
  let sql: Sql | undefined;
  const close = async (): Promise<void> => {
    try {
      await sql?.end();
      await dropDatabase();
    } finally {
      await server.end();
    }
  };

  try {
    const [row] = await server<{ server_version: string }[]>`SHOW server_version`;
    requireVersion(row?.server_version ?? "unknown", setup.version);
  } catch (error) {
    await server.end();
    throw error;
  }

  try {
    await dropDatabase();
    // The server's own locale would decide the order of text in an index.
    await server.unsafe(
      `CREATE DATABASE ${DATABASE} TEMPLATE template0 ENCODING 'UTF8' LOCALE 'C'`,
    );
    sql = connect(address, DATABASE);
    await load(sql, setup);
  } catch (error) {
    await close();
    throw error;
  }

  const loaded = sql;
  return {
    async run(picks) {
      // An index made in a transaction serves the queries in it, and the rollback
      // takes it out again whether or not the run succeeds.
      await loaded.unsafe("BEGIN");
      try {
        for (const pick of picks) {
          await apply(loaded, pick);
        }
        const results: Record<string, TestResult> = {};
        for (const [name, test] of Object.entries(setup.tests)) {
          results[name] = await measure(loaded, test);
        }
        return results;
      } finally {
        await loaded.unsafe("ROLLBACK");
      }
    },
    close,
  };
}
