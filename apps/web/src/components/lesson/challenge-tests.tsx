import type { RecordingSourceJson } from "@gripstack/contract";
import type { ChallengeStep } from "@gripstack/player";
import { useTranslations } from "next-intl";
import { useEffect, useRef, type ReactElement } from "react";

import { type ListedTest, TestList, type TestOutcome } from "@/components/test-list";
import { Button } from "@/components/ui/button";
import type { RunView } from "@/core/run-playback";

interface ChallengeTestsProps {
  readonly step: ChallengeStep;
  /** What shows of the last run by now. */
  readonly run: RunView;
  /** A run was asked for and waits for the recording. */
  readonly isLoading: boolean;
  /** Fetch the recording once more. */
  readonly onRetry: () => void;
}

/** A test nobody knows the result of looks like one that is still running. */
function outcomeOf(pass: boolean | null): TestOutcome {
  if (pass === null) return "waiting";
  return pass ? "passed" : "failed";
}

/** The tests of a challenge with their last results, and where those come from. */
export function ChallengeTests({
  step,
  run,
  isLoading,
  onRetry,
}: ChallengeTestsProps): ReactElement {
  const t = useTranslations("Challenge");
  const list = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { challenge, recording, tests, runs } = step;
  const isUnknown = tests.some(({ pass }) => pass === null);
  const isBusy = isLoading || run.landed < tests.length;
  const isPlaying = run.isLanding && !run.isCleared;
  const count = t("passing", {
    passed: tests.filter(({ pass }) => pass === true).length,
    total: tests.length,
  });

  // On a phone the tests begin below the screen. They come up as a run starts, and
  // once more when the reasons make them longer. What is in view already stays put.
  useEffect(() => {
    if (isBusy || isPlaying) {
      list.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isBusy, isPlaying]);

  function announcement(): string {
    if (recording.status === "failed") return t("loadFailed");
    if (isLoading) return t("loading");
    return run.isOver ? count : "";
  }

  function shownCount(): string {
    if (isBusy) return t("running");
    return isUnknown ? "" : count;
  }

  return (
    <TestList
      title={t("tests")}
      ref={list}
      headingRef={heading}
      count={shownCount()}
      announcement={announcement()}
      tests={tests.map(({ id, text, pass, reason }, index): ListedTest => ({
        id,
        name: text,
        outcome: index < run.landed ? outcomeOf(pass) : "waiting",
        // They open together at the end, so that no name moves while results land.
        reason: isBusy ? undefined : (reason ?? undefined),
      }))}
      words={{
        waiting: isBusy ? t("running") : "",
        passed: challenge.pass,
        failed: challenge.fail,
      }}
      landing={run.isLanding}
      notice={
        recording.status === "failed" ? (
          <>
            <p>{t("loadFailed")}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                // This button is gone at once, and the tests are what comes next.
                heading.current?.focus();
                onRetry();
              }}
            >
              {t("retry")}
            </Button>
          </>
        ) : isLoading ? (
          <p>{t("loading")}</p>
        ) : undefined
      }
    >
      {runs === 1 && !step.cleared && !isBusy ? (
        <p className="rounded-control bg-muted px-3.5 py-2.5 text-support">
          {t("reasonsNext")}
        </p>
      ) : null}
      {recording.status === "ready" ? <Source source={recording.file.source} /> : null}
    </TestList>
  );
}

function Source({ source }: Readonly<{ source: RecordingSourceJson }>): ReactElement {
  const t = useTranslations("Challenge");

  return (
    <p className="text-note text-muted-foreground">
      {source.kind === "recorded"
        ? t("recorded", { product: source.product })
        : t("reenacted")}
    </p>
  );
}
