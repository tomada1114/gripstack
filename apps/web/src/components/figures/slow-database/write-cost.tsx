"use client";

import { useState, type ReactElement } from "react";

import { CaseSwitch } from "@/components/figure-panel";
import { FigureLabel } from "@/components/figures/chip";
import { createFigure } from "@/components/figures/figure";
import { LessonText, plainTextOf } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";

const COLUMNS = ["room", "date", "title", "owner", "seats", "memo"] as const;

const CASES = { none: 0, two: 2, every: COLUMNS.length } as const;
type CaseId = keyof typeof CASES;

const CASE_IDS = ["none", "two", "every"] as const satisfies readonly CaseId[];

/** One new row, and every place it is written to. */
export const WriteCost = createFigure(
  [
    ...["switch", "table", "indexes", "writes"],
    ...["indexes-none", "indexes-two", "indexes-every"],
    ...["writes-none", "writes-two", "writes-every"],
  ] as const,
  function WriteCostDrawing({ texts }): ReactElement {
    const [shown, setShown] = useState<CaseId>("two");
    const indexes = CASES[shown];

    return (
      <>
        <CaseSwitch
          label={plainTextOf(texts.switch)}
          cases={CASE_IDS.map((id) => ({ id, label: texts[`indexes-${id}`] }))}
          shown={shown}
          onShow={setShown}
        />
        <p className="rounded-sm border-2 border-person-a bg-person-a-soft px-3 py-2 font-bold">
          <LessonText text={texts.table} />
        </p>
        <FigureLabel>
          <LessonText text={texts.indexes} />
        </FigureLabel>
        <ul aria-hidden="true" className="grid grid-cols-2 gap-1.5 compact:grid-cols-3">
          {COLUMNS.map((column, index) => (
            <li
              key={column}
              className={cn(
                "rounded-sm border-2 py-1.5 text-center font-mono text-snippet transition-colors",
                index < indexes
                  ? "border-person-a bg-person-a-soft font-semibold"
                  : "text-muted-foreground",
              )}
            >
              ({column})
            </li>
          ))}
        </ul>
        <div className="grid gap-1.5">
          <div role="status" className="flex items-baseline justify-between gap-2">
            <FigureLabel>
              <LessonText text={texts.writes} />
            </FigureLabel>
            <strong className="text-control font-extrabold whitespace-nowrap text-person-a tabular-nums">
              <LessonText text={texts[`writes-${shown}`]} />
            </strong>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              style={{
                width: `${String(((indexes + 1) / (COLUMNS.length + 1)) * 100)}%`,
              }}
              className="h-full rounded-full bg-person-a transition-all"
            />
          </div>
        </div>
      </>
    );
  },
);
