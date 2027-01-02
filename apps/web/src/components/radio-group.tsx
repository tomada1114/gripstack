import type { KeyboardEvent, ReactElement, ReactNode } from "react";

import { cn } from "@/components/lib/utils";

const DIRECTION: Readonly<Partial<Record<string, 1 | -1>>> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

function radios(group: Element): HTMLButtonElement[] {
  return [
    ...group.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'),
  ];
}

interface RadioGroupProps {
  /** The `id` of the heading that asks for the pick. */
  readonly labelledBy: string;
  /**
   * What an arrow key does. `pick` is the ordinary radio group. `focus` is for a pick
   * that answers something: the reader walks over the options and picks with Space or
   * Enter, so that reaching the third option does not answer with the second.
   */
  readonly arrows: "pick" | "focus";
  readonly className?: string | undefined;
  readonly children: ReactNode;
}

/** One group of options: `Tab` enters it once, and arrow keys move inside it. */
export function RadioGroup({
  labelledBy,
  arrows,
  className,
  children,
}: RadioGroupProps): ReactElement {
  function move(event: KeyboardEvent<HTMLDivElement>): void {
    // With a modifier it is the browser's key: Alt and the left arrow go back a page.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = DIRECTION[event.key];
    if (direction === undefined || !(event.target instanceof Element)) return;
    const options = radios(event.currentTarget);
    const from = options.findIndex((option) => option === event.target);
    if (from === -1) return;

    event.preventDefault();
    const next = options.at((from + direction) % options.length);
    next?.focus();
    if (arrows === "pick") next?.click();
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      onKeyDown={move}
      className={cn("grid gap-2", className)}
    >
      {children}
    </div>
  );
}

/**
 * Which option `Tab` stops at: the current one, or the first while there is none.
 *
 * @param current - the index of the focused or else the picked option, or `-1`
 */
export function tabIndexOf(index: number, current: number): 0 | -1 {
  return index === Math.max(current, 0) ? 0 : -1;
}
