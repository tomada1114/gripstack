import process from "node:process";

import { beforeAll, describe, expect, it } from "vitest";

import {
  openPostgresSystem,
  type PostgresSystem,
} from "../src/gateways/postgres-system.ts";
import { slowDatabase } from "../src/setups/slow-database.ts";
import { type PickedOption } from "../src/use-cases/system-under-test.ts";

// The recorder itself takes the address on its command line only. Vitest passes no
// argument on to a test, so this one variable names a server for the tests.
const address = process.env["RECORDER_TEST_SERVER"];

const history = (option: string, columns: string): PickedOption => ({
  decision: "history",
  option,
  code: `CREATE INDEX ON orders (${columns});`,
});
const user = history("user", "user_id");
const created = history("created", "created_at");
const userCreated = history("user-created", "user_id, created_at");
const btree: PickedOption = {
  decision: "item-search",
  option: "btree",
  code: "CREATE INDEX ON orders (item);",
};
const trigram: PickedOption = {
  decision: "item-search",
  option: "trigram",
  code: "CREATE INDEX ON orders USING gin (item gin_trgm_ops);",
};

const passes = (rowsRead: number): object => ({ pass: true, measured: { rowsRead } });
const fails = (rowsRead: number): object => ({ pass: false, measured: { rowsRead } });

describe("the slow-database challenge on PostgreSQL", () => {
  let system: PostgresSystem;

  beforeAll(async () => {
    if (address === undefined) {
      throw new Error(
        "RECORDER_TEST_SERVER names no server. Start a disposable PostgreSQL 16.16 and set it to that server's postgres:// URL.",
      );
    }
    system = await openPostgresSystem(address, slowDatabase);
    return () => system.close();
  });

  // The expected rows are the table in the requirements document.
  it("reads every order in every test before an index is picked", async () => {
    expect(await system.run([])).toStrictEqual({
      "few-orders": fails(2_000_000),
      "many-orders": fails(2_000_000),
      "partial-item": fails(2_000_000),
    });
  });

  it.each([
    {
      picks: [user, btree],
      few: passes(52),
      many: fails(100_000),
      partial: fails(2_000_000),
    },
    {
      picks: [user, trigram],
      few: passes(52),
      many: fails(100_000),
      partial: passes(17),
    },
    {
      picks: [created, btree],
      few: fails(934_992),
      many: passes(381),
      partial: fails(2_000_000),
    },
    {
      picks: [created, trigram],
      few: fails(934_992),
      many: passes(381),
      partial: passes(17),
    },
    {
      picks: [userCreated, btree],
      few: passes(20),
      many: passes(20),
      partial: fails(2_000_000),
    },
    {
      picks: [userCreated, trigram],
      few: passes(20),
      many: passes(20),
      partial: passes(17),
    },
  ])(
    "measures $picks.0.option with $picks.1.option",
    async ({ picks, few, many, partial }) => {
      expect(await system.run(picks)).toStrictEqual({
        "few-orders": few,
        "many-orders": many,
        "partial-item": partial,
      });
    },
  );

  it("stops at an option that does not run, names it, and leaves nothing of the run", async () => {
    const broken = {
      ...btree,
      option: "broken",
      code: "CREATE INDEX ON missing (item);",
    };

    await expect(system.run([userCreated, broken])).rejects.toMatchObject({
      code: "ERR_RECORDER_OPTION",
      message: "The code of item-search/broken failed to run.",
    });
    expect(await system.run([])).toMatchObject({ "few-orders": fails(2_000_000) });
  });

  it("stops at an option that ends the transaction, which would outlive its run", async () => {
    const committing = { ...btree, option: "committing", code: "COMMIT;" };

    await expect(system.run([committing])).rejects.toMatchObject({
      code: "ERR_RECORDER_OPTION",
      message: "The code of item-search/committing failed to run.",
    });
  });
});
