/** What stops a recording. None of these is a test that fails. */
export type RecorderErrorCode =
  /** The server is not the pinned version: start that one. */
  | "ERR_RECORDER_VERSION"
  /** The code of an option did not run: fix the lesson. */
  | "ERR_RECORDER_OPTION"
  /** PostgreSQL answered with a plan this program cannot read: fix the program. */
  | "ERR_RECORDER_PLAN";

export class RecorderError extends Error {
  readonly code: RecorderErrorCode;

  constructor(code: RecorderErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "RecorderError";
    this.code = code;
  }
}
