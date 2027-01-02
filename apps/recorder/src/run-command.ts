import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import {
  readChallenge,
  type SourceViolation,
  type Violation,
} from "@gripstack/content";

import { type RecorderCommand } from "./controllers/command-line.ts";
import { openPostgresSystem, type PostgresSetup } from "./gateways/postgres-system.ts";
import {
  isSameRecording,
  recordingText,
  resultLines,
} from "./presenters/recording-text.ts";
import { slowDatabase } from "./setups/slow-database.ts";
import {
  recordChallenge,
  type RecordChallengeOutput,
} from "./use-cases/record-challenge.ts";
import { RecorderError } from "./use-cases/recorder-error.ts";

/** What each challenge starts from, by the theme it belongs to. */
const SETUPS: Readonly<Record<string, PostgresSetup>> = {
  "slow-database": slowDatabase,
};

const RECORDING = "record.json";

export interface Surroundings {
  /** The folder that holds one folder per theme. */
  readonly lessons: string;
  /** `YYYY-MM-DD`. */
  readonly today: string;
  readonly print: (line: string) => void;
}

function recordedThemes(lessons: string): readonly string[] {
  return existsSync(lessons)
    ? readdirSync(lessons)
        .filter((theme) => existsSync(path.join(lessons, theme, RECORDING)))
        .sort()
    : [];
}

function printViolations(
  violations: readonly (Violation | SourceViolation)[],
  print: Surroundings["print"],
): void {
  for (const { at, rule, found } of violations) {
    print(`  ${at}: ${found} [${rule}]`);
  }
}

async function measure(
  theme: string,
  server: string,
  { lessons, today, print }: Surroundings,
): Promise<RecordChallengeOutput | undefined> {
  const setup = SETUPS[theme];
  if (setup === undefined) {
    throw new RecorderError(
      "ERR_RECORDER_USAGE",
      `There is no setup for ${theme}. The recorder knows ${Object.keys(SETUPS).join(", ")}.`,
    );
  }
  const challenge = readChallenge(path.join(lessons, theme));
  if (!challenge.ok) {
    print(`${theme}: the challenge breaks the rules of a lesson.`);
    printViolations(challenge.violations, print);
    return undefined;
  }

  const system = await openPostgresSystem(server, setup);
  try {
    const output = await recordChallenge({
      challenge: challenge.value,
      system,
      source: { kind: "recorded", product: `PostgreSQL ${setup.version}` },
      recordedAt: today,
    });
    print(`${theme}:`);
    for (const line of resultLines(output.measured)) {
      print(`  ${line}`);
    }
    return output;
  } finally {
    await system.close();
  }
}

/** @returns Whether the recording was written, or is the one committed. */
async function runTheme(
  theme: string,
  { check, server }: RecorderCommand,
  surroundings: Surroundings,
): Promise<boolean> {
  const { lessons, print } = surroundings;
  const output = await measure(theme, server, surroundings);
  if (output === undefined) {
    return false;
  }
  if (!output.recording.ok) {
    print(`${theme}: the results break the rules of a lesson. Nothing was written.`);
    printViolations(output.recording.violations, print);
    return false;
  }

  const file = path.join(lessons, theme, RECORDING);
  if (!check) {
    writeFileSync(file, recordingText(output.recording.value));
    print(`${theme}: wrote ${RECORDING}.`);
    return true;
  }
  const same =
    existsSync(file) && isSameRecording(readFileSync(file, "utf8"), output.measured);
  print(
    same
      ? `${theme}: ${RECORDING} is what the server measures.`
      : `${theme}: ${RECORDING} is not what the server measures. Record it again, or find what changed.`,
  );
  return same;
}

/** @returns Whether every theme the command names came out well. */
export async function runCommand(
  command: RecorderCommand,
  surroundings: Surroundings,
): Promise<boolean> {
  const themes =
    command.theme === undefined
      ? recordedThemes(surroundings.lessons)
      : [command.theme];
  if (themes.length === 0) {
    surroundings.print("No lesson has a recording to check.");
  }
  let allWell = true;
  // One after another: each one makes its database under the same name.
  for (const theme of themes) {
    allWell = (await runTheme(theme, command, surroundings)) && allWell;
  }
  return allWell;
}
