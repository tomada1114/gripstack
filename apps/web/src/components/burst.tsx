import type { CSSProperties, ReactElement } from "react";

import { cn } from "@/components/lib/utils";

const PIECES = 34;

/** The angle that spreads any number of pieces without a visible pattern. */
const GOLDEN_ANGLE = 137.5;

const COLOURS = ["bg-recording-success", "bg-person-a", "bg-person-b", "bg-vivid"];

/**
 * Where a piece flies to, the same on every render and on the server. The unit is
 * `motion.css`'s, which shrinks on a narrow screen so that no piece widens the page.
 */
function flight(index: number): CSSProperties {
  const angle = (index * GOLDEN_ANGLE * Math.PI) / 180;
  const distance = 5 + ((index * 7) % 12);
  return {
    "--burst-x": (Math.cos(angle) * distance).toFixed(2),
    "--burst-y": (Math.sin(angle) * distance * 0.8).toFixed(2),
    "--burst-turn": `${String((index * 97) % 360)}deg`,
  } as CSSProperties;
}

/**
 * The small particles of a cleared challenge. They fly once, when this mounts.
 *
 * @remarks
 * Decoration only, and absent under `prefers-reduced-motion`. Mount it with what it
 * celebrates: a re-render does not replay a CSS animation, a second mount does.
 */
export function Burst(): ReactElement {
  return (
    <span aria-hidden="true" className="burst">
      {Array.from({ length: PIECES }, (_, index) => (
        <i
          key={index}
          style={flight(index)}
          className={cn(
            COLOURS[index % COLOURS.length],
            index % 3 === 0 ? "rounded-full" : "rounded-xs",
          )}
        />
      ))}
    </span>
  );
}
