import type { ReactElement } from "react";

import { cn } from "@/components/lib/utils";

/** What the lights say: nothing yet, a run that failed, a challenge that is cleared. */
export type Mood = "rest" | "failed" | "cleared";

const LIGHTS = {
  rest: ["from-glow-rest", "from-glow-rest-2"],
  failed: ["from-glow-failed", "from-glow-failed-2"],
  cleared: ["from-glow-cleared", "from-glow-cleared-2"],
} as const satisfies Record<Mood, readonly [string, string]>;

const MOODS = ["rest", "failed", "cleared"] as const satisfies readonly Mood[];

const UPPER = "M -60 170 C 240 170, 340 310, 620 310 C 900 310, 1020 140, 1500 140";
const LOWER = "M -60 720 C 260 720, 420 560, 720 560 C 1020 560, 1140 740, 1500 740";

const BRANCHES = [
  UPPER,
  "M 340 242 C 470 242, 520 450, 740 450 C 980 450, 1110 610, 1500 610",
  LOWER,
  "M 720 560 C 860 560, 930 390, 1140 390 L 1500 390",
];

/** Where a strand leaves another one. */
const JOINTS = [
  [340, 242],
  [620, 310],
  [720, 560],
  [1140, 390],
] as const;

/**
 * The branching lines and the two lights behind every screen.
 *
 * @remarks
 * Every mood is in the markup and only one is opaque, so a change of mood is a change
 * of opacity and needs no repaint of a gradient. Only the lights at rest drift: six
 * screen-sized layers in endless motion cost a phone more than they show. It is decoration: what the mood means
 * is always said by the screen in front of it as well.
 */
export function Backdrop({ mood = "rest" }: Readonly<{ mood?: Mood }>): ReactElement {
  return (
    <div
      aria-hidden="true"
      data-mood={mood}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {MOODS.map((candidate) => (
        <div key={candidate}>
          {LIGHTS[candidate].map((light, index) => (
            <div
              key={light}
              className={cn(
                "backdrop-light",
                index === 0 ? "backdrop-light-upper" : "backdrop-light-lower",
                candidate === mood ? "opacity-100" : "opacity-0",
              )}
            >
              <i
                className={cn(
                  "bg-radial to-transparent to-66%",
                  light,
                  candidate === "rest" && "backdrop-drift",
                )}
              />
            </div>
          ))}
        </div>
      ))}
      <svg
        className="backdrop-strands absolute inset-0 size-full fill-none stroke-strand"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        strokeWidth="1.5"
      >
        {BRANCHES.map((line) => (
          <path key={line} d={line} />
        ))}
        <path className="backdrop-pulse stroke-person-a" d={UPPER} />
        <path
          className="backdrop-pulse backdrop-pulse-later stroke-person-b"
          d={LOWER}
        />
        {JOINTS.map(([x, y]) => (
          <circle key={x} className="fill-background" cx={x} cy={y} r="5.5" />
        ))}
      </svg>
    </div>
  );
}
