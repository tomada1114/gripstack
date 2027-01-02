import path from "node:path";
import process from "node:process";

import { readCommandLine } from "./controllers/command-line.ts";
import { runCommand } from "./run-command.ts";
import { RecorderError } from "./use-cases/recorder-error.ts";

const print = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

try {
  const allWell = await runCommand(readCommandLine(process.argv.slice(2)), {
    lessons: path.join(import.meta.dirname, "../../../lessons"),
    today: new Date().toISOString().slice(0, 10),
    print,
  });
  process.exitCode = allWell ? 0 : 1;
} catch (error) {
  if (!(error instanceof RecorderError)) {
    throw error;
  }
  const cause = error.cause instanceof Error ? `\nCause: ${error.cause.message}` : "";
  process.stderr.write(`${error.code}: ${error.message}${cause}\n`);
  process.exitCode = 1;
}
