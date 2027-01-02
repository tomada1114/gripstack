"use client";

import { useState, type ReactElement } from "react";

import { CaseSwitch } from "@/components/figure-panel";
import { createFigure } from "@/components/figures/figure";
import { LessonText, plainTextOf } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";

/** The entries of an index on (room, date), in its order. */
const ENTRIES = [
  { room: "room-a", date: "date-1" },
  { room: "room-a", date: "date-9" },
  { room: "room-a", date: "date-18" },
  { room: "room-b", date: "date-3" },
  { room: "room-b", date: "date-9" },
  { room: "room-c", date: "date-9" },
] as const;
type Entry = (typeof ENTRIES)[number];

interface Search {
  /** Whether the entry is one the search reads, all of them in one place. */
  readonly reads: (entry: Entry) => boolean;
  /** Whether the entry would match, but lies where the order is of no use. */
  readonly misses: (entry: Entry) => boolean;
}

const SEARCHES = {
  room: { reads: ({ room }) => room === "room-a", misses: () => false },
  both: {
    reads: ({ room, date }) => room === "room-a" && date === "date-9",
    misses: () => false,
  },
  date: { reads: () => false, misses: ({ date }) => date === "date-9" },
} as const satisfies Record<string, Search>;
type SearchId = keyof typeof SEARCHES;

const SEARCH_IDS = ["room", "both", "date"] as const satisfies readonly SearchId[];

/** Room bookings sorted by room and then date, and the entries each search reads. */
export const ColumnOrder = createFigure(
  [
    "switch",
    ...["first-column", "second-column"],
    ...["room-a", "room-b", "room-c"],
    ...["date-1", "date-3", "date-9", "date-18"],
    ...["search-room", "search-both", "search-date"],
    ...["result-room", "result-both", "result-date"],
  ] as const,
  function ColumnOrderDrawing({ texts }): ReactElement {
    const [search, setSearch] = useState<SearchId>("room");
    const { reads, misses } = SEARCHES[search];

    return (
      <>
        <CaseSwitch
          label={plainTextOf(texts.switch)}
          cases={SEARCH_IDS.map((id) => ({ id, label: texts[`search-${id}`] }))}
          shown={search}
          onShow={setSearch}
        />
        <table className="w-full table-fixed border-y text-left">
          <thead className="text-note text-muted-foreground">
            <tr className="border-b">
              {(["first-column", "second-column"] as const).map((column) => (
                <th key={column} scope="col" className="px-2.5 py-1.5">
                  <LessonText text={texts[column]} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {ENTRIES.map((entry) => (
              <tr
                key={`${entry.room} ${entry.date}`}
                className={
                  reads(entry) ? "bg-person-a-soft font-bold" : "text-muted-foreground"
                }
              >
                <td className="px-2.5 py-1.5">
                  <LessonText text={texts[entry.room]} />
                </td>
                <td className="px-2.5 py-1.5 tabular-nums">
                  <span
                    className={cn(
                      misses(entry) &&
                        "-mx-1.5 rounded-sm border-2 border-dashed border-person-b px-1 text-foreground",
                    )}
                  >
                    <LessonText text={texts[entry.date]} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div
          className={cn(
            "grid rounded-sm px-2.5 py-2 font-bold *:col-start-1 *:row-start-1",
            search === "date" ? "bg-person-b-soft" : "bg-person-a-soft",
          )}
        >
          <p role="status">
            <LessonText text={texts[`result-${search}`]} />
          </p>
          {/* The longest result holds the height, so that a switch moves nothing. */}
          {SEARCH_IDS.map((id) => (
            <p key={id} aria-hidden="true" className="invisible">
              <LessonText text={texts[`result-${id}`]} />
            </p>
          ))}
        </div>
      </>
    );
  },
);
