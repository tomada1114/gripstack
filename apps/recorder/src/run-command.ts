import { type RecorderCommand } from "./controllers/command-line.ts";
import { createLessonRecordings } from "./gateways/lesson-recordings.ts";
import { openPostgresSystem, type PostgresSetup } from "./gateways/postgres-system.ts";
import { outcomeLines } from "./presenters/outcome-lines.ts";
import { slowDatabase } from "./setups/slow-database.ts";
import { recordLesson } from "./use-cases/record-lesson.ts";
import { RecorderError } from "./use-cases/recorder-error.ts";

/** What each challenge starts from, by the theme it belongs to. */
const SETUPS: Readonly<Record<string, PostgresSetup>> = {
  "slow-database": slowDatabase,
};

export interface Surroundings {
  /** The folder that holds one folder per theme. */
  readonly lessons: string;
  /** `YYYY-MM-DD`. */
  readonly today: string;
  readonly print: (line: string) => void;
}

function setupOf(theme: string): PostgresSetup {
  const setup = SETUPS[theme];
  if (setup === undefined) {
    throw new RecorderError(
      "ERR_RECORDER_USAGE",
      `There is no setup for ${theme}. The recorder knows ${Object.keys(SETUPS).join(", ")}.`,
    );
  }
  return setup;
}

/** @returns Whether every theme the command names came out well. */
export async function runCommand(
  { check, server, theme: named }: RecorderCommand,
  { lessons: root, today, print }: Surroundings,
): Promise<boolean> {
  const lessons = createLessonRecordings(root);
  const themes = named === undefined ? lessons.themes() : [named];
  if (themes.length === 0) {
    print("No lesson has a recording to check.");
  }
  let allWell = true;
  // One after another: each one makes its database under the same name.
  for (const theme of themes) {
    const setup = setupOf(theme);
    const output = await recordLesson(
      {
        theme,
        check,
        source: { kind: "recorded", product: `PostgreSQL ${setup.version}` },
        recordedAt: today,
      },
      lessons,
      () => openPostgresSystem(server, setup),
    );
    for (const line of outcomeLines(theme, output)) {
      print(line);
    }
    allWell &&= output.outcome === "saved" || output.outcome === "same";
  }
  return allWell;
}
