import type { LessonJson } from "@gripstack/contract";
import { advance, type LessonState, startLesson } from "@gripstack/player";
import { useEffect, useReducer, useState } from "react";

import { positionFrom, stepId } from "@/core/lesson-steps";

interface LessonControls {
  readonly state: LessonState;
  /** How often the reader went to another step. 0 is the step they arrived at. */
  readonly moves: number;
  /** Go on to the next step, if the open one is done. */
  readonly goOn: () => void;
  /** Pick an option of the open question. */
  readonly pick: (option: string) => void;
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

  return { state, moves, goOn, pick };
}
