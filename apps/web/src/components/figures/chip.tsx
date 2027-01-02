import type { ReactElement, ReactNode } from "react";

import { cn } from "@/components/lib/utils";

interface ChipProps {
  /** The figure points at it: the system reads or writes this one. */
  readonly lit: boolean;
  /** What it stands on while it is not lit. */
  readonly className?: string;
  readonly children: ReactNode;
}

/** One value in a figure, such as a key of an index. */
export function Chip({ lit, className, children }: ChipProps): ReactElement {
  const Tag = lit ? "mark" : "span";
  return (
    <Tag
      className={cn(
        "rounded-sm px-1 py-0.5 text-center font-mono text-snippet",
        lit
          ? "bg-person-a font-semibold text-person-foreground"
          : cn("text-muted-foreground", className),
      )}
    >
      {children}
    </Tag>
  );
}

/** What a part of a figure is, in two or three words. */
export function FigureLabel({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return <p className="text-note font-bold text-muted-foreground">{children}</p>;
}
