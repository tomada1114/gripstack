import type { SlideJson, TextJson } from "@gripstack/contract";
import type { ReactElement } from "react";

interface FigureProps<Name extends string> {
  /** The texts inside the figure, by the name the lesson's text files give them. */
  readonly texts: Readonly<Record<Name, TextJson>>;
}

/** What every lecture figure is: given the texts of its slide, it draws. */
export type Figure = (props: FigureProps<string>) => ReactElement;

/** The texts of a slide are not the ones its figure draws. */
export class FigureTextsError extends Error {
  readonly code = "ERR_FIGURE_TEXTS" as const;

  constructor(missing: readonly string[], unused: readonly string[]) {
    super(
      `The texts of a slide do not fit its figure. Missing: ${missing.join(", ") || "none"}. Unused: ${unused.join(", ") || "none"}.`,
    );
    this.name = "FigureTextsError";
  }
}

/**
 * A figure, with the names of the texts it draws.
 *
 * @remarks
 * It refuses a slide that lacks one of them or brings another. Every slide is rendered
 * by the export, so a slip between a text file and its figure stops the build and does
 * not become a gap on the screen.
 */
export function createFigure<const Name extends string>(
  names: readonly Name[],
  Drawing: (props: FigureProps<Name>) => ReactElement,
): Figure {
  return function Figure({ texts }) {
    const missing = names.filter((name) => texts[name] === undefined);
    const unused = Object.keys(texts).filter(
      (name) => !names.some((known) => known === name),
    );
    if (missing.length > 0 || unused.length > 0) {
      throw new FigureTextsError(missing, unused);
    }
    return <Drawing texts={texts} />;
  };
}

/** A slide has no figure, which every slide owes. */
export class FigureMissingError extends Error {
  readonly code = "ERR_FIGURE_MISSING" as const;

  constructor(theme: string, slide: string) {
    super(`The slide ${slide} of ${theme} has no figure.`);
    this.name = "FigureMissingError";
  }
}

export interface SlideFigureProps {
  /** The slug of the theme. */
  readonly theme: string;
  readonly slide: Pick<SlideJson, "id" | "figure">;
}

/** The figures of one theme, by the ID of the slide each belongs to. */
export function createThemeFigures(
  figures: Readonly<Partial<Record<string, Figure>>>,
): (props: SlideFigureProps) => ReactElement {
  return function ThemeFigures({ theme, slide }) {
    const SlideFigure = figures[slide.id];
    if (SlideFigure === undefined) {
      throw new FigureMissingError(theme, slide.id);
    }
    return <SlideFigure texts={slide.figure} />;
  };
}
