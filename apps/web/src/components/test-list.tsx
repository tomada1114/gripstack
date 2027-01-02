import type { TextJson } from "@gripstack/contract";
import type { ReactElement, ReactNode, Ref } from "react";

import { LessonText } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";
import { CheckMark, CrossMark } from "@/components/marks";

/** `waiting` is a test that the run in progress has not reached. */
export type TestOutcome = "waiting" | "passed" | "failed";

export interface ListedTest {
  readonly id: string;
  readonly name: TextJson;
  readonly outcome: TestOutcome;
  /** Present from the second failed run on. */
  readonly reason?: TextJson | undefined;
}

interface TestListProps {
  readonly title: string;
  /** The whole list, for a screen that scrolls to it. */
  readonly ref?: Ref<HTMLElement>;
  /** For a screen that moves the focus here when a control of the list goes away. */
  readonly headingRef?: Ref<HTMLHeadingElement>;
  /** How many passed, or that the run is in progress. */
  readonly count: string;
  /**
   * What a screen reader hears of a run: the count, set once at its end. Empty it as a
   * run starts, or the same count twice in a row is no change and stays unread.
   */
  readonly announcement: string;
  readonly tests: readonly ListedTest[];
  /** Each outcome in a word: waiting from the catalog, the others from the lesson. */
  readonly words: {
    readonly waiting: string;
    readonly passed: TextJson;
    readonly failed: TextJson;
  };
  /** The results come from a run, so each mark moves once as it lands. */
  readonly landing: boolean;
  /** A line inside the frame, below the tests: their results are not there. */
  readonly notice?: ReactNode;
  /** What stands under the list: a hint, and where the results come from. */
  readonly children?: ReactNode;
}

const MARK = {
  waiting: "rounded-full border-2 border-dashed border-border-strong",
  passed: "rounded-full bg-recording-success text-background",
  failed: "rounded-sm bg-recording-failure text-background",
} as const satisfies Record<TestOutcome, string>;

const WORD = {
  waiting: "text-muted-foreground",
  passed: "text-recording-success",
  failed: "text-recording-failure",
} as const satisfies Record<TestOutcome, string>;

/** The tests of a challenge, as continuous integration lists them. */
export function TestList({
  title,
  ref,
  headingRef,
  count,
  announcement,
  tests,
  words,
  landing,
  notice,
  children,
}: TestListProps): ReactElement {
  const allPassed = tests.every(({ outcome }) => outcome === "passed");

  return (
    // Scrolled to, it stops clear of the header that sticks to the top.
    <section
      ref={ref}
      className="grid scroll-mt-16 scroll-mb-3 gap-2.5 wide:scroll-mt-20"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="text-control">
          {title}
        </h2>
        <span
          className={cn(
            "text-support font-bold tabular-nums",
            allPassed ? "text-recording-success" : "text-muted-foreground",
          )}
        >
          {count}
        </span>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="divide-y overflow-hidden rounded-tests border bg-card shadow-raised">
        <ul className="divide-y">
          {tests.map((test) => (
            <li
              key={test.id}
              className={cn(
                "grid grid-cols-[auto_1fr_auto] items-center gap-x-2.5 px-3.5 py-3",
                test.outcome === "waiting" && "bg-muted",
              )}
            >
              <span
                key={test.outcome}
                className={cn(
                  "grid size-6 place-items-center",
                  MARK[test.outcome],
                  landing && test.outcome !== "waiting" && "mark-lands",
                )}
              >
                {test.outcome === "passed" ? <CheckMark className="size-3.5" /> : null}
                {test.outcome === "failed" ? <CrossMark className="size-3.5" /> : null}
              </span>
              <span
                className={cn(
                  "text-control",
                  test.outcome === "waiting" ? "text-muted-foreground" : "font-bold",
                )}
              >
                <LessonText text={test.name} />
              </span>
              <strong className={cn("text-support font-extrabold", WORD[test.outcome])}>
                {test.outcome === "waiting" ? (
                  words.waiting
                ) : (
                  <LessonText text={words[test.outcome]} />
                )}
              </strong>
              {test.reason === undefined ? null : (
                <p className="col-span-2 col-start-2 mt-1.5 text-support text-pretty text-recording-failure">
                  <LessonText text={test.reason} />
                </p>
              )}
            </li>
          ))}
        </ul>
        {notice === undefined ? null : (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3.5 py-3 text-support">
            {notice}
          </div>
        )}
      </div>
      {children}
    </section>
  );
}
