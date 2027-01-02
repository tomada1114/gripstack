/** What a test showed: the verdict, and the evidence for whoever checks the recording. */
export interface TestResult {
  readonly pass: boolean;
  readonly measured: { readonly rowsRead: number };
}

/**
 * Judge a test by the work the system did for it. Elapsed time is no evidence: it
 * differs on every run.
 *
 * @param limit - The most rows a passing test may read.
 */
export function judgeRowsRead(rowsRead: number, limit: number): TestResult {
  return { pass: rowsRead <= limit, measured: { rowsRead } };
}
