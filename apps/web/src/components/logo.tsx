import type { ReactElement } from "react";

/** The symbol and the name. Below 440px only the symbol is drawn; the name is still read. */
export function Logo(): ReactElement {
  return (
    <span className="inline-flex items-center gap-2 text-control font-extrabold tracking-tight">
      <svg
        aria-hidden="true"
        className="size-6"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <rect x="2.5" y="3.5" width="19" height="5" rx="2.5" />
        <rect
          className="fill-vivid"
          x="2.5"
          y="10.5"
          width="13"
          height="4.5"
          rx="2.25"
        />
        <rect x="2.5" y="17" width="16" height="4.5" rx="2.25" opacity="0.55" />
      </svg>
      <span className="max-compact:sr-only">Gripstack</span>
    </span>
  );
}
