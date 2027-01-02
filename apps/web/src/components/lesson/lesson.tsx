"use client";

import type { LessonJson } from "@gripstack/contract";
import type { LessonStep } from "@gripstack/player";
import { useTranslations } from "next-intl";
import { useEffect, useRef, type ReactElement, type Ref } from "react";

import { Backdrop } from "@/components/backdrop";
import { Question } from "@/components/lesson/question";
import { Slide } from "@/components/lesson/slide";
import { useLesson } from "@/components/lesson/use-lesson";
import { LessonHeader } from "@/components/lesson-header";
import { cn } from "@/components/lib/utils";
import { NextButton, NextLink } from "@/components/next-button";
import { partSizes, stepId } from "@/core/lesson-steps";

interface LessonProps {
  readonly lesson: LessonJson;
  /** The slug of the theme that comes next, if there is another one to open. */
  readonly nextTheme?: string | undefined;
}

/**
 * A whole lesson, one step on screen at a time.
 *
 * @remarks
 * Every step is in the markup and all but the open one are `hidden`, so the exported
 * page holds the lesson's texts and a step opens without a wait.
 */
export function Lesson({ lesson, nextTheme }: LessonProps): ReactElement {
  const t = useTranslations("Lesson");
  const { state, moves, goOn, pick } = useLesson(lesson);
  const heading = useRef<HTMLHeadingElement>(null);

  // The button that was pressed is gone, so the focus goes to the new heading, which a
  // screen reader then reads. On arrival it stays where the browser puts it.
  useEffect(() => {
    if (moves > 0) {
      window.scrollTo({ top: 0 });
      heading.current?.focus({ preventScroll: true });
    }
  }, [moves]);

  function wayOn(step: LessonStep): ReactElement {
    if (step !== state.steps.at(-1)) {
      return <NextButton onClick={goOn}>{t("next")}</NextButton>;
    }
    return nextTheme === undefined ? (
      <NextLink href="/">{t("close")}</NextLink>
    ) : (
      <NextLink href={`/themes/${nextTheme}`}>{t("nextTheme")}</NextLink>
    );
  }

  function draw(
    step: LessonStep,
    headingRef: Ref<HTMLHeadingElement> | undefined,
  ): ReactElement {
    switch (step.kind) {
      case "slide":
        return (
          <Slide theme={lesson.slug} slide={step.slide} headingRef={headingRef}>
            {wayOn(step)}
          </Slide>
        );
      case "question":
        return (
          <Question
            step={step}
            headingRef={headingRef}
            otherReasonsLabel={t("otherReasons")}
            onPick={pick}
          >
            {wayOn(step)}
          </Question>
        );
      case "challenge":
        return (
          <h1 ref={headingRef} tabIndex={-1}>
            {t("preparingStep")}
          </h1>
        );
    }
  }

  return (
    // As high as the screen, so that what stands below the lesson starts out of sight.
    <div className="flex min-h-dvh flex-col">
      <Backdrop />
      <LessonHeader
        closeLabel={t("close")}
        progressLabel={t("progress")}
        parts={partSizes(state.steps)}
        step={state.position + 1}
      />
      <main className="mx-auto grid w-full max-w-page flex-1 px-4 pt-4 pb-6 wide:items-center wide:py-10">
        {state.steps.map((step, position) => {
          const isOpen = position === state.position;
          return (
            <div
              key={stepId(step)}
              hidden={!isOpen}
              className={cn(
                moves > 0 && "step-in",
                // A question hangs from a fixed height: a reason that opens moves
                // only what is below it.
                step.kind === "question" && "self-start wide:pt-32",
              )}
            >
              {draw(step, isOpen ? heading : undefined)}
            </div>
          );
        })}
      </main>
    </div>
  );
}
