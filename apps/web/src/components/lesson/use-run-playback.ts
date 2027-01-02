import type { ChallengeStep } from "@gripstack/player";
import { useEffect, useState } from "react";

import { useReducedMotion } from "@/components/lesson/use-reduced-motion";
import { nextBeat, runView, type RunView } from "@/core/run-playback";

/**
 * Play the last run of a challenge, one result after another.
 *
 * @remarks
 * It plays on while another step is open, so a reader who left in the middle of a run
 * comes back to its end and not to a screen that waits.
 *
 * @param challenge - `undefined` in a lesson that ends in practice questions
 */
export function useRunPlayback(
  challenge: ChallengeStep | undefined,
): RunView | undefined {
  const isReduced = useReducedMotion();
  // Every run brings a list of results of its own, which tells one run from the next.
  const [played, setPlayed] = useState({ run: challenge?.tests, beat: 0 });
  const run = challenge?.tests;
  const beat = played.run === run ? played.beat : 0;
  const next = challenge && nextBeat(challenge, beat, isReduced);
  const upcoming = next?.beat;
  const delay = next?.delay;

  useEffect(() => {
    if (upcoming === undefined) {
      return;
    }
    const timer = setTimeout(() => {
      setPlayed({ run, beat: upcoming });
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [run, upcoming, delay]);

  return challenge && runView(challenge, beat, isReduced);
}
