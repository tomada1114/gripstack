import type { ChallengeStep } from "@gripstack/player";

/** In milliseconds. */
export const PLAYBACK_TUNING = {
  /** From one result to the next, and until the last mark has come to rest. */
  result: 400,
  /** How long all the checks stay in view before the explanation takes over. */
  hold: 500,
  /** How long the small particles fly. */
  arrival: 1000,
  /** With reduced motion: long enough for a screen reader to see the count change. */
  together: 100,
} as const;

/** What the screen shows of a run at one moment. */
export interface RunView {
  /** How many tests show their result. The others are still running. */
  readonly landed: number;
  /** A press would come too early. */
  readonly isRunning: boolean;
  /** Every result is out, so the count can be read out. */
  readonly isOver: boolean;
  /** The explanation has taken the place of the decisions. */
  readonly isCleared: boolean;
  /** It did so just now. */
  readonly isArriving: boolean;
  /** Marks of this run are coming to rest. */
  readonly isLanding: boolean;
}

/**
 * The last beat of a run. There is one beat for each result, one for what follows, and
 * one more after the explanation has arrived.
 */
function lastBeat({ tests, cleared }: ChallengeStep): number {
  return tests.length + (cleared ? 2 : 1);
}

/** What shows of the last run at a beat of its playback, which starts at 0. */
export function runView(
  step: ChallengeStep,
  beat: number,
  isReduced: boolean,
): RunView {
  const { tests, runs, cleared } = step;
  const total = tests.length;
  const hasRun = runs > 0;
  const isCleared = hasRun && cleared && beat > total;
  return {
    landed: hasRun && !isReduced ? Math.min(beat, total) : total,
    isRunning: hasRun && (beat < total || (cleared && !isCleared)),
    isOver: hasRun && beat >= total,
    isCleared,
    isArriving: isCleared && beat < lastBeat(step),
    isLanding: hasRun && beat <= total,
  };
}

/** The beat after this one and how long it takes until then, or nothing at the end. */
export function nextBeat(
  step: ChallengeStep,
  beat: number,
  isReduced: boolean,
): { readonly beat: number; readonly delay: number } | undefined {
  const total = step.tests.length;
  if (step.runs === 0 || beat >= lastBeat(step)) {
    return undefined;
  }
  if (beat < total) {
    return isReduced
      ? { beat: total, delay: PLAYBACK_TUNING.together }
      : { beat: beat + 1, delay: PLAYBACK_TUNING.result };
  }
  if (beat > total) {
    return { beat: beat + 1, delay: PLAYBACK_TUNING.arrival };
  }
  return {
    beat: beat + 1,
    delay: step.cleared ? PLAYBACK_TUNING.hold : PLAYBACK_TUNING.result,
  };
}
