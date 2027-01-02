import {
  type ChallengeDefinition,
  type Checked,
  combinationsOf,
  createRecording,
  type Picks,
  type Recording,
  type RecordingFile,
  type Run,
} from "@gripstack/content";

import { RecorderError } from "../entities/recorder-error.ts";
import { type PickedOption, type SystemUnderTest } from "./system-under-test.ts";

export interface RecordChallengeInput {
  readonly challenge: ChallengeDefinition;
  readonly system: SystemUnderTest;
  readonly source: RecordingFile["source"];
  /** The day of the recording, `YYYY-MM-DD`. */
  readonly recordedAt: string;
}

export interface RecordChallengeOutput {
  /** What was measured, also when it breaks a rule: it shows what to change. */
  readonly measured: RecordingFile;
  /** The same results as evidence, or the rules of a lesson that they break. */
  readonly recording: Checked<Recording>;
}

function pickedOptions(
  challenge: ChallengeDefinition,
  picks: Picks,
): readonly PickedOption[] {
  return challenge.decisions.map(({ id, options }) => {
    const option = options.find((candidate) => candidate.id === picks[id]);
    if (option?.run == null) {
      throw new RecorderError(
        "ERR_RECORDER_OPTION",
        `The lesson gives no code to run for ${id}/${option?.id ?? "nothing"}.`,
      );
    }
    return { decision: id, option: option.id, code: option.run.source };
  });
}

/** Run every combination of a challenge's options against all of its tests. */
export async function recordChallenge({
  challenge,
  system,
  source,
  recordedAt,
}: RecordChallengeInput): Promise<RecordChallengeOutput> {
  const combinations = combinationsOf(challenge).map((picks) => ({
    picks,
    options: pickedOptions(challenge, picks),
  }));

  const before = await system.run([]);
  const runs: Run[] = [];
  // One after another: they all change the same system.
  for (const { picks, options } of combinations) {
    runs.push({ picks, tests: await system.run(options) });
  }

  const measured: RecordingFile = { source, recordedAt, before, runs };
  return { measured, recording: createRecording(challenge, measured) };
}
