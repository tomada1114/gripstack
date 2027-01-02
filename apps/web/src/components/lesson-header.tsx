import type { ReactElement } from "react";

import { Logo } from "@/components/logo";
import { StepProgress } from "@/components/step-progress";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

interface LessonHeaderProps {
  /** The name of the `×`, which leaves the lesson for the top page. */
  readonly closeLabel: string;
  readonly progressLabel: string;
  readonly parts: readonly number[];
  readonly step: number;
  readonly cleared?: boolean;
}

/** The header of a lesson: the symbol, how far the reader is, and the way out. */
export function LessonHeader({
  closeLabel,
  progressLabel,
  ...progress
}: LessonHeaderProps): ReactElement {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-13 w-full max-w-page items-center justify-between gap-3 px-4 wide:h-14.5">
        <Logo />
        <StepProgress label={progressLabel} {...progress} />
        <Link
          href="/"
          aria-label={closeLabel}
          data-slot="button"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <svg
            aria-hidden="true"
            className="text-muted-foreground"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </Link>
      </div>
    </header>
  );
}
