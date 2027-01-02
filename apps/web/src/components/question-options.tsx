import type { TextJson } from "@gripstack/contract";
import { useState, type ReactElement } from "react";

import { LessonText } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";
import { CheckMark } from "@/components/marks";
import { RadioGroup, tabIndexOf } from "@/components/radio-group";

export interface QuestionOption {
  readonly id: string;
  readonly text: TextJson;
  /** Present once the option's reason is open. */
  readonly reason?: TextJson | undefined;
}

interface QuestionOptionsProps {
  readonly labelledBy: string;
  readonly options: readonly QuestionOption[];
  readonly picked: string | undefined;
  /** The answer, once it was picked; until then the screen does not know it. */
  readonly answer: string | undefined;
  readonly onPick: (id: string) => void;
}

/**
 * The options of one question. A picked one opens its reason inside its own frame.
 *
 * @remarks
 * An option that is not the answer looks picked and nothing more: its reason is the
 * reply, and the others stay open to be picked.
 */
export function QuestionOptions({
  labelledBy,
  options,
  picked,
  answer,
  onPick,
}: QuestionOptionsProps): ReactElement {
  const pickedIndex = options.findIndex(({ id }) => id === picked);
  // The focus walks away from the pick here, and `Tab` leaves the group from wherever
  // it is instead of stopping at the pick again.
  const [focusedIndex, setFocusedIndex] = useState<number>();

  return (
    <RadioGroup labelledBy={labelledBy} arrows="focus" className="gap-2.5">
      {options.map(({ id, text, reason }, index) => {
        const isPicked = id === picked;
        const isAnswer = id === answer;
        const reasonId = `${labelledBy}-${id}-reason`;
        return (
          <div
            key={id}
            className={cn(
              "rounded-control border-2 border-border-strong bg-card transition-colors has-[button:hover]:border-link",
              // The ring goes around the frame, so that it does not cut off the reason.
              "has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-link",
              isPicked && "border-link bg-picked",
              isAnswer &&
                "border-recording-success bg-success-soft has-[button:hover]:border-recording-success",
            )}
          >
            <button
              type="button"
              role="radio"
              aria-checked={isPicked}
              aria-describedby={reason === undefined ? undefined : reasonId}
              tabIndex={tabIndexOf(index, focusedIndex ?? pickedIndex)}
              onFocus={() => {
                setFocusedIndex(index);
              }}
              onBlur={() => {
                setFocusedIndex(undefined);
              }}
              onClick={() => {
                onPick(id);
              }}
              className="grid min-h-13 w-full grid-cols-[auto_1fr] items-center gap-3 px-4 py-3 text-left text-control font-bold outline-none"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-6 place-items-center rounded-full border-2 border-border-strong",
                  isPicked && "border-7 border-link",
                  isAnswer && "border-0 bg-recording-success text-background",
                )}
              >
                {isAnswer ? <CheckMark className="size-3.5" /> : null}
              </span>
              <span
                className={cn(
                  text.every(({ kind }) => kind === "code") &&
                    "text-snippet font-semibold",
                )}
              >
                <LessonText text={text} />
              </span>
            </button>
            <div role="status">
              {reason === undefined ? null : (
                <p
                  id={reasonId}
                  className={cn(
                    "appear mr-4 mb-3 ml-13 border-t pt-2 text-body text-pretty",
                    isAnswer ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <LessonText text={reason} />
                </p>
              )}
            </div>
          </div>
        );
      })}
    </RadioGroup>
  );
}
