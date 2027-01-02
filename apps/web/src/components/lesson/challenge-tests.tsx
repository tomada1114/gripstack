import type { RecordingSourceJson } from "@gripstack/contract";
import type { ChallengeStep } from "@gripstack/player";
import { useTranslations } from "next-intl";
import { useRef, type ReactElement } from "react";

import { type ListedTest, TestList } from "@/components/test-list";
import { Button } from "@/components/ui/button";

interface ChallengeTestsProps {
  readonly step: ChallengeStep;
  /** A run was asked for and its results are not there yet. */
  readonly isRunning: boolean;
  /** Fetch the recording once more. */
  readonly onRetry: () => void;
}

/** The tests of a challenge with their last results, and where those come from. */
export function ChallengeTests({
  step,
  isRunning,
  onRetry,
}: ChallengeTestsProps): ReactElement {
  const t = useTranslations("Challenge");
  const heading = useRef<HTMLHeadingElement>(null);
  const { challenge, recording, tests, runs } = step;
  const isUnknown = tests.some(({ pass }) => pass === null);
  const count = t("passing", {
    passed: tests.filter(({ pass }) => pass === true).length,
    total: tests.length,
  });

  function announcement(): string {
    if (recording.status === "failed") return t("loadFailed");
    if (isRunning) return t("loading");
    return runs > 0 ? count : "";
  }

  function shownCount(): string {
    if (isRunning) return t("running");
    return isUnknown ? "" : count;
  }

  return (
    <TestList
      title={t("tests")}
      headingRef={heading}
      count={shownCount()}
      announcement={announcement()}
      tests={tests.map(({ id, text, pass, reason }): ListedTest => ({
        id,
        name: text,
        outcome: pass === null ? "waiting" : pass ? "passed" : "failed",
        reason: reason ?? undefined,
      }))}
      words={{
        waiting: isRunning ? t("running") : "",
        passed: challenge.pass,
        failed: challenge.fail,
      }}
      landing={runs > 0}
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
        ) : isRunning ? (
          <p>{t("loading")}</p>
        ) : undefined
      }
    >
      {runs === 1 && !step.cleared ? (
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
