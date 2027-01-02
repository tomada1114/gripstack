import { describe, expect, it } from "vitest";

import { judgeRowsRead } from "../src/entities/rows-read-verdict.ts";
import { RecorderError } from "../src/use-cases/recorder-error.ts";
import { rowsReadIn } from "../src/gateways/rows-read.ts";

/** A plan as PostgreSQL 16.16 answers it, cut down to the keys that say what ran. */
function explained(plan: object): unknown {
  return [{ Plan: plan, "Planning Time": 0.3, "Execution Time": 0.4 }];
}

describe("rowsReadIn", () => {
  it("counts the rows a scan threw away as read", () => {
    const plan = explained({
      "Node Type": "Limit",
      "Actual Rows": 20,
      "Actual Loops": 1,
      Plans: [
        {
          "Node Type": "Index Scan",
          "Relation Name": "orders",
          "Actual Rows": 20,
          "Actual Loops": 1,
          "Rows Removed by Filter": 361,
        },
      ],
    });

    expect(rowsReadIn(plan)).toBe(381);
  });

  it("counts a bitmap scan once, at the table and not at the index below it", () => {
    const plan = explained({
      "Node Type": "Bitmap Heap Scan",
      "Relation Name": "orders",
      "Actual Rows": 17,
      "Actual Loops": 1,
      "Rows Removed by Index Recheck": 3,
      Plans: [
        {
          "Node Type": "Bitmap Index Scan",
          "Index Name": "orders_item_idx",
          "Actual Rows": 20,
          "Actual Loops": 1,
        },
      ],
    });

    expect(rowsReadIn(plan)).toBe(20);
  });

  it("multiplies the rows of a step by the times it ran, and adds every table", () => {
    const plan = explained({
      "Node Type": "Nested Loop",
      "Actual Rows": 30,
      "Actual Loops": 1,
      Plans: [
        {
          "Node Type": "Seq Scan",
          "Relation Name": "users",
          "Actual Rows": 10,
          "Actual Loops": 1,
        },
        {
          "Node Type": "Index Scan",
          "Relation Name": "orders",
          "Actual Rows": 3,
          "Actual Loops": 10,
        },
      ],
    });

    expect(rowsReadIn(plan)).toBe(40);
  });

  it.each([
    ["nothing", undefined],
    ["an empty answer", []],
    ["a plan as text", ["Seq Scan on orders"]],
    ["a plan that was not executed", explained({ "Node Type": "Seq Scan" })],
    [
      "a step that does not say how often it ran",
      explained({
        "Node Type": "Limit",
        "Actual Rows": 20,
        "Actual Loops": 1,
        Plans: [
          { "Node Type": "Seq Scan", "Relation Name": "orders", "Actual Rows": 20 },
        ],
      }),
    ],
  ])("refuses %s", (_, answer) => {
    expect(() => rowsReadIn(answer)).toThrow(
      expect.objectContaining({ code: "ERR_RECORDER_PLAN" }),
    );
    expect(() => rowsReadIn(answer)).toThrow(RecorderError);
  });
});

describe("judgeRowsRead", () => {
  it.each([
    [0, true],
    [1000, true],
    [1001, false],
  ])("judges %i rows against a limit of 1,000 as pass: %s", (rowsRead, pass) => {
    expect(judgeRowsRead(rowsRead, 1000)).toStrictEqual({
      pass,
      measured: { rowsRead },
    });
  });
});
