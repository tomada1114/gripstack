import type { ReactElement, ReactNode } from "react";

import { Burst } from "@/components/burst";

interface ClearedPanelProps {
  /** `クリア` */
  readonly title: string;
  /** On which run it passed. */
  readonly run: string;
  readonly explanation: readonly string[];
  /** The label of the disclosure that holds the reasons of the other options. */
  readonly reasonsLabel: string;
  readonly reasons: readonly {
    readonly id: string;
    readonly code: string;
    readonly kind: string;
    readonly texts: readonly string[];
  }[];
  /** The main button, and what may stand beside it. */
  readonly children: ReactNode;
}

/** What takes the place of the decisions once every test passed. */
export function ClearedPanel({
  title,
  run,
  explanation,
  reasonsLabel,
  reasons,
  children,
}: ClearedPanelProps): ReactElement {
  return (
    <section className="cleared-rises relative grid gap-3.5 rounded-panel border-2 border-recording-success/40 bg-success-soft p-5 shadow-raised wide:p-7">
      <Burst />
      <h1 className="text-cleared text-recording-success">{title}</h1>
      <p className="text-control font-extrabold">{run}</p>
      {explanation.map((paragraph) => (
        <p key={paragraph} className="text-pretty">
          {paragraph}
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
          {reasons.map(({ id, code, kind, texts }) => (
            <li
              key={id}
              className="grid gap-1 rounded-control border bg-card px-3 py-2.5 text-support"
            >
              <span className="flex flex-wrap items-baseline gap-x-2.5">
                <code className="text-snippet font-semibold">{code}</code>
                <span className="text-note text-muted-foreground">{kind}</span>
              </span>
              {texts.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </li>
          ))}
        </ul>
      </details>
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
    </section>
  );
}
