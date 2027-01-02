import {
  type ChallengeDefinition,
  type Checked,
  type Recording,
  type RecordingFile,
  type SourceViolation,
  type Violation,
} from "@gripstack/content";

import { recordChallenge } from "./record-challenge.ts";
import { type SystemUnderTest } from "./system-under-test.ts";

/** Where the lessons and their recordings are kept. Each goes by its theme. */
export interface RecordedLessons {
  /** The themes that have a recording, always in the same order. */
  readonly themes: () => readonly string[];
  readonly challenge: (
    theme: string,
  ) => Checked<ChallengeDefinition, Violation | SourceViolation>;
  /** Whether the recording kept for a theme is, but for its day, `measured`. */
  readonly matches: (theme: string, measured: RecordingFile) => boolean;
  /** Keep a recording in place of the one before. */
  readonly save: (theme: string, recording: Recording) => void;
}

/** A system that is made for one recording. */
export interface DisposableSystem extends SystemUnderTest {
  close(): Promise<void>;
}

export interface RecordLessonInput {
  readonly theme: string;
  /** Compare with the recording that is kept, and save nothing. */
  readonly check: boolean;
  readonly source: RecordingFile["source"];
  /** The day of the recording, `YYYY-MM-DD`. */
  readonly recordedAt: string;
}

export type RecordLessonOutput =
  | {
      readonly outcome: "challenge-broken";
      readonly violations: readonly (Violation | SourceViolation)[];
    }
  | {
      readonly outcome: "results-broken";
      readonly measured: RecordingFile;
      readonly violations: readonly Violation[];
    }
  | {
      readonly outcome: "saved" | "same" | "different";
      readonly measured: RecordingFile;
    };

/**
 * Record the challenge of a lesson again, and save the recording or compare it.
 *
 * @remarks
 * Nothing is saved when the challenge or its results break a rule of a lesson.
 *
 * @param open - Starts the system. Called only for a challenge that keeps the rules.
 */
export async function recordLesson(
  { theme, check, source, recordedAt }: RecordLessonInput,
  lessons: RecordedLessons,
  open: () => Promise<DisposableSystem>,
): Promise<RecordLessonOutput> {
  const challenge = lessons.challenge(theme);
  if (!challenge.ok) {
    return { outcome: "challenge-broken", violations: challenge.violations };
  }

  const system = await open();
  try {
    const { measured, recording } = await recordChallenge({
      challenge: challenge.value,
      system,
      source,
      recordedAt,
    });
    if (!recording.ok) {
      return { outcome: "results-broken", measured, violations: recording.violations };
    }
    if (check) {
      return {
        outcome: lessons.matches(theme, measured) ? "same" : "different",
        measured,
      };
    }
    lessons.save(theme, recording.value);
    return { outcome: "saved", measured };
  } finally {
    await system.close();
  }
}
