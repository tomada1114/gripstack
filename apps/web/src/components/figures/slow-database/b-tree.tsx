"use client";

import { useState, type ReactElement } from "react";

import { CaseSwitch } from "@/components/figure-panel";
import { Chip, FigureLabel } from "@/components/figures/chip";
import { createFigure } from "@/components/figures/figure";
import { LessonText, plainTextOf } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";

/** The leaves of the index, each with what the root says about it and its line there. */
const LEAVES = [
  { range: "< 30", ids: [8, 14, 23], line: "M90 1C90 14 60 12 60 25" },
  { range: "30–69", ids: [31, 42, 58], line: "M180 1V25" },
  { range: "> 69", ids: [73, 87, 95], line: "M270 1C270 14 300 12 300 25" },
] as const;

/** The same rows in the order they were inserted. */
const TABLE = [58, 14, 95, 31, 73, 8, 42, 23, 87];

const TARGETS = ["14", "42", "87"] as const;
type Target = (typeof TARGETS)[number];

function twoDigits(id: number): string {
  return String(id).padStart(2, "0");
}

/** A sorted index above an unsorted table, and the path to one row. */
export const BTree = createFigure(
  ["switch", "index", "table"],
  function BTreeDrawing({ texts }): ReactElement {
    const [target, setTarget] = useState<Target>("42");
    const isTarget = (id: number): boolean => String(id) === target;
    const leaves = LEAVES.map((leaf) => ({ ...leaf, lit: leaf.ids.some(isTarget) }));

    return (
      <>
        <CaseSwitch
          label={plainTextOf(texts.switch)}
          cases={TARGETS.map((id) => ({
            id,
            label: [{ kind: "code", value: `id = ${id}` }],
          }))}
          shown={target}
          onShow={setTarget}
        />
        <div className="grid gap-1.5">
          <FigureLabel>
            <LessonText text={texts.index} />
          </FigureLabel>
          <div>
            <div className="mx-auto grid w-3/4 grid-cols-3 gap-1 rounded-sm border p-1">
              {leaves.map(({ range, lit }) => (
                <Chip key={range} lit={lit}>
                  {range}
                </Chip>
              ))}
            </div>
            <svg
              aria-hidden="true"
              className="h-6.5 w-full fill-none"
              viewBox="0 0 360 26"
              preserveAspectRatio="none"
            >
              {leaves.map(({ line, lit }) => (
                <path
                  key={line}
                  d={line}
                  vectorEffect="non-scaling-stroke"
                  className={
                    lit ? "stroke-person-a stroke-3" : "stroke-border stroke-2"
                  }
                />
              ))}
            </svg>
            <div className="grid grid-cols-3 gap-1.5">
              {leaves.map(({ range, ids, lit }) => (
                <div
                  key={range}
                  className={cn(
                    "flex justify-center rounded-sm border-2 py-1",
                    lit && "border-person-a bg-person-a-soft",
                  )}
                >
                  {ids.map((id) => (
                    <Chip
                      key={id}
                      lit={isTarget(id)}
                      className={cn(lit && "text-foreground")}
                    >
                      {twoDigits(id)}
                    </Chip>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="grid gap-1.5 border-t pt-2">
          <FigureLabel>
            <LessonText text={texts.table} />
          </FigureLabel>
          <div className="grid grid-cols-9 gap-0.75">
            {TABLE.map((id) => (
              <Chip key={id} lit={isTarget(id)} className="bg-muted">
                {twoDigits(id)}
              </Chip>
            ))}
          </div>
        </div>
      </>
    );
  },
);
