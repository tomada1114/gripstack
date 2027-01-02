import type { Figure } from "@/components/figures/figure";
import { BTree } from "@/components/figures/slow-database/b-tree";
import { ColumnOrder } from "@/components/figures/slow-database/column-order";
import { FullScan } from "@/components/figures/slow-database/full-scan";
import { Trigram } from "@/components/figures/slow-database/trigram";
import { WriteCost } from "@/components/figures/slow-database/write-cost";

/** The figure of every slide: by the slug of the theme, then by the ID of the slide. */
const FIGURES: Readonly<
  Partial<Record<string, Readonly<Partial<Record<string, Figure>>>>>
> = {
  "slow-database": {
    "full-scan": FullScan,
    btree: BTree,
    "column-order": ColumnOrder,
    trigram: Trigram,
    "write-cost": WriteCost,
  },
};

/** A slide has no figure, which every slide owes. */
export class FigureMissingError extends Error {
  readonly code = "ERR_FIGURE_MISSING" as const;

  constructor(theme: string, slide: string) {
    super(
      `The slide ${slide} of ${theme} has no figure in src/components/figures/index.ts.`,
    );
    this.name = "FigureMissingError";
  }
}

/** The figure a slide is drawn with, so that a screen knows none of them by name. */
export function figureOf(theme: string, slide: string): Figure {
  const figure = FIGURES[theme]?.[slide];
  if (figure === undefined) {
    throw new FigureMissingError(theme, slide);
  }
  return figure;
}
