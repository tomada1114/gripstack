"use client";

import { useState, type ReactElement } from "react";

import { CaseSwitch } from "@/components/figure-panel";
import { Chip, FigureLabel } from "@/components/figures/chip";
import { createFigure } from "@/components/figures/figure";
import { LessonText, plainTextOf } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";

/** What `show_trgm` returns on PostgreSQL 16.16, without the pieces that hold a blank. */
const NAMES = [
  { name: "haruto", pieces: ["har", "aru", "rut", "uto"] },
  { name: "mizuki", pieces: ["miz", "izu", "zuk", "uki"] },
  { name: "haruka", pieces: ["har", "aru", "ruk", "uka"] },
] as const;

const SEARCHED = ["aru", "uki", "ruk"] as const;
type Searched = (typeof SEARCHED)[number];

/** Three names cut into pieces of three characters, and the piece a search looks up. */
export const Trigram = createFigure(
  ["switch", "pieces", "omitted"],
  function TrigramDrawing({ texts }): ReactElement {
    const [searched, setSearched] = useState<Searched>("aru");

    return (
      <>
        <CaseSwitch
          label={plainTextOf(texts.switch)}
          cases={SEARCHED.map((id) => ({
            id,
            label: [{ kind: "code", value: `'%${id}%'` }],
          }))}
          shown={searched}
          onShow={setSearched}
        />
        <FigureLabel>
          <LessonText text={texts.pieces} />
        </FigureLabel>
        <ul className="divide-y border-y">
          {NAMES.map(({ name, pieces }) => (
            <li
              key={name}
              className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 px-1.5 py-2.5"
            >
              <code
                className={cn(
                  "text-snippet font-semibold",
                  !pieces.some((piece) => piece === searched) &&
                    "text-muted-foreground",
                )}
              >
                {name}
              </code>
              <span className="flex flex-wrap gap-1">
                {pieces.map((piece) => (
                  <Chip key={piece} lit={piece === searched} className="bg-muted">
                    {piece}
                  </Chip>
                ))}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-note text-muted-foreground">
          <LessonText text={texts.omitted} />
        </p>
      </>
    );
  },
);
