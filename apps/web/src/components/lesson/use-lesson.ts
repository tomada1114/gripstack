import type { LessonJson } from "@gripstack/contract";
import { advance, type LessonState, startLesson } from "@gripstack/player";
import { useEffect, useReducer, useState } from "react";

import { useRecording } from "@/components/lesson/use-recording";
import { positionFrom, stepId } from "@/core/lesson-steps";

interface LessonControls {
  readonly state: LessonState;
  /**
   * How often the reader went to another step, or back to the start of a challenge. 0
   * is the step they arrived at.
   */
  readonly moves: number;
  /** Go on to the next step, if the open one is done. */
  readonly goOn: () => void;
  /** Pick an option of the open question. */
  readonly pick: (option: string) => void;
  /** Pick an option for one decision of the open challenge. */
  readonly decide: (decision: string, option: string) => void;
  /** Run the tests, after fetching the recording again if that failed. */
  readonly run: () => void;
  /** Fetch the recording again after it failed. */
  readonly fetchAgain: () => void;
  /** Start over in a challenge that is cleared. */
  readonly solveAgain: () => void;
}

/**
 * A lesson somebody is going through, in step with the address of the page.
 *
 * @remarks
 * Every step is an entry of the browser's history, so that its back button is the way
 * back. `pushState` and not a link: Next.js renders the page again for a link.
 */
export function useLesson(lesson: LessonJson): LessonControls {
  const [state, dispatch] = useReducer(advance, lesson, startLesson);
  const [ids] = useState(() => state.steps.map(stepId));
  const [moves, setMoves] = useState(0);
  useRecording(state.steps, dispatch);

  useEffect(() => {
    function openAddressed(): void {
      dispatch({ type: "open", position: positionFrom(ids, window.location.hash) });
    }
    function follow(): void {
      openAddressed();
      setMoves((count) => count + 1);
    }

    // A step always opens at its top. Left to itself the browser scrolls to where the
    // page was when another step was open.
    const restoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    openAddressed();
    window.addEventListener("popstate", follow);
    return () => {
      window.removeEventListener("popstate", follow);
      window.history.scrollRestoration = restoration;
    };
  }, [ids]);

  function goOn(): void {
    const id = ids[advance(state, { type: "next" }).position];
    if (id === undefined || id === ids[state.position]) {
      return;
    }
    window.history.pushState(null, "", `#${id}`);
    dispatch({ type: "next" });
    setMoves((count) => count + 1);
  }

  function pick(option: string): void {
    dispatch({ type: "pick", option });
  }

  function decide(decision: string, option: string): void {
    dispatch({ type: "decide", decision, option });
  }

  function fetchAgain(): void {
    dispatch({ type: "recording-requested" });
  }

  function run(): void {
    fetchAgain();
    dispatch({ type: "run" });
  }

  function solveAgain(): void {
    dispatch({ type: "solve-again" });
    setMoves((count) => count + 1);
  }

  return { state, moves, goOn, pick, decide, run, fetchAgain, solveAgain };
}
