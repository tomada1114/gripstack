import { RecorderError } from "../use-cases/recorder-error.ts";

/** One step of a plan, as `EXPLAIN (ANALYZE, FORMAT JSON)` writes it. */
type PlanNode = Readonly<Record<string, unknown>>;

function isPlanNode(value: unknown): value is PlanNode {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A count that a step leaves out when there is nothing to count, such as a filter. */
function countIfAny(node: PlanNode, key: string): number {
  const value = node[key];
  return typeof value === "number" ? value : 0;
}

/** A count every executed step has. Read as 0, a missing one would pass the test. */
function countOf(node: PlanNode, key: string): number {
  const value = node[key];
  if (typeof value !== "number") {
    throw new RecorderError("ERR_RECORDER_PLAN", `A step of the plan has no "${key}".`);
  }
  return value;
}

/**
 * The rows one step took out of a table, used or thrown away.
 *
 * Only a step that reads a table names a relation. The index scan below a bitmap heap
 * scan does not, so its rows are not counted twice.
 */
function rowsOfStep(node: PlanNode): number {
  if (!("Relation Name" in node)) {
    return 0;
  }
  const perLoop =
    countOf(node, "Actual Rows") +
    countIfAny(node, "Rows Removed by Filter") +
    countIfAny(node, "Rows Removed by Index Recheck");
  return perLoop * countOf(node, "Actual Loops");
}

function rowsOfTree(node: PlanNode): number {
  const children = node["Plans"];
  return (Array.isArray(children) ? children : [])
    .filter(isPlanNode)
    .reduce((rows, child) => rows + rowsOfTree(child), rowsOfStep(node));
}

/**
 * How many rows a query read from its tables.
 *
 * @param explained - The parsed answer of `EXPLAIN (ANALYZE, FORMAT JSON)`.
 */
export function rowsReadIn(explained: unknown): number {
  const statement: unknown = Array.isArray(explained) ? explained[0] : undefined;
  const plan = isPlanNode(statement) ? statement["Plan"] : undefined;
  if (!isPlanNode(plan) || !("Actual Rows" in plan)) {
    throw new RecorderError(
      "ERR_RECORDER_PLAN",
      "EXPLAIN did not answer with an executed plan in JSON.",
    );
  }
  return rowsOfTree(plan);
}
