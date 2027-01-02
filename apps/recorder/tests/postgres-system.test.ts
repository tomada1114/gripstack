import process from "node:process";

import { beforeAll, describe, expect, it } from "vitest";

import { openPostgresSystem } from "../src/gateways/postgres-system.ts";
import { slowDatabase } from "../src/setups/slow-database.ts";
import { type DisposableSystem } from "../src/use-cases/record-lesson.ts";
import { type PickedOption } from "../src/use-cases/system-under-test.ts";

// The recorder itself takes the address on its command line only. Vitest passes no
// argument on to a test, so this one variable names a server for the tests.
const address = process.env["RECORDER_TEST_SERVER"];

const userCreated: PickedOption = {
  decision: "history",
  option: "user-created",
  code: "CREATE INDEX ON orders (user_id, created_at);",
};

function itemSearch(option: string, code: string): PickedOption {
  return { decision: "item-search", option, code };
}

const withoutAnyIndex = { pass: false, measured: { rowsRead: 2_000_000 } };

describe("a system on PostgreSQL", () => {
  let system: DisposableSystem;

  beforeAll(async () => {
    if (address === undefined) {
      throw new Error(
        "RECORDER_TEST_SERVER names no server. Start a disposable PostgreSQL 16.16 and set it to that server's postgres:// URL.",
      );
    }
    system = await openPostgresSystem(address, slowDatabase);
    return () => system.close();
  });

  it("takes the picks of a run out again", async () => {
    expect(await system.run([userCreated])).toMatchObject({
      "few-orders": { pass: true },
    });
    expect(await system.run([])).toMatchObject({ "few-orders": withoutAnyIndex });
  });

  it("stops at an option that does not run, names it, and leaves nothing of the run", async () => {
    const broken = itemSearch("broken", "CREATE INDEX ON missing (item);");

    await expect(system.run([userCreated, broken])).rejects.toMatchObject({
      code: "ERR_RECORDER_OPTION",
      message: "The code of item-search/broken failed to run.",
    });
    expect(await system.run([])).toMatchObject({ "few-orders": withoutAnyIndex });
  });

  it("stops at an option that ends the transaction, which would outlive its run", async () => {
    await expect(
      system.run([itemSearch("committing", "COMMIT;")]),
    ).rejects.toMatchObject({
      code: "ERR_RECORDER_OPTION",
      message: "The code of item-search/committing failed to run.",
    });
  });
});
