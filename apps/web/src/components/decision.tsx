import type { ReactElement } from "react";

import { cn } from "@/components/lib/utils";
import { RadioGroup, tabIndexOf } from "@/components/radio-group";

interface DecisionProps {
  /** Unique on the screen; the heading and the options take their `id` from it. */
  readonly id: string;
  readonly title: string;
  readonly options: readonly {
    readonly id: string;
    /** The design, as code. */
    readonly code: string;
    /** What kind of thing it is, in a word or two. */
    readonly kind: string;
  }[];
  readonly picked: string | undefined;
  /** While the tests run, and once they all passed. */
  readonly locked: boolean;
  readonly onPick: (id: string) => void;
}

/** One decision of a challenge: a heading, and two or three designs to choose from. */
export function Decision({
  id,
  title,
  options,
  picked,
  locked,
  onPick,
}: DecisionProps): ReactElement {
  const titleId = `decision-${id}`;
  const isPair = options.length === 2;
  const pickedIndex = options.findIndex((option) => option.id === picked);

  return (
    <div className="grid gap-2">
      <h2 id={titleId} className="text-control">
        {title}
      </h2>
      <RadioGroup
        labelledBy={titleId}
        arrows="pick"
        className={isPair ? "flex flex-wrap" : undefined}
      >
        {options.map((option, index) => {
          const isPicked = option.id === picked;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isPicked}
              disabled={locked}
              tabIndex={tabIndexOf(index, pickedIndex)}
              onClick={() => {
                onPick(option.id);
              }}
              className={cn(
                "flex min-h-12 items-center gap-2.5 rounded-control border-2 border-border-strong bg-card px-3 py-1.5 text-left transition-colors",
                "hover:border-link disabled:opacity-60 disabled:hover:border-border-strong",
                isPair && "flex-1 basis-38",
                isPicked && "border-link bg-picked disabled:hover:border-link",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-5.5 shrink-0 rounded-full border-2 border-border-strong",
                  isPicked && "border-7 border-link",
                )}
              />
              <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-2.5">
                <code className="text-snippet font-semibold">{option.code}</code>
                <span className="text-note font-semibold text-muted-foreground">
                  {option.kind}
                </span>
              </span>
            </button>
          );
        })}
      </RadioGroup>
    </div>
  );
}
