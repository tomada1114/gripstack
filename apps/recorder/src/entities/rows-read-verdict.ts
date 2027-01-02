import { type TestResult } from "@gripstack/content";

/**
 * Judge a test by the work the system did for it. Elapsed time is no evidence: it
 * differs on every run.
 *
 * @param limit - The most rows a passing test may read.
 */
export function judgeRowsRead(rowsRead: number, limit: number): TestResult {
  return { pass: rowsRead <= limit, measured: { rowsRead } };
}
