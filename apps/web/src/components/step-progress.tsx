import type { ReactElement } from "react";

import { cn } from "@/components/lib/utils";

interface StepProgressProps {
  /** The name of the bar, such as "Progress". */
  readonly label: string;
  /** How many steps each part has, in order: slides, questions, finish. */
  readonly parts: readonly number[];
  /** The step on screen, counted from 1 through all the parts. */
  readonly step: number;
  /** The lesson is finished: the last step is drawn as passed. */
  readonly cleared?: boolean;
}

/**
 * The thin bar of a lesson's header: one segment per step, grouped by part.
 *
 * @remarks
 * It is read and not operated. Nine targets of 44px do not fit a 320px screen, and the
 * browser's own back button already goes back one step.
 */
export function StepProgress({
  label,
  parts,
  step,
  cleared = false,
}: StepProgressProps): ReactElement {
  const total = parts.reduce((sum, size) => sum + size, 0);
  const groups = parts.map((size, part) => {
    const before = parts.slice(0, part).reduce((sum, earlier) => sum + earlier, 0);
    return Array.from({ length: size }, (_, index) => before + index + 1);
  });

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      aria-valuetext={`${String(step)} / ${String(total)}`}
      className="flex max-w-90 flex-1 items-center gap-2 compact:gap-2.5"
    >
      {groups.map((steps) => (
        <span
          key={steps[0]}
          className="flex items-center gap-0.75"
          style={{ flexGrow: steps.length }}
        >
          {steps.map((candidate) => (
            <span
              key={candidate}
              className={cn(
                "h-1.5 flex-1 rounded-full bg-border transition-colors",
                candidate < step && "bg-vivid/50",
                candidate === step && "bg-vivid",
                cleared && candidate === total && "bg-recording-success",
              )}
            />
          ))}
        </span>
      ))}
    </div>
  );
}
