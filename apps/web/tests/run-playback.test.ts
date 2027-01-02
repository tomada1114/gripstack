import type { ChallengeStep } from "@gripstack/player";
import { describe, expect, it } from "vitest";

import { nextBeat, runView } from "../src/core/run-playback";
import { challenge } from "./sample-challenge";

/** A challenge after a run with these results. `null` is before the first one. */
function after(...passes: readonly (boolean | null)[]): ChallengeStep {
  return {
    kind: "challenge",
    part: "finish",
    challenge,
    recording: { status: "loading" },
    picks: {},
    tests: passes.map((pass, index) => ({
      id: String(index),
      text: [],
      pass,
      reason: null,
    })),
    runs: passes.includes(null) ? 0 : 1,
    waiting: false,
    cleared: passes.every((pass) => pass === true),
    reasonsShown: false,
  };
}

/** Every moment of a run: when it starts, how many results are out, what else shows. */
function play(step: ChallengeStep, isReduced: boolean): string[] {
  const moments: string[] = [];
  let beat: number | undefined = 0;
  let at = 0;
  while (beat !== undefined) {
    const view = runView(step, beat, isReduced);
    const shown = Object.entries(view).filter(([, value]) => value === true);
    moments.push(
      [at, view.landed, ...shown.map(([name]) => name.replace(/^is/, ""))].join(" "),
    );
    const next = nextBeat(step, beat, isReduced);
    at += next?.delay ?? 0;
    beat = next?.beat;
  }
  return moments;
}

describe("the playback of a run", () => {
  it("shows one result after another, then takes the next press", () => {
    expect(play(after(true, false, true), false)).toStrictEqual([
      "0 0 Running Landing",
      "400 1 Running Landing",
      "800 2 Running Landing",
      "1200 3 Over Landing",
      "1600 3 Over",
    ]);
  });

  it("leaves the checks in view before it says that the challenge is cleared", () => {
    expect(play(after(true, true), false)).toStrictEqual([
      "0 0 Running Landing",
      "400 1 Running Landing",
      "800 2 Running Over Landing",
      "1300 2 Over Cleared Arriving",
      "2300 2 Over Cleared",
    ]);
  });

  it("shows every result at once to a reader who wants less motion", () => {
    expect(play(after(true, false, true), true)).toStrictEqual([
      "0 3 Running Landing",
      "100 3 Over Landing",
      "500 3 Over",
    ]);
  });

  it("has nothing to play before the first run", () => {
    expect(play(after(null, null), false)).toStrictEqual(["0 2"]);
  });

  it("ends within 1.8 s with four tests, the most a challenge has", () => {
    const moments = play(after(true, true, true, false), false);

    expect(moments).toContain("1600 4 Over Landing");
  });
});
