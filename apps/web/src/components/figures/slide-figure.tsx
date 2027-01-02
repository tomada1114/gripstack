import dynamic from "next/dynamic";
import type { ComponentType, ReactElement } from "react";

import { FigureMissingError, type SlideFigureProps } from "@/components/figures/figure";

/**
 * The figures of every theme, by its slug.
 *
 * @remarks
 * Each theme is loaded on its own, so that a reader of one gets the figures of no
 * other. They are in the exported HTML all the same.
 */
const THEMES: Readonly<Partial<Record<string, ComponentType<SlideFigureProps>>>> = {
  "slow-database": dynamic(() =>
    import("@/components/figures/slow-database").then(
      ({ SlowDatabaseFigures }) => SlowDatabaseFigures,
    ),
  ),
};

/** The figure of a slide, whichever that is. A screen knows none of them by name. */
export function SlideFigure({ theme, slide }: SlideFigureProps): ReactElement {
  const ThemeFigures = THEMES[theme];
  if (ThemeFigures === undefined) {
    throw new FigureMissingError(theme, slide.id);
  }
  return <ThemeFigures theme={theme} slide={slide} />;
}
