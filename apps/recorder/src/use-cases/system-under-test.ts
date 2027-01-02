import { type TestResult } from "../entities/test-result.ts";

/** One pick, with the code that puts it into the system. */
export interface PickedOption {
  readonly decision: string;
  readonly option: string;
  /** Read from the lesson's own file. */
  readonly code: string;
}

/** The running system a challenge is about, before any of its options is applied. */
export interface SystemUnderTest {
  /**
   * Run every test of the challenge with `picks` applied, and take them out again, so
   * that no run sees another's options. No picks at all is the state the reader starts
   * from.
   *
   * Await one run before starting the next: they share the one system. Rejects when the
   * code of an option does not run, because that is no result of any test.
   *
   * @returns The results by test name.
   */
  run(picks: readonly PickedOption[]): Promise<Readonly<Record<string, TestResult>>>;
}
