import type { TextJson } from "@gripstack/contract";
import type { ReactElement, ReactNode } from "react";

import { LessonText } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";

/** The one frame around a lecture figure. A figure draws no second frame inside it. */
export function FigurePanel({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <div className="grid w-full gap-3 rounded-card border bg-card p-3.5 text-figure shadow-raised wide:rounded-panel wide:p-6.5">
      {children}
    </div>
  );
}

interface CaseSwitchProps<Id extends string> {
  /** What the cases are, for a reader who cannot see the figure. */
  readonly label: string;
  /** Two or three, so that they fit one row at 320px. */
  readonly cases: readonly { readonly id: Id; readonly label: TextJson }[];
  readonly shown: Id;
  readonly onShow: (id: Id) => void;
}

/** The row of buttons that switches a figure between its cases. */
export function CaseSwitch<Id extends string>({
  label,
  cases,
  shown,
  onShow,
}: CaseSwitchProps<Id>): ReactElement {
  return (
    <div role="group" aria-label={label} className="flex gap-1.5">
      {cases.map(({ id, label: name }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === shown}
          onClick={() => {
            onShow(id);
          }}
          className={cn(
            "min-h-11 min-w-11 flex-1 rounded-full border-2 px-1.5 text-note font-bold transition-colors compact:text-figure",
            id === shown
              ? "border-foreground bg-foreground text-background"
              : "border-input bg-muted hover:border-foreground",
          )}
        >
          <LessonText text={name} />
        </button>
      ))}
    </div>
  );
}
