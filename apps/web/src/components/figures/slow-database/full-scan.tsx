"use client";

import { useState, type CSSProperties, type ReactElement } from "react";

import { FigureLabel } from "@/components/figures/chip";
import { createFigure } from "@/components/figures/figure";
import { LessonText, plainTextOf } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";

const TABLES = [
  { rows: 10, text: "rows-10", cell: "h-5.5" },
  { rows: 50, text: "rows-50", cell: "h-3" },
  { rows: 100, text: "rows-100", cell: "h-2" },
] as const;

/** When the sweep over the rows lights the last one, in milliseconds. */
const SWEEP = 160;

/** Three tables, the rows each one reads, and the rows of the chosen one. */
export const FullScan = createFigure(
  ["table", "read", "rows-10", "rows-50", "rows-100"],
  function FullScanDrawing({ texts }): ReactElement {
    const [shown, setShown] = useState<(typeof TABLES)[number]>(TABLES[2]);

    return (
      <>
        <div className="flex items-baseline justify-between gap-2">
          <FigureLabel>
            <LessonText text={texts.table} />
          </FigureLabel>
          <FigureLabel>
            <LessonText text={texts.read} />
          </FigureLabel>
        </div>
        <div
          role="group"
          aria-label={plainTextOf(texts.table)}
          className="grid gap-1.5"
        >
          {TABLES.map((table) => {
            const isShown = table === shown;
            return (
              <button
                key={table.rows}
                type="button"
                aria-pressed={isShown}
                onClick={() => {
                  setShown(table);
                }}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 rounded-control border-2 border-input px-2.5 text-left transition-colors hover:border-foreground",
                  isShown && "border-person-a bg-person-a-soft",
                )}
              >
                <span className="min-w-18 font-bold whitespace-nowrap tabular-nums">
                  <LessonText text={texts[table.text]} />
                </span>
                <span
                  aria-hidden="true"
                  className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"
                >
                  <span
                    style={{ width: `${String(table.rows)}%` }}
                    className={cn(
                      "block h-full rounded-full",
                      isShown ? "bg-person-a" : "bg-person-a/45",
                    )}
                  />
                </span>
                <span className="sr-only">
                  <LessonText text={texts.read} />
                </span>
                <span className="w-8 text-right font-extrabold tabular-nums">
                  {table.rows}
                </span>
              </button>
            );
          })}
        </div>
        <div
          key={shown.rows}
          aria-hidden="true"
          className="grid h-27 grid-cols-10 content-center gap-1"
        >
          {Array.from({ length: shown.rows }, (_, row) => (
            <i
              key={row}
              style={
                {
                  "--sweep-at": `${String(Math.round((row / shown.rows) * SWEEP))}ms`,
                } as CSSProperties
              }
              className={cn("row-read rounded-xs bg-person-a", shown.cell)}
            />
          ))}
        </div>
      </>
    );
  },
);
