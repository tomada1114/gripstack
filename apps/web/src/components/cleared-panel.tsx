import type { TextJson } from "@gripstack/contract";
import type { ReactElement, ReactNode, Ref } from "react";

import { Burst } from "@/components/burst";
import { DesignName, LessonText } from "@/components/lesson-text";
import { cn } from "@/components/lib/utils";

interface ClearedPanelProps {
  /** `クリア` */
  readonly title: string;
  readonly headingRef?: Ref<HTMLHeadingElement> | undefined;
  /** On which run it passed. */
  readonly run: string;
  readonly explanation: readonly TextJson[];
  /** The label of the disclosure that holds the reasons of the other options. */
  readonly reasonsLabel: string;
  readonly reasons: readonly {
    readonly id: string;
    readonly option: TextJson;
    readonly texts: readonly TextJson[];
  }[];
  /** The challenge was cleared just now. Without it the panel stands there at once. */
  readonly arriving: boolean;
  /** The main button, and what may stand beside it. */
  readonly children: ReactNode;
}

/** What takes the place of the decisions once every test passed. */
export function ClearedPanel({
  title,
  headingRef,
  run,
  explanation,
  reasonsLabel,
  reasons,
  arriving,
  children,
}: ClearedPanelProps): ReactElement {
  return (
    <section
      className={cn(
        "relative grid gap-3.5 rounded-panel border-2 border-recording-success/40 bg-success-soft p-5 shadow-raised wide:p-7",
        arriving && "cleared-rises",
      )}
    >
      {arriving ? <Burst /> : null}
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-cleared text-recording-success"
      >
        {title}
      </h1>
      <p className="text-control font-extrabold">{run}</p>
      {explanation.map((paragraph, index) => (
        <p key={index} className="text-pretty">
          <LessonText text={paragraph} />
        </p>
      ))}
      <details className="group border-t border-recording-success/40 pt-2">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-support font-bold text-link">
          <span aria-hidden="true" className="w-5 text-center group-open:hidden">
            +
          </span>
          <span aria-hidden="true" className="hidden w-5 text-center group-open:inline">
            −
          </span>
          {reasonsLabel}
        </summary>
        <ul className="grid gap-2.5 pt-1.5">
          {reasons.map(({ id, option, texts }) => (
            <li
              key={id}
              className="grid gap-1 rounded-control border bg-card px-3 py-2.5 text-support"
            >
              <span className="flex flex-wrap items-baseline gap-x-2.5">
                <DesignName text={option} />
              </span>
              {texts.map((text, index) => (
                <p key={index}>
                  <LessonText text={text} />
                </p>
              ))}
            </li>
          ))}
        </ul>
      </details>
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
    </section>
  );
}
