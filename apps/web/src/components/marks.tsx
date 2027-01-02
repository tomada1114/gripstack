import type { ReactElement } from "react";

interface MarkProps {
  readonly className?: string;
}

/** A tick. It never stands alone: a word or a reason beside it says the same. */
export function CheckMark({ className }: MarkProps): ReactElement {
  return <Mark className={className} path="M3.2 8.4l3.2 3.2 6.4-6.8" />;
}

/** A cross. It never stands alone: a word beside it says the same. */
export function CrossMark({ className }: MarkProps): ReactElement {
  return <Mark className={className} path="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" />;
}

function Mark({
  className,
  path,
}: Readonly<{ className: string | undefined; path: string }>): ReactElement {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
