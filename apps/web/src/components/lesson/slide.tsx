import type { SlideJson } from "@gripstack/contract";
import type { ReactElement, Ref } from "react";

import { FigurePanel } from "@/components/figure-panel";
import { SlideFigure } from "@/components/figures/slide-figure";
import { LessonText } from "@/components/lesson-text";
import { NextButton } from "@/components/next-button";

interface SlideProps {
  /** The theme's slug. With the slide's ID it says which figure this is. */
  readonly theme: string;
  readonly slide: SlideJson;
  readonly headingRef: Ref<HTMLHeadingElement> | undefined;
  readonly nextLabel: string;
  readonly onNext: () => void;
}

/**
 * One slide of a lecture: a heading, one figure, one short text, and on.
 *
 * @remarks
 * The markup is in the order of a phone. On a wide screen the figure stands beside the
 * rest, and the rows around the text share what the figure is taller.
 */
export function Slide({
  theme,
  slide,
  headingRef,
  nextLabel,
  onNext,
}: SlideProps): ReactElement {
  return (
    <div className="grid gap-3 wide:grid-cols-[5fr_7fr] wide:grid-rows-[1fr_auto_1fr] wide:gap-x-14 wide:gap-y-4.5">
      <h1 ref={headingRef} tabIndex={-1} className="wide:self-end">
        <LessonText text={slide.heading} />
      </h1>
      <div className="wide:col-start-2 wide:row-span-3 wide:row-start-1 wide:self-center">
        <FigurePanel>
          <SlideFigure theme={theme} slide={slide} />
        </FigurePanel>
      </div>
      <p className="text-muted-foreground">
        <LessonText text={slide.text} />
      </p>
      <div>
        <NextButton onClick={onNext}>{nextLabel}</NextButton>
      </div>
    </div>
  );
}
