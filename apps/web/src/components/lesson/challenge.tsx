import { canRun, type ChallengeStep } from "@gripstack/player";
import { useTranslations } from "next-intl";
import type { ReactElement, ReactNode, Ref } from "react";

import { ClearedPanel } from "@/components/cleared-panel";
import { Decision } from "@/components/decision";
import { ChallengeTests } from "@/components/lesson/challenge-tests";
import { LessonText } from "@/components/lesson-text";
import { Button } from "@/components/ui/button";
import type { RunView } from "@/core/run-playback";

interface ChallengeProps {
  readonly step: ChallengeStep;
  /** What shows of the last run by now. */
  readonly run: RunView;
  readonly headingRef: Ref<HTMLHeadingElement> | undefined;
  /** What opens the reasons of the options that fail. */
  readonly otherReasonsLabel: string;
  readonly onDecide: (decision: string, option: string) => void;
  readonly onRun: () => void;
  readonly onRetry: () => void;
  readonly onSolveAgain: () => void;
  /** The way on, which appears once every test passed. */
  readonly children: ReactNode;
}

/**
 * The challenge: decisions to make, and the tests that say whether the design holds.
 *
 * @remarks
 * The markup is in the order of a phone. On a wide screen the tests stand beside the
 * rest and stay there while it scrolls.
 */
export function Challenge({
  step,
  run,
  headingRef,
  otherReasonsLabel,
  onDecide,
  onRun,
  onRetry,
  onSolveAgain,
  children,
}: ChallengeProps): ReactElement {
  const t = useTranslations("Challenge");
  const { challenge, picks, recording, waiting, runs } = step;
  const isLoading = waiting && recording.status !== "failed";
  const isRunning = isLoading || run.isRunning;

  return (
    <div className="grid gap-5 wide:grid-cols-2 wide:items-start wide:gap-x-14">
      {run.isCleared ? (
        <ClearedPanel
          title={t("cleared")}
          headingRef={headingRef}
          run={t("passedOn", { run: runs })}
          explanation={challenge.explanation}
          reasonsLabel={otherReasonsLabel}
          reasons={challenge.decisions.flatMap((decision) =>
            decision.options
              .map(({ id, text, reasons }) => ({
                id: `${decision.id}-${id}`,
                option: text,
                texts: Object.values(reasons),
              }))
              .filter(({ texts }) => texts.length > 0),
          )}
          arriving={run.isArriving}
        >
          {children}
          <Button type="button" variant="outline" size="sm" onClick={onSolveAgain}>
            {t("solveAgain")}
          </Button>
        </ClearedPanel>
      ) : (
        <div className="grid gap-4">
          <div className="grid gap-2">
            <h1 ref={headingRef} tabIndex={-1}>
              <LessonText text={challenge.heading} />
            </h1>
            <p className="text-muted-foreground">
              <LessonText text={challenge.task} />
            </p>
          </div>
          {challenge.decisions.map(({ id, text, options }) => (
            <Decision
              key={id}
              id={id}
              title={text}
              options={options}
              picked={picks[id]}
              locked={isRunning}
              onPick={(option) => {
                onDecide(id, option);
              }}
            />
          ))}
          <Button
            type="button"
            className="w-full aria-disabled:opacity-50"
            disabled={!isRunning && !waiting && !canRun(step)}
            // Not `disabled`, which would take the focus from the button just pressed.
            aria-disabled={isRunning}
            onClick={isRunning ? undefined : onRun}
          >
            {isRunning ? t("running") : t("run")}
          </Button>
        </div>
      )}
      <div className="wide:sticky wide:top-20">
        <ChallengeTests step={step} run={run} isLoading={isLoading} onRetry={onRetry} />
      </div>
    </div>
  );
}
