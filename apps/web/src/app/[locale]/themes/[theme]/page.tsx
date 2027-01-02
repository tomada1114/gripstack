import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { use, type ReactElement } from "react";

import { LectureText } from "@/components/lesson/lecture-text";
import { Lesson } from "@/components/lesson/lesson";
import { OtherThemes } from "@/components/lesson/other-themes";

import { isChange } from "../../../../core/changes";
import { nextTheme } from "../../../../core/next-theme";
import { LOCALES } from "../../../../i18n/locales";
import { readLesson, readThemeList } from "../../../content";

interface ThemePageProps {
  readonly params: Promise<{ locale: string; theme: string }>;
}

/** A theme without a lesson has no page, under `next dev` as on the exported site. */
export const dynamicParams = false;

/** One page for each theme that has a lesson. */
export function generateStaticParams({
  params: { locale },
}: Readonly<{ params: { locale: string } }>): { theme: string }[] {
  return readThemeList(locale).changes.flatMap(({ themes }) =>
    themes.flatMap((theme) =>
      theme.status === "ready" ? [{ theme: theme.slug }] : [],
    ),
  );
}

/** Next.js adds the trailing slash to a link and not to these, so they carry it. */
export async function generateMetadata({ params }: ThemePageProps): Promise<Metadata> {
  const { locale, theme } = await params;
  if (!hasLocale(LOCALES, locale)) {
    notFound();
  }
  const { title } = readLesson(locale, theme);
  return {
    title: `${title} | Gripstack`,
    alternates: {
      canonical: `/${locale}/themes/${theme}/`,
      languages: Object.fromEntries(
        LOCALES.map((candidate) => [candidate, `/${candidate}/themes/${theme}/`]),
      ),
    },
  };
}

/** The lesson of one theme, and below it what is there to read. */
export default function ThemePage({ params }: ThemePageProps): ReactElement {
  const { locale, theme } = use(params);
  if (!hasLocale(LOCALES, locale)) {
    notFound();
  }
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- required by next-intl's legacy static-rendering API
  setRequestLocale(locale);

  const lesson = readLesson(locale, theme);
  const themes = readThemeList(locale);
  const change = themes.changes.find(({ slug }) => slug === lesson.change);
  const others = (change?.themes ?? []).filter(
    (other) => other.status !== "ready" || other.slug !== theme,
  );

  return (
    <>
      <Lesson lesson={lesson} nextTheme={nextTheme(themes, theme)} />
      <div className="border-t bg-background">
        <div className="mx-auto grid w-full max-w-page gap-12 px-4 py-12 wide:grid-cols-[7fr_5fr] wide:gap-14 wide:py-16">
          <LectureText slides={lesson.lecture} />
          {isChange(lesson.change) && others.length > 0 ? (
            <OtherThemes change={lesson.change} themes={others} />
          ) : null}
        </div>
      </div>
    </>
  );
}
