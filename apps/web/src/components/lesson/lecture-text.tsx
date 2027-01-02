import type { SlideJson } from "@gripstack/contract";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";

import { LessonText } from "@/components/lesson-text";

/** The whole lecture as text, for a reader who wants to read it in one go. */
export function LectureText({
  slides,
}: Readonly<{ slides: readonly SlideJson[] }>): ReactElement {
  const t = useTranslations("Lesson");

  return (
    <section aria-labelledby="lecture-text" className="grid gap-5">
      <h2 id="lecture-text" className="text-heading">
        {t("lectureText")}
      </h2>
      {slides.map(({ id, heading, text }) => (
        <div key={id} className="grid gap-1">
          <h3>
            <LessonText text={heading} />
          </h3>
          <p className="text-muted-foreground">
            <LessonText text={text} />
          </p>
        </div>
      ))}
    </section>
  );
}
