import type { QuestionStep } from "@gripstack/player";
import { isDone } from "@gripstack/player";
import { useState, type ReactElement, type ReactNode, type Ref } from "react";

import { LessonText } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";
import { QuestionOptions } from "@/components/question-options";
import { Button } from "@/components/ui/button";

interface QuestionProps {
  readonly step: QuestionStep;
  readonly headingRef: Ref<HTMLHeadingElement> | undefined;
  /** What opens the reasons of the options that were not picked. */
  readonly otherReasonsLabel: string;
  readonly onPick: (option: string) => void;
  /** The way on, which appears once the answer was picked. */
  readonly children: ReactNode;
}

/**
 * One question: its situation, the question, the options, and then on.
 *
 * @remarks
 * What appears with the answer is in the markup from the start and only invisible, so
 * it takes its room from the start as well.
 */
export function Question({
  step,
  headingRef,
  otherReasonsLabel,
  onPick,
  children,
}: QuestionProps): ReactElement {
  const { question, picked, opened } = step;
  const [showsOthers, setShowsOthers] = useState(false);
  const isAnswered = isDone(step);
  const headingId = `${question.itemId}-question`;
  const hasOthers = opened.length < question.options.length;

  return (
    <div className="grid gap-4 wide:grid-cols-[5fr_7fr] wide:gap-x-14">
      <div className="grid content-start gap-2.5">
        <p className="text-muted-foreground">
          <LessonText text={question.situation} />
        </p>
        <h1 id={headingId} ref={headingRef} tabIndex={-1}>
          <LessonText text={question.question} />
        </h1>
      </div>
      <div className="grid gap-4">
        <QuestionOptions
          labelledBy={headingId}
          picked={picked ?? undefined}
          answer={isAnswered ? question.answer : undefined}
          onPick={onPick}
          options={question.options.map(({ id, text, reason }) => ({
            id,
            text,
            reason:
              (isAnswered && showsOthers) || opened.some((option) => option.id === id)
                ? reason
                : undefined,
          }))}
        />
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3",
            !isAnswered && "invisible",
          )}
        >
          {children}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={showsOthers}
            className={cn("-ml-4 wide:ml-0", !hasOthers && "invisible")}
            onClick={() => {
              setShowsOthers(!showsOthers);
            }}
          >
            <span aria-hidden="true" className="w-4 text-center">
              {showsOthers ? "−" : "+"}
            </span>
            {otherReasonsLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
